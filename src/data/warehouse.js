/**
 * The warehouse.
 *
 * This is the "cleaned, normalized, relational" layer the blueprint calls for,
 * implemented in-process. It owns the dimension tables (teams, players, games),
 * runs the ingest -> parse -> aggregate pipeline, and exposes the query surface
 * the UI consumes. Swapping the in-process source for a network API means
 * replacing `ingestGame` and keeping every selector below intact.
 *
 * Memory note: parsed play rows for finished games are aggregated and then
 * discarded; only the raw play-by-play text is retained. Individual game pages
 * re-parse a single game's lines on demand, which is milliseconds of work.
 */

import { buildTeams, CONFERENCES } from '../engine/conferences.js';
import { buildRoster } from '../engine/roster.js';
import { buildSchedule, WEEKS } from '../engine/schedule.js';
import { simulateGame } from '../engine/sim.js';
import { parsePlayByPlay } from '../engine/pbp.js';
import { aggregateGame, accumulate, blankTeamStats, blankPlayerStats, teamRates, playerRates, estimateRoutes } from '../engine/stats.js';
import { computeNpi, strengthOfSchedule } from '../engine/npi.js';
import { makeRng, shuffle } from '../engine/rng.js';

export const SEASON_YEAR = 2026;
export const TOTAL_WEEKS = WEEKS;

/**
 * Season progress.
 *
 * The season starts at zero: no games played, no scores, no statistics. Weeks
 * 1..completedWeeks are final; if `liveEnabled` the following week is in
 * progress and streams on the cycle below; everything after is scheduled.
 *
 * Play-by-play is ingested lazily, week by week, so the preseason costs nothing
 * to build and advancing a week only pays for that week's games.
 */
const season = { completedWeeks: 0, liveEnabled: false };

export function seasonState() {
  return {
    ...season,
    totalWeeks: TOTAL_WEEKS,
    liveWeek: liveWeek(),
    currentWeek: currentWeek(),
    isPreseason: season.completedWeeks === 0 && !season.liveEnabled,
    isComplete: season.completedWeeks >= TOTAL_WEEKS,
  };
}

/** The week currently in progress, or null when nothing is being played. */
export function liveWeek() {
  if (!season.liveEnabled) return null;
  if (season.completedWeeks >= TOTAL_WEEKS) return null;
  return season.completedWeeks + 1;
}

/**
 * The week the UI should show by default: whatever is being played, otherwise
 * the most recent week with results, otherwise the opener. Falling through to
 * "next week" would leave scoreboards empty between weeks.
 */
export function currentWeek() {
  const lw = liveWeek();
  if (lw != null) return lw;
  return season.completedWeeks > 0 ? season.completedWeeks : 1;
}

/**
 * Move the season. Derived tables are dropped so nothing stale survives, and
 * results for weeks that are no longer complete are discarded — going backwards
 * has to actually un-play those games.
 */
export function setSeasonProgress({ completedWeeks, liveEnabled }) {
  if (completedWeeks != null) {
    season.completedWeeks = Math.max(0, Math.min(TOTAL_WEEKS, Math.round(completedWeeks)));
  }
  if (liveEnabled != null) season.liveEnabled = !!liveEnabled;

  const db = _db;
  if (!db) return seasonState();
  db._cache.clear();
  for (const g of db.games) {
    if (g.week > season.completedWeeks) db.gameResult.delete(g.id);
  }
  ensureCompletedIngested();
  return seasonState();
}

/**
 * Live slate timing. The current week's games run on a repeating cycle so the
 * real-time pipeline is always observable regardless of when the app is opened.
 * A real deployment replaces this with actual kickoff timestamps.
 */
export const LIVE_CYCLE_MIN = 180;
export const LIVE_GAME_MIN = 60;
const LIVE_SLOTS = [0, 18, 36, 54, 72, 90, 108];

let _db = null;

/* ------------------------------------------------------------------ *
 * Build
 * ------------------------------------------------------------------ */

function ingestGame(game, teamById, rosterByTeam) {
  const home = teamById.get(game.homeId);
  const away = teamById.get(game.awayId);
  const { lines } = simulateGame(game, home, away, rosterByTeam.get(home.id), rosterByTeam.get(away.id));
  return lines;
}

export function parseGameLines(lines, game, teamById) {
  const home = teamById.get(game.homeId);
  const away = teamById.get(game.awayId);
  return parsePlayByPlay(lines, {
    homeAbbr: home.abbr,
    awayAbbr: away.abbr,
    homeId: home.id,
    awayId: away.id,
  });
}

