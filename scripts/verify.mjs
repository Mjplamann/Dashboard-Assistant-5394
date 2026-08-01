#!/usr/bin/env node
/**
 * Verification harness for the analytics engine.
 *
 *   npm run verify
 *
 * Runs against the full corpus and asserts the properties that actually matter
 * for correctness. Exits non-zero on any failure, so it works in CI.
 *
 *   1. Parser integrity  — every play classifies, every actor name joins to a
 *                          real roster player, every score reconciles.
 *   2. Clock sanity      — the game clock never runs backwards within a half.
 *   3. Live truncation   — a partially-ingested feed stays self-consistent.
 *   4. Calibration       — league rates sit inside real Division III ranges.
 *
 * These are the checks to keep green when swapping the simulator for a real
 * scraper: (1) and (2) are properties of the PARSER and must hold on any feed;
 * (4) describes the data source and would be re-baselined against real results.
 */

import { performance } from 'node:perf_hooks';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.performance = performance;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wh = await import(path.join(ROOT, 'src/data/warehouse.js'));

let failures = 0;
let checks = 0;

function check(name, pass, detail = '') {
  checks++;
  if (pass) {
    console.log(`  PASS  ${name}${detail ? `  (${detail})` : ''}`);
  } else {
    failures++;
    console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ''}`);
  }
}

function inRange(name, value, lo, hi, fmt = (v) => v.toFixed(2)) {
  check(name, value >= lo && value <= hi, `${fmt(value)}, expected ${fmt(lo)}–${fmt(hi)}`);
}

const t0 = performance.now();
const db = wh.getDb();
// The app opens in the preseason with nothing played. The parser and
// calibration checks need a full season of play-by-play, so drive the season to
// completion explicitly rather than depending on the default state.
wh.setSeasonProgress({ completedWeeks: wh.TOTAL_WEEKS, liveEnabled: false });
const buildMs = performance.now() - t0;

console.log(
  `\nCorpus: ${db.teams.length} teams, ${db.players.length.toLocaleString()} players, ` +
  `${db.games.length} games, built in ${buildMs.toFixed(0)} ms\n`
);

/* ------------------------------------------------------------------ *
 * 1 + 2. Parser integrity and clock sanity, over every ingested game
 * ------------------------------------------------------------------ */

console.log('Parser integrity');

let totalPlays = 0;
let unknownType = 0;
let clockRegressions = 0;
let scoreRegressions = 0;
const unresolved = new Map();

const actorFields = [
  ['passer', 'off'], ['receiver', 'off'], ['rusher', 'off'],
  ['kicker', 'off'], ['punter', 'off'],
  ['sackedBy', 'def'], ['interceptedBy', 'def'], ['fumbleForcedBy', 'def'],
];

for (const game of db.games) {
  const lines = db.feed.get(game.id);
  if (!lines) continue;
  const parsed = wh.parseGameLines(lines, game, db.teamById);

  for (const p of parsed.plays) {
    totalPlays++;
    if (p.playType === 'unknown') unknownType++;

    for (const [field, side] of actorFields) {
      const name = p[field];
      if (!name) continue;
      const teamId = side === 'off' ? p.offenseId : p.defenseId;
      if (!db.playerBySidKey.has(`${teamId}|${name}`)) {
        const key = `${field}: ${name}`;
        unresolved.set(key, (unresolved.get(key) ?? 0) + 1);
      }
    }
    for (const t of p.tacklers) {
      if (!db.playerBySidKey.has(`${p.defenseId}|${t}`)) {
        unresolved.set(`tackler: ${t}`, (unresolved.get(`tackler: ${t}`) ?? 0) + 1);
      }
    }
  }

  // Clock must not run backwards, and neither team's score may decrease.
  for (let i = 1; i < parsed.plays.length; i++) {
    const a = parsed.plays[i - 1];
    const b = parsed.plays[i];
    // Allow a few seconds of slack: drive boundaries round independently.
    if (a.quarter <= 4 && b.quarter <= 4 && b.gameClock > a.gameClock + 5) clockRegressions++;
    if (b.homeScoreAfter < a.homeScoreAfter || b.awayScoreAfter < a.awayScoreAfter) scoreRegressions++;
  }

  // The reconstructed score must match the feed's own FINAL line.
  const finalLine = lines[lines.length - 1];
  const fm = finalLine.match(/^FINAL: (\S+) (\d+), (\S+) (\d+)\.$/);
  if (fm) {
    const away = db.teamById.get(game.awayId);
    const awayPts = fm[1] === away.abbr ? +fm[2] : +fm[4];
    const homePts = fm[1] === away.abbr ? +fm[4] : +fm[2];
    if (awayPts !== parsed.finalScore.away || homePts !== parsed.finalScore.home) {
      scoreRegressions++;
    }
  }
}

check('every play classifies', unknownType === 0, `${unknownType} unknown of ${totalPlays.toLocaleString()}`);
check('every actor name resolves to a roster player', unresolved.size === 0,
  unresolved.size ? [...unresolved.keys()].slice(0, 3).join('; ') : `${totalPlays.toLocaleString()} plays`);
check('game clock never runs backwards', clockRegressions === 0, `${clockRegressions} regressions`);
check('scores are monotonic and match the feed FINAL line', scoreRegressions === 0, `${scoreRegressions} mismatches`);

/* ------------------------------------------------------------------ *
 * 2b. Preseason — the state the app actually opens in
 * ------------------------------------------------------------------ */

console.log('\nPreseason (zero games played)');

wh.setSeasonProgress({ completedWeeks: 0, liveEnabled: false });
const preTeams = [...wh.teamSeasonStats().values()];
const prePlayers = wh.playerSeasonStats();
const preNpi = [...wh.npiRatings(undefined, Date.now()).values()].map((r) => r.npi);

check('no games recorded', preTeams.every((t) => t.games === 0));
check('no points recorded', preTeams.every((t) => t.pointsFor === 0 && t.pointsAgainst === 0));
check('no player statistics', prePlayers.size === 0, `${prePlayers.size} players`);
check('every rating identical', Math.max(...preNpi) - Math.min(...preNpi) < 1e-6,
  `spread ${(Math.max(...preNpi) - Math.min(...preNpi)).toExponential(1)}`);
check('no rate is NaN', preTeams.every((t) => Object.values(t).every((v) => typeof v !== 'number' || Number.isFinite(v))));
check('full schedule still present', wh.getDb().games.length > 0, `${wh.getDb().games.length} games`);

// Ratings must stabilise, not explode, on a barely-connected early schedule.
let worstEarlySpread = 0;
for (const w of [1, 2, 3]) {
  wh.setSeasonProgress({ completedWeeks: w });
  const v = [...wh.npiRatings(undefined, Date.now()).values()].map((r) => r.npi);
  worstEarlySpread = Math.max(worstEarlySpread, Math.max(...v) - Math.min(...v));
}
check('early-season ratings stay bounded', worstEarlySpread < 60, `worst spread ${worstEarlySpread.toFixed(1)} through week 3`);

// Restore the full season for the calibration checks below.
wh.setSeasonProgress({ completedWeeks: wh.TOTAL_WEEKS });

/* ------------------------------------------------------------------ *
 * 3. Live truncation — a partial feed must stay self-consistent
 * ------------------------------------------------------------------ */

console.log('\nLive truncation');

const liveGame = db.games.find((g) => db.feed.has(g.id));
const liveLines = db.feed.get(liveGame.id);
let truncClockOk = true;
let truncScoreOk = true;
let lastElapsed = -1;
let lastPoints = -1;

for (const progress of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
  const visible = liveLines.slice(0, Math.max(4, Math.floor(liveLines.length * progress)));
  const parsed = wh.parseGameLines(visible, liveGame, db.teamById);
  if (!parsed.plays.length) continue;
  const last = parsed.plays[parsed.plays.length - 1];
  // Elapsed regulation time must increase as more of the feed arrives.
  const elapsed = 3600 - last.gameClock;
  if (elapsed < lastElapsed - 5) truncClockOk = false;
  lastElapsed = elapsed;
  // A score can never go down as more plays are ingested.
  const points = parsed.finalScore.home + parsed.finalScore.away;
  if (points < lastPoints) truncScoreOk = false;
  lastPoints = points;
}

check('clock advances monotonically as the feed arrives', truncClockOk);
check('score never decreases as the feed arrives', truncScoreOk);

/* ------------------------------------------------------------------ *
 * 4. Calibration against real Division III ranges
 * ------------------------------------------------------------------ */

console.log('\nCalibration (per team-game, vs. real D3 norms)');

const season = wh.teamSeasonStats();
const L = { pf: 0, g: 0, plays: 0, yards: 0, pa: 0, pc: 0, py: 0, ra: 0, ry: 0, tda: 0, tdc: 0, to: 0, epa: 0 };
for (const [, s] of season) {
  L.pf += s.pointsFor; L.g += s.games; L.plays += s.plays; L.yards += s.yards;
  L.pa += s.passAtt; L.pc += s.passComp; L.py += s.passYards;
  L.ra += s.rushAtt; L.ry += s.rushYards;
  L.tda += s.thirdDownAtt; L.tdc += s.thirdDownConv;
  L.to += s.turnovers; L.epa += s.epa;
}

inRange('points per game', L.pf / L.g, 17, 31, (v) => v.toFixed(1));
inRange('plays per game', L.plays / L.g, 55, 70, (v) => v.toFixed(1));
inRange('yards per play', L.yards / L.plays, 4.9, 6.3);
inRange('yards per carry', L.ry / L.ra, 3.5, 4.7);
inRange('yards per pass attempt', L.py / L.pa, 6.3, 8.6);
inRange('completion percentage', (L.pc / L.pa) * 100, 50, 65, (v) => `${v.toFixed(1)}%`);
inRange('third-down conversion', (L.tdc / L.tda) * 100, 34, 47, (v) => `${v.toFixed(1)}%`);
inRange('turnovers per game', L.to / L.g, 0.5, 1.5);

// EPA is a change-in-expectation measure: its league mean should sit near zero.
// A small positive residual is expected because punts and field goals carry the
// offsetting negative EPA but are excluded from offensive per-play aggregates.
inRange('league EPA per scrimmage play (near zero)', L.epa / L.plays, -0.15, 0.15, (v) => v.toFixed(3));

/* ------------------------------------------------------------------ *
 * Ratings sanity
 * ------------------------------------------------------------------ */

console.log('\nRatings');

const npi = wh.npiRatings(undefined, Date.now());
const values = [...npi.values()].map((r) => r.npi);
const mean = values.reduce((a, b) => a + b, 0) / values.length;
inRange('NPI converges with league mean at 50', mean, 49, 51);
inRange('NPI spread is plausible', Math.max(...values) - Math.min(...values), 25, 90, (v) => v.toFixed(1));

const ranked = [...npi.entries()].sort((a, b) => b[1].npi - a[1].npi);
const top = ranked[0][1];
check('the top-rated team has a winning record', top.wins > top.losses, `${top.wins}-${top.losses}`);

/* ------------------------------------------------------------------ */

console.log(`\n${checks - failures}/${checks} checks passed.\n`);
process.exit(failures ? 1 : 0);
