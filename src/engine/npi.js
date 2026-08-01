/**
 * NCAA Power Index (NPI) — approximation.
 *
 * The NCAA's published NPI is an iterative résumé rating: every contest is worth
 * the opponent's own NPI adjusted for the result, a team's rating is the average
 * of its contest values, and the whole system is solved by repeated passes until
 * it converges. Quality-win bonuses reward beating strong opponents.
 *
 * This is a faithful reimplementation of that STRUCTURE with tunable constants,
 * not a bit-for-bit copy of the committee's published parameters. Every knob is
 * exposed in `DEFAULT_PARAMS` and surfaced in the Playoff Sandbox UI so the
 * ratings can be recalibrated as the real parameters change. Ratings are
 * labelled "NPI (model)" throughout the app for that reason.
 *
 * Notably faithful pieces:
 *  - No margin of victory. Wins and losses only.
 *  - Road wins are worth more than home wins.
 *  - Quality-win bonus above an opponent-strength threshold.
 *  - Optional "drop results that lower your average" rule for qualifying teams.
 */

export const DEFAULT_PARAMS = {
  initial: 50,
  iterations: 60,
  winValue: 25,     // added to the opponent's NPI for a win
  lossValue: 25,    // subtracted for a loss
  homeAdjust: 1.6,  // road wins worth more, home wins worth less
  qwbThreshold: 60, // opponent NPI above which a win earns a bonus
  qwbRate: 0.25,    // bonus per point of opponent NPI above the threshold
  qwbCap: 6,
  dropBadResults: true,   // teams above `dropEligibility` drop results that drag their average
  dropEligibility: 50,
  maxDropped: 3,
  /**
   * Regularization. Early in a season the schedule graph is sparse and barely
   * connected, and an unconstrained iteration amplifies: an undefeated team
   * gains on opponents who themselves gained, pass after pass, and the ratings
   * run away (a 3-week spread of ~290 rather than ~70).
   *
   * Each team is credited with this many notional contests against an
   * average (50-rated) opponent. A team with three games is pulled hard toward
   * the mean; a team with eleven is barely touched. This is the same shrinkage
   * that keeps any résumé rating from being meaningless in September.
   */
  priorGames: 2,
};

/**
 * @param {Array} teams
 * @param {Array} results  [{ homeId, awayId, homePoints, awayPoints, neutral? }]
 * @param {object} [params]
 * @returns {Map<string, {npi:number, wins:number, losses:number, ties:number, contests:Array}>}
 */
export function computeNpi(teams, results, params = {}) {
  const P = { ...DEFAULT_PARAMS, ...params };

  const byTeam = new Map();
  for (const t of teams) {
    byTeam.set(t.id, { teamId: t.id, npi: P.initial, wins: 0, losses: 0, ties: 0, contests: [] });
  }

  for (const g of results) {
    if (g.homePoints == null || g.awayPoints == null) continue;
    const h = byTeam.get(g.homeId);
    const a = byTeam.get(g.awayId);
    if (!h || !a) continue;
    const homeWon = g.homePoints > g.awayPoints;
    const tie = g.homePoints === g.awayPoints;
    h.contests.push({ oppId: g.awayId, won: homeWon, tie, home: !g.neutral });
    a.contests.push({ oppId: g.homeId, won: !homeWon && !tie, tie, home: false, away: !g.neutral });
    if (tie) {
      h.ties += 1;
      a.ties += 1;
    } else if (homeWon) {
      h.wins += 1;
      a.losses += 1;
    } else {
      a.wins += 1;
      h.losses += 1;
    }
  }

  // Iterate to a fixed point.
  for (let iter = 0; iter < P.iterations; iter++) {
    const next = new Map();
    let maxDelta = 0;

    for (const [id, rec] of byTeam) {
      if (rec.contests.length === 0) {
        next.set(id, P.initial);
        continue;
      }
      const values = rec.contests.map((c) => contestValue(c, byTeam, P));
      // Shrink toward the league average by the strength of the prior.
      for (let k = 0; k < P.priorGames; k++) {
        values.push({ value: P.initial, won: false, prior: true });
      }
      let used = values;

      if (P.dropBadResults && rec.npi >= P.dropEligibility) {
        const mean = values.reduce((s, v) => s + v.value, 0) / values.length;
        const sorted = values.slice().sort((x, y) => x.value - y.value);
        const droppable = sorted.filter((v) => v.value < mean && v.won).slice(0, P.maxDropped);
        if (droppable.length && droppable.length < values.length) {
          const dropSet = new Set(droppable);
          used = values.filter((v) => !dropSet.has(v));
        }
      }

      const avg = used.reduce((s, v) => s + v.value, 0) / used.length;
      const qwb = Math.min(
        P.qwbCap,
        rec.contests.reduce((s, c) => {
          if (!c.won) return s;
          const opp = byTeam.get(c.oppId);
          if (!opp) return s;
          return s + Math.max(0, opp.npi - P.qwbThreshold) * P.qwbRate;
        }, 0) / rec.contests.length
      );

      next.set(id, avg + qwb);
    }

    // Re-center on `initial`. Each contest value is an opponent's rating plus or
    // minus a fixed amount, so without this the whole scale drifts every pass
    // and never reaches a fixed point. Anchoring the league mean makes the
    // ratings converge and keeps them on a readable ~25-80 scale.
    let sum = 0;
    for (const v of next.values()) sum += v;
    const shift = P.initial - sum / next.size;

    for (const [id, v] of next) {
      const centered = v + shift;
      const rec = byTeam.get(id);
      maxDelta = Math.max(maxDelta, Math.abs(centered - rec.npi));
      rec.npi = centered;
    }
    if (maxDelta < 0.001) break;
  }

  return byTeam;
}

function contestValue(c, byTeam, P) {
  const opp = byTeam.get(c.oppId);
  const oppNpi = opp ? opp.npi : P.initial;
  let v;
  if (c.tie) v = oppNpi;
  else if (c.won) v = oppNpi + P.winValue;
  else v = oppNpi - P.lossValue;
  // Venue: a road win counts for more, a home loss for less.
  if (c.won) v += c.home ? -P.homeAdjust : P.homeAdjust;
  else if (!c.tie) v += c.home ? -P.homeAdjust : P.homeAdjust;
  return { value: v, won: c.won, oppId: c.oppId };
}

/** Strength of schedule: average opponent NPI. */
export function strengthOfSchedule(rec, byTeam) {
  if (!rec.contests.length) return 0;
  return (
    rec.contests.reduce((s, c) => s + (byTeam.get(c.oppId)?.npi ?? 0), 0) / rec.contests.length
  );
}