function build() {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

  const teams = buildTeams();
  const teamById = new Map(teams.map((t) => [t.id, t]));

  const rosterByTeam = new Map();
  const players = [];
  for (const t of teams) {
    const r = buildRoster(t, SEASON_YEAR);
    rosterByTeam.set(t.id, r);
    players.push(...r);
  }
  const playerById = new Map(players.map((p) => [p.id, p]));
  /** "teamId|Last, First" -> player row, the join key the play-by-play gives us. */
  const playerBySidKey = new Map(players.map((p) => [`${p.teamId}|${p.sidName}`, p]));

  const schedule = buildSchedule(teams, SEASON_YEAR);
  const games = schedule.map((g, i) => ({
    ...g,
    slot: LIVE_SLOTS[i % LIVE_SLOTS.length],
  }));
  const gameById = new Map(games.map((g) => [g.id, g]));

  // Play-by-play is ingested on demand — see ingestWeek/resultsForWeek.
  const feed = new Map();       // gameId -> raw play-by-play lines
  const gameResult = new Map(); // gameId -> { homePoints, awayPoints, teamStats, playerStats }

  const t1 = typeof performance !== 'undefined' ? performance.now() : 0;

  // --- Transfer portal ---------------------------------------------
  const transfers = buildTransfers(teams, players);

  const db = {
    teams,
    teamById,
    conferences: CONFERENCES,
    players,
    playerById,
    playerBySidKey,
    rosterByTeam,
    games,
    gameById,
    feed,
    gameResult,
    transfers,
    buildMs: t1 - t0,
    _cache: new Map(),
  };

  return db;
}

export function getDb() {
  if (!_db) {
    _db = build();
    ensureCompletedIngested();
  }
  return _db;
}

/* ------------------------------------------------------------------ *
 * Lazy ingestion
 *
 * Simulating and parsing play-by-play is the expensive part, so it happens a
 * week at a time and only when that week is actually needed. The preseason
 * therefore builds in milliseconds.
 * ------------------------------------------------------------------ */

function ingestWeek(week) {
  const db = _db;
  for (const g of db.games) {
    if (g.week !== week || db.feed.has(g.id)) continue;
    db.feed.set(g.id, ingestGame(g, db.teamById, db.rosterByTeam));
  }
}

function resultsForWeek(week) {
  const db = _db;
  ingestWeek(week);
  for (const g of db.games) {
    if (g.week !== week || db.gameResult.has(g.id)) continue;
    const parsed = parseGameLines(db.feed.get(g.id), g, db.teamById);
    const agg = aggregateGame(parsed, { homeId: g.homeId, awayId: g.awayId });
    db.gameResult.set(g.id, {
      homePoints: parsed.finalScore.home,
      awayPoints: parsed.finalScore.away,
      teamStats: agg.team,
      playerStats: agg.players,
      driveCount: parsed.drives.length,
      playCount: parsed.plays.length,
    });
  }
}

function ensureCompletedIngested() {
  if (!_db) return;
  for (let w = 1; w <= season.completedWeeks; w++) resultsForWeek(w);
  const lw = liveWeek();
  if (lw) ingestWeek(lw);
}

function memo(key, fn) {
  const db = getDb();
  key = `${key}:w${season.completedWeeks}`;
  if (!db._cache.has(key)) db._cache.set(key, fn(db));
  return db._cache.get(key);
}

/* ------------------------------------------------------------------ *
 * Live state
 * ------------------------------------------------------------------ */

/**
 * Where a live-week game stands at time `nowMs`.
 * @returns {{status:'scheduled'|'live'|'final', progress:number, startsInMin:number}}
 */
export function liveState(game, nowMs) {
  const lw = liveWeek();
  if (game.week <= season.completedWeeks) return { status: 'final', progress: 1, startsInMin: 0 };
  if (lw == null || game.week !== lw) {
    return { status: 'scheduled', progress: 0, startsInMin: (game.week - currentWeek()) * 10080 };
  }

  const cycleMin = (nowMs / 60000) % LIVE_CYCLE_MIN;
  const elapsed = cycleMin - game.slot;
  if (elapsed < 0) return { status: 'scheduled', progress: 0, startsInMin: -elapsed };
  if (elapsed >= LIVE_GAME_MIN) return { status: 'final', progress: 1, startsInMin: 0 };
  return { status: 'live', progress: elapsed / LIVE_GAME_MIN, startsInMin: 0 };
}

/**
 * A live game's play-by-play truncated to the current moment, then parsed.
 * This is exactly the code path a real live feed would take, just with the
 * feed's tail withheld.
 */
export function liveGameView(gameId, nowMs) {
  const db = getDb();
  const game = db.gameById.get(gameId);
  if (!game) return null;
  const st = liveState(game, nowMs);
  // An unplayed game has no feed at all — nothing to ingest until the season
  // reaches it.
  if (st.status === 'scheduled') return { game, status: 'scheduled', parsed: null };
  ensureCompletedIngested();
  const lines = db.feed.get(gameId);
  if (!lines) return { game, status: 'scheduled', parsed: null };

  const visible = st.status === 'final' ? lines : lines.slice(0, Math.max(4, Math.floor(lines.length * st.progress)));
  const parsed = parseGameLines(visible, game, db.teamById);
  return { game, status: st.status, progress: st.progress, parsed, totalLines: lines.length, visibleLines: visible.length };
}

