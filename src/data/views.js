/**
 * Derived views shared across pages. Thin joins over the warehouse selectors —
 * this is the layer a GraphQL resolver would occupy in a networked deployment.
 */

import * as W from './warehouse.js';

/** One row per team: identity + record + efficiency + NPI, ranked. */
export function teamRows(now, npiParams) {
  const db = W.getDb();
  const season = W.teamSeasonStats();
  const npi = W.npiRatings(npiParams, now);
  const standing = new Map(W.standings().map((s) => [s.teamId, s]));

  const rows = db.teams.map((t) => {
    const s = season.get(t.id);
    const n = npi.get(t.id);
    const st = standing.get(t.id);
    return {
      id: t.id,
      team: t,
      name: t.name,
      abbr: t.abbr,
      conference: t.conference,
      conferenceId: t.conferenceId,
      region: t.region,
      wins: n?.wins ?? 0,
      losses: n?.losses ?? 0,
      confWins: st?.confWins ?? 0,
      confLosses: st?.confLosses ?? 0,
      record: `${n?.wins ?? 0}-${n?.losses ?? 0}`,
      npi: n?.npi ?? 0,
      sos: n?.sos ?? 0,
      games: s.games,
      pointsFor: s.pointsFor,
      pointsAgainst: s.pointsAgainst,
      ppg: s.games ? s.pointsFor / s.games : 0,
      papg: s.games ? s.pointsAgainst / s.games : 0,
      margin: s.games ? (s.pointsFor - s.pointsAgainst) / s.games : 0,
      epaPerPlay: s.epaPerPlay,
      epaPerPass: s.epaPerPass,
      epaPerRush: s.epaPerRush,
      epaAllowedPerPlay: s.epaAllowedPerPlay,
      netEpa: s.epaPerPlay - s.epaAllowedPerPlay,
      successRate: s.successRate,
      successRateAllowed: s.successRateAllowed,
      passSuccessRate: s.passSuccessRate,
      rushSuccessRate: s.rushSuccessRate,
      explosiveRate: s.explosiveRate,
      explosiveRateAllowed: s.explosiveRateAllowed,
      thirdDownRate: s.thirdDownRate,
      fourthDownRate: s.fourthDownRate,
      redZoneTdRate: s.redZoneTdRate,
      yardsPerPlay: s.yardsPerPlay,
      yardsPerPlayAllowed: s.yardsPerPlayAllowed,
      yardsPerAttempt: s.yardsPerAttempt,
      yardsPerCarry: s.yardsPerCarry,
      completionPct: s.completionPct,
      sackRateAllowed: s.sackRateAllowed,
      avgStartYtg: s.avgStartYtg,
      pointsPerDrive: s.pointsPerDrive,
      turnoverMargin: s.turnoverMargin,
      takeaways: s.takeaways,
      turnovers: s.turnovers,
      penalties: s.penalties,
      penaltyYards: s.penaltyYards,
      stats: s,
    };
  });

  rows.sort((a, b) => b.npi - a.npi);
  rows.forEach((r, i) => {
    r.npiRank = i + 1;
  });
  return rows;
}

/** Rank map for a metric across all teams: teamId -> 1-based rank. */
export function rankBy(rows, key, ascending = false) {
  const sorted = rows.slice().sort((a, b) => (ascending ? a[key] - b[key] : b[key] - a[key]));
  const m = new Map();
  sorted.forEach((r, i) => m.set(r.id, i + 1));
  return m;
}

/** One row per player who has recorded a snap, joined to identity. */
export function playerRows() {
  const db = W.getDb();
  const season = W.playerSeasonStats();
  const rows = [];
  for (const [playerId, s] of season) {
    const p = db.playerById.get(playerId);
    if (!p) continue;
    const team = db.teamById.get(p.teamId);
    rows.push({
      id: playerId,
      player: p,
      team,
      name: p.name,
      pos: p.pos,
      cls: p.class,
      teamAbbr: team.abbr,
      conference: team.conference,
      conferenceId: team.conferenceId,
      ...s,
    });
  }
  return rows;
}

/** Games for a week with their current live status and score. */
export function weekBoard(week, now) {
  const db = W.getDb();
  return W.gamesByWeek(week).map((g) => {
    const st = W.liveState(g, now);
    const view = st.status === 'scheduled' ? null : W.liveGameView(g.id, now);
    const last = view?.parsed?.plays?.[view.parsed.plays.length - 1];
    return {
      game: g,
      home: db.teamById.get(g.homeId),
      away: db.teamById.get(g.awayId),
      status: st.status,
      progress: st.progress,
      startsInMin: st.startsInMin,
      homeScore: view?.parsed?.finalScore?.home ?? null,
      awayScore: view?.parsed?.finalScore?.away ?? null,
      quarter: last?.quarter ?? null,
      clock: last?.quarterClock ?? null,
      lastPlay: last?.text ?? null,
    };
  });
}
