#!/usr/bin/env node
/**
 * Resolve every team's NCAA logo slug against the NCAA image CDN.
 *
 *   node scripts/resolve-logos.mjs            # check and report
 *   node scripts/resolve-logos.mjs --write    # rewrite src/engine/logos.js with confirmed slugs
 *   node scripts/resolve-logos.mjs --mirror   # also download marks into public/logos/
 *
 * Why this exists: NCAA slugs are irregular and cannot be derived from a school
 * name ("St. John's (Minn.)" is `saint-johns-mn` but "St. Olaf" is `st-olaf`),
 * so they have to be confirmed against the CDN. The environment this project
 * was built in could not reach ncaa.com, so most slugs in `src/engine/logos.js`
 * are convention-based candidates rather than confirmed values. Run this on a
 * machine with open network access to settle them.
 *
 * Unresolved teams are not a failure state — the UI falls back to a monogram.
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const { buildTeams } = await import(path.join(ROOT, 'src/engine/conferences.js'));
const { TEAM_LOGOS, logoCandidates, ncaaLogoUrl, NCAA_LOGO_BASE, LOGO_VARIANT } =
  await import(path.join(ROOT, 'src/engine/logos.js'));

const WRITE = process.argv.includes('--write');
const MIRROR = process.argv.includes('--mirror');
const CONCURRENCY = 6;

/**
 * Extra candidates derived from the school's display name, appended after the
 * hand-written ones. Every candidate keeps its state disambiguator so a miss
 * can never resolve to a different school's mark.
 */
function derivedCandidates(team) {
  const out = [];
  const raw = team.name;

  // "Wilmington (OH)" -> base "Wilmington", qualifier "OH"
  const m = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const base = (m ? m[1] : raw).trim();
  const qualifier = m ? m[2].trim().toLowerCase().replace(/\./g, '') : null;

  const slugify = (s) =>
    s
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[.'’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const stems = new Set([slugify(base)]);

  // NCAA writes Wisconsin system schools as "Wis.-Whitewater".
  if (/^UW-/.test(base)) stems.add(slugify(base.replace(/^UW-/, 'Wis-')));
  // Saint / St. are used inconsistently across the CDN; try both.
  if (/^St\.?\s/i.test(base)) stems.add(slugify(base.replace(/^St\.?\s/i, 'Saint ')));
  if (/^Saint\s/i.test(base)) stems.add(slugify(base.replace(/^Saint\s/i, 'St ')));
  // "State" is usually abbreviated "St." in NCAA slugs.
  if (/\bState\b/i.test(base)) stems.add(slugify(base.replace(/\bState\b/i, 'St')));

  for (const stem of stems) {
    if (qualifier) {
      // Never emit the bare stem for a school that carries a disambiguator.
      out.push(`${stem}-${qualifier}`);
      const long = { oh: 'ohio', il: 'ill', mn: 'minn', va: 'va', pa: 'pa', ct: 'conn', ia: 'iowa', tx: 'texas' }[qualifier];
      if (long && long !== qualifier) out.push(`${stem}-${long}`);
    } else {
      out.push(stem);
    }
  }
  return out;
}

/**
 * Outcome tally, used to tell "this school has no logo" from "this machine
 * cannot reach the CDN at all". A blocking proxy typically answers with a real
 * HTTP status and an explanatory body rather than failing the connection, so
 * counting 404s specifically is what distinguishes the two.
 */
const outcomes = { saw404: 0, blocked: 0, netError: 0, sample: null };

async function head(url) {
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    const body = await res.arrayBuffer();
    const text = Buffer.from(body.slice(0, 300)).toString('utf8');

    if (res.status === 404) {
      outcomes.saw404++;
      return { ok: false, status: 404 };
    }
    if (!res.ok) {
      outcomes.blocked++;
      outcomes.sample ??= `HTTP ${res.status}: ${text.trim().slice(0, 160)}`;
      return { ok: false, status: res.status };
    }
    // A proxy or error page can answer 200 with HTML; require actual SVG.
    if (!/<svg|<\?xml/i.test(text)) {
      outcomes.blocked++;
      outcomes.sample ??= `HTTP 200 but not SVG: ${text.trim().slice(0, 160)}`;
      return { ok: false, status: 'not-svg' };
    }
    return { ok: true, status: res.status, bytes: Buffer.from(body) };
  } catch (err) {
    outcomes.netError++;
    outcomes.sample ??= `network: ${err.cause?.code ?? err.code ?? err.message}`;
    return { ok: false, status: err.code ?? err.message };
  }
}

async function resolveTeam(team) {
  const seen = new Set();
  const candidates = [...logoCandidates(team.id), ...derivedCandidates(team)].filter((c) => {
    if (!c || seen.has(c)) return false;
    seen.add(c);
    return true;
  });

  for (const slug of candidates) {
    const res = await head(ncaaLogoUrl(slug));
    if (res.ok) return { team, slug, ok: true, bytes: res.bytes, tried: candidates.length };
  }
  return { team, slug: null, ok: false, tried: candidates.length, candidates };
}