/** Results table used by NPI: completed games only, including finished live-week games. */
export function completedResults(nowMs) {
  const db = getDb();
  ensureCompletedIngested();
  const lw = liveWeek();
  const out = [];
  for (const g of db.games) {
    if (g.week <= season.completedWeeks) {
      const r = db.gameResult.get(g.id);
      if (r) out.push({ gameId: g.id, week: g.week, homeId: g.homeId, awayId: g.awayId, homePoints: r.homePoints, awayPoints: r.awayPoints, isConference: g.isConference });
      continue;
    }
    if (lw != null && g.week === lw && nowMs != null) {
      const st = liveState(g, nowMs);
      if (st.status === 'final') {
        const lines = db.feed.get(g.id);
        const parsed = parseGameLines(lines, g, db.teamById);
        out.push({ gameId: g.id, week: g.week, homeId: g.homeId, awayId: g.awayId, homePoints: parsed.finalScore.home, awayPoints: parsed.finalScore.away, isConference: g.isConference });
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Season aggregates (completed weeks only — stable, cached)
 * ------------------------------------------------------------------ */

export function teamSeasonStats() {
  ensureCompletedIngested();
  return memo('teamSeason', (db) => {
    const acc = new Map();
    for (const t of db.teams) acc.set(t.id, { ...blankTeamStats(t.id), games: 0, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 });
    for (const g of db.games) {
      const r = db.gameResult.get(g.id);
      if (!r) continue;
      for (const teamId of [g.homeId, g.awayId]) {
        const s = acc.get(teamId);
        const gs = r.teamStats[teamId];
        if (!s || !gs) continue;
        accumulate(s, gs);
        s.games += 1;
        const own = teamId === g.homeId ? r.homePoints : r.awayPoints;
        const opp = teamId === g.homeId ? r.awayPoints : r.homePoints;
        s.pointsFor += own;
        s.pointsAgainst += opp;
        if (own > opp) s.wins += 1;
        else if (own < opp) s.losses += 1;
        else s.ties += 1;
      }
    }
    for (const [, s] of acc) Object.assign(s, teamRates(s));
    return acc;
  });
}

export function playerSeasonStats() {
  ensureCompletedIngested();
  return memo('playerSeason', (db) => {
    const acc = new Map(); // playerId -> stats
    const gameLog = new Map(); // playerId -> [{ week, gameId, ...stats }]
    const teamDropbacksByPlayer = new Map();

    for (const g of db.games) {
      const r = db.gameResult.get(g.id);
      if (!r) continue;
      for (const [key, ps] of Object.entries(r.playerStats)) {
        const player = db.playerBySidKey.get(key);
        if (!player) continue;
        if (!acc.has(player.id)) acc.set(player.id, { ...blankPlayerStats(player.id), playerId: player.id });
        const s = acc.get(player.id);
        accumulate(s, ps);
        s.games += 1;

        if (!gameLog.has(player.id)) gameLog.set(player.id, []);
        gameLog.get(player.id).push({
          week: g.week,
          gameId: g.id,
          opponentId: player.teamId === g.homeId ? g.awayId : g.homeId,
          home: player.teamId === g.homeId,
          ...ps,
        });

        // Team dropbacks in games this player appeared in — the denominator for
        // the estimated-routes calculation.
        const teamGs = r.teamStats[player.teamId];
        if (teamGs) {
          teamDropbacksByPlayer.set(player.id, (teamDropbacksByPlayer.get(player.id) ?? 0) + teamGs.dropbacks);
        }
      }
    }

    for (const [id, s] of acc) {
      Object.assign(s, playerRates(s));
      const routes = estimateRoutes(s.targets, teamDropbacksByPlayer.get(id) ?? 0);
      s.routesEst = routes;
      s.yprrEst = routes > 0 ? s.recYards / routes : 0;
      s.teamDropbacks = teamDropbacksByPlayer.get(id) ?? 0;
      s.targetShare = s.teamDropbacks > 0 ? s.targets / s.teamDropbacks : 0;
      const log = gameLog.get(id) ?? [];
      log.sort((a, b) => a.week - b.week);
      s.gameLog = log;
    }
    return acc;
  });
}

export function standings() {
  ensureCompletedIngested();
  return memo('standings', (db) => {
    const season = teamSeasonStats();
    const confRecords = new Map();
    for (const t of db.teams) confRecords.set(t.id, { confWins: 0, confLosses: 0, confTies: 0 });
    for (const g of db.games) {
      if (!g.isConference) continue;
      const r = db.gameResult.get(g.id);
      if (!r) continue;
      const h = confRecords.get(g.homeId);
      const a = confRecords.get(g.awayId);
      if (r.homePoints > r.awayPoints) {
        h.confWins += 1;
        a.confLosses += 1;
      } else if (r.homePoints < r.awayPoints) {
        a.confWins += 1;
        h.confLosses += 1;
      } else {
        h.confTies += 1;
        a.confTies += 1;
      }
    }
    const rows = db.teams.map((t) => {
      const s = season.get(t.id);
      return {
        teamId: t.id,
        team: t,
        ...confRecords.get(t.id),
        wins: s.wins,
        losses: s.losses,
        ties: s.ties,
        pointsFor: s.pointsFor,
        pointsAgainst: s.pointsAgainst,
        stats: s,
      };
    });
    return rows;
  });
}

export function npiRatings(params, nowMs) {
  const db = getDb();
  ensureCompletedIngested();
  const key = `npi:w${season.completedWeeks}:${JSON.stringify(params ?? {})}:${nowMs ? Math.floor(nowMs / 60000) : 'base'}`;
  if (db._cache.has(key)) return db._cache.get(key);
  const results = completedResults(nowMs);
  const map = computeNpi(db.teams, results, params);
  const out = new Map();
  for (const [id, rec] of map) {
    out.set(id, { ...rec, sos: strengthOfSchedule(rec, map) });
  }
  // Keep this cache small — it is keyed by minute.
  if (db._cache.size > 60) {
    for (const k of [...db._cache.keys()]) if (k.startsWith('npi:')) db._cache.delete(k);
  }
  db._cache.set(key, out);
  return out;
}

/* ------------------------------------------------------------------ *
 * Transfer portal
 * ------------------------------------------------------------------ */

function buildTransfers(teams, players) {
  const rng = makeRng(`portal:${SEASON_YEAR}`);
  const out = [];
  const candidates = shuffle(
    rng,
    players.filter((p) => p.eligibilityYear <= 3 && p.depth <= 3 && ['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'DB'].includes(p.pos))
  ).slice(0, 210);

  const STATUS = ['Committed', 'Committed', 'Committed', 'Entered', 'Entered', 'Withdrawn'];

  for (const p of candidates) {
    const from = teams.find((t) => t.id === p.teamId);
    const status = STATUS[Math.floor(rng() * STATUS.length)];
    let to = null;
    if (status === 'Committed') {
      // Most D3 transfers move within a region; some move up or down in level.
      const pool = teams.filter((t) => t.id !== from.id && (rng() < 0.68 ? t.region === from.region : true));
      to = pool[Math.floor(rng() * pool.length)];
    }
    const dayOffset = Math.floor(rng() * 120);
    out.push({
      id: `tp-${p.id}`,
      playerId: p.id,
      player: p,
      fromTeamId: from.id,
      toTeamId: to ? to.id : null,
      status,
      dayOffset,
      note:
        status === 'Withdrawn'
          ? 'Withdrew from the portal'
          : status === 'Entered'
            ? 'Available'
            : `Committed to ${to.name}`,
    });
  }
  out.sort((a, b) => a.dayOffset - b.dayOffset);
  return out;
}

/* ------------------------------------------------------------------ *
 * Convenience selectors
 * ------------------------------------------------------------------ */

export function getTeam(id) {
  return getDb().teamById.get(id);
}

export function getConference(id) {
  return CONFERENCES.find((c) => c.id === id);
}

export function teamsInConference(confId) {
  return getDb().teams.filter((t) => t.conferenceId === confId);
}

export function teamSchedule(teamId) {
  const db = getDb();
  return db.games
    .filter((g) => g.homeId === teamId || g.awayId === teamId)
    .sort((a, b) => a.week - b.week)
    .map((g) => {
      const r = db.gameResult.get(g.id);
      const isHome = g.homeId === teamId;
      return {
        game: g,
        opponentId: isHome ? g.awayId : g.homeId,
        isHome,
        points: r ? (isHome ? r.homePoints : r.awayPoints) : null,
        oppPoints: r ? (isHome ? r.awayPoints : r.homePoints) : null,
        result: r ? (isHome ? r.homePoints - r.awayPoints : r.awayPoints - r.homePoints) : null,
      };
    });
}

export function rosterWithStats(teamId) {
  const db = getDb();
  const season = playerSeasonStats();
  return (db.rosterByTeam.get(teamId) ?? []).map((p) => ({
    ...p,
    stats: season.get(p.id) ?? null,
  }));
}

export function gamesByWeek(week) {
  return getDb().games.filter((g) => g.week === week);
}
