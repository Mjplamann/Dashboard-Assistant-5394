#!/usr/bin/env node
/**
 * Inline the production build into one self-contained HTML file.
 *
 *   npm run build && npm run build:singlefile
 *   -> dist-single/gridiron-d3.html
 *
 * The output has no external references at all: CSS and JS are inlined, the
 * favicon is already a data URI, and team logos degrade to monograms when the
 * NCAA CDN is unreachable. That makes it openable straight from the filesystem
 * and publishable to hosts that forbid third-party requests.
 *
 * `--body-only` emits a fragment (no <html>/<head>/<body> wrapper) for hosts
 * that supply their own document skeleton.
 */

import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'dist-single');
const BODY_ONLY = process.argv.includes('--body-only');

const assets = await readdir(path.join(DIST, 'assets'));

const jsFile = assets.find((f) => f.endsWith('.js'));
const cssFile = assets.find((f) => f.endsWith('.css'));
if (!jsFile) throw new Error('No JS bundle in dist/assets — run `npm run build` first.');

const js = await readFile(path.join(DIST, 'assets', jsFile), 'utf8');
const css = cssFile ? await readFile(path.join(DIST, 'assets', cssFile), 'utf8') : '';

/**
 * A literal `</script` anywhere in the bundle would close the inline script
 * tag early. Escaping the slash is inert inside JS string literals and regexes.
 */
const safeJs = js
  .replace(/<\/script/gi, '<\\/script')
  .replace(/\/\/# sourceMappingURL=.*$/gm, '');

const title = 'Gridiron D3 — Division III Football Analytics';

const head = `<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="description" content="Interactive analytics for NCAA Division III football: EPA, success rate, live win probability and an NPI playoff sandbox. All results are simulated." />
<style>${css}</style>`;

const body = `<div id="root"></div>
<script type="module">${safeJs}</script>`;

await mkdir(OUT_DIR, { recursive: true });

const outPath = path.join(OUT_DIR, BODY_ONLY ? 'gridiron-d3.body.html' : 'gridiron-d3.html');
// A host that supplies its own document skeleton only wants the title, the
// styles and the app — metas belong to the head it already owns.
const output = BODY_ONLY
  ? `<title>${title}</title>\n<style>${css}</style>\n${body}\n`
  : `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`;

await writeFile(outPath, output);

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
console.log(`Wrote ${path.relative(ROOT, outPath)}  (${kb(Buffer.byteLength(output))})`);
console.log(`  inlined ${jsFile} (${kb(js.length)})${cssFile ? ` + ${cssFile} (${kb(css.length)})` : ''}`);

// The whole point is that nothing is fetched from another origin.
const external = [...output.matchAll(/(?:src|href)="(?!data:|#)([^"]+)"/g)].map((m) => m[1]);
if (external.length) {
  console.error(`\nFAIL: ${external.length} external reference(s) remain: ${external.slice(0, 5).join(', ')}`);
  process.exit(1);
}
console.log('  no external references — self-contained');

// Reference to the NCAA logo CDN is expected and is not a build-time fetch:
// those are <img> URLs resolved at runtime, and they fall back to monograms.
const logoRefs = (output.match(/i\.turner\.ncaa\.com/g) ?? []).length;
if (logoRefs) {
  console.log(`  note: ${logoRefs} runtime logo URL(s) present; blocked hosts fall back to monograms`);
}