async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  const workers = Array.from({ length: n }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

const teams = buildTeams();
console.log(`Resolving ${teams.length} logos against ${NCAA_LOGO_BASE}/${LOGO_VARIANT}/\n`);

const results = await pool(teams, CONCURRENCY, async (t) => {
  const r = await resolveTeam(t);
  const wasVerified = TEAM_LOGOS[t.id]?.verified;
  const changed = r.ok && r.slug !== TEAM_LOGOS[t.id]?.slug;
  const mark = r.ok ? (changed ? 'FIXED  ' : 'ok     ') : 'MISSING';
  console.log(`  ${mark} ${t.name.padEnd(26)} ${r.slug ?? '(none)'}${wasVerified && !r.ok ? '  <- was marked verified!' : ''}`);
  return r;
});

const found = results.filter((r) => r.ok);
const missing = results.filter((r) => !r.ok);

// Nothing resolved and nothing 404'd means the CDN was never actually reached.
if (found.length === 0 && outcomes.saw404 === 0) {
  console.error(`\nCould not reach ${new URL(NCAA_LOGO_BASE).host}.`);
  console.error('No request returned a 404 either, so these are not missing logos —');
  console.error('the host is unreachable from this machine. Nothing was changed.');
  if (outcomes.sample) console.error(`\nFirst response was: ${outcomes.sample}`);
  console.error('\nCheck proxy / firewall / DNS egress rules, then re-run.');
  process.exit(1);
}

console.log(`\n${found.length}/${teams.length} resolved, ${missing.length} unresolved.`);
if (missing.length) {
  console.log('\nUnresolved (these fall back to a monogram in the UI):');
  for (const m of missing) {
    console.log(`  ${m.team.name} — tried: ${m.candidates.join(', ')}`);
  }
  console.log('\nLook the school up on ncaa.com/schools and add the slug to src/engine/logos.js.');
}

if (MIRROR && found.length) {
  const dir = path.join(ROOT, 'public/logos');
  await mkdir(dir, { recursive: true });
  for (const r of found) {
    await writeFile(path.join(dir, `${r.team.id}.svg`), r.bytes);
  }
  // Also emit data URIs so the marks can travel inside a single-file build,
  // which is the only way they survive a host that blocks third-party requests.
  const entries = found.map((r) => {
    const svg = r.bytes.toString('utf8').replace(/\s+/g, ' ').trim();
    const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    return `  '${r.team.id}': '${uri.replace(/'/g, "\\'")}',`;
  });
  const assets = `/**\n * Locally mirrored team logos, as data URIs.\n *\n * GENERATED by \`npm run logos:resolve -- --mirror\` — do not edit by hand.\n * These are the trademarks of the respective institutions. Committing this file\n * redistributes them from your origin; leaving it empty hotlinks the NCAA CDN\n * instead.\n *\n * teamId -> "data:image/svg+xml,..."\n */\nexport const LOGO_ASSETS = {\n${entries.join('\n')}\n};\n`;
  await writeFile(path.join(ROOT, 'src/engine/logoAssets.js'), assets);

  const kb = (Buffer.byteLength(assets) / 1024).toFixed(0);
  console.log(`\nMirrored ${found.length} marks into public/logos/`);
  console.log(`and inlined them into src/engine/logoAssets.js (${kb} KB).`);
  if (Buffer.byteLength(assets) > 1_500_000) {
    console.log('That is large for a bundle — consider serving public/logos/ instead.');
  }
  console.log('Note: this copies trademarked marks into your repo. Hotlinking the');
  console.log('NCAA CDN (the default, with an empty logoAssets.js) avoids that.');
}

if (WRITE) {
  const file = path.join(ROOT, 'src/engine/logos.js');
  let src = await readFile(file, 'utf8');
  let edits = 0;
  for (const r of found) {
    const entry = TEAM_LOGOS[r.team.id];
    if (!entry) continue;
    if (entry.slug === r.slug && entry.verified) continue;
    // Rewrite just this team's entry, preserving key quoting style.
    const key = /^[a-z][a-z0-9]*$/i.test(r.team.id) ? r.team.id : `'${r.team.id}'`;
    const re = new RegExp(`(\\n  ${key.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}: \\{)[^}]*(\\})`);
    if (re.test(src)) {
      src = src.replace(re, `$1 slug: '${r.slug}', verified: true $2`);
      edits++;
    }
  }
  await writeFile(file, src);
  console.log(`\nRewrote ${edits} entries in src/engine/logos.js as verified.`);
} else if (found.length) {
  console.log('\nRe-run with --write to record confirmed slugs in src/engine/logos.js.');
}

// Unresolved teams are not an error: the UI falls back to a monogram.
process.exit(0);
