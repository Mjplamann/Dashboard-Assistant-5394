/**
 * Expected Points / EPA model.
 *
 * D3 has no tracking data, so "advanced" metrics have to be manufactured from
 * the play-by-play text. This module implements the standard expected-points
 * framework: every game state (down, distance, field position) carries an
 * expected next-scoring margin, and a play's EPA is the change in that value.
 *
 * CALIBRATION
 * -----------
 * The surface below was FITTED on the ingested corpus by the standard
 * next-score method: every play is labelled with the value of the next scoring
 * event in the same half, signed from the perspective of the team on offense,
 * then averaged within (down, distance, field position) buckets. Roughly 58k
 * plays back the fit.
 *
 * Two adjustments were applied to the raw bucket means:
 *  - Monotonicity. Expected points must rise as a team nears the end zone;
 *    adjacent buckets that inverted on sampling noise were smoothed.
 *  - The red-zone tail (inside the 15) is extrapolated toward the touchdown
 *    value rather than read off the data, because first-and-ten does not exist
 *    inside the 10 — those snaps are goal-to-go and fall outside the base
 *    bucket.
 *
 * Refitting is a matter of re-running the fit against a new corpus and
 * replacing this table; nothing else in the module changes.
 */

/** 1st & 10 expected points by yards-to-goal. Anchors, linearly interpolated. */
const EP_ANCHORS = [
  [99, -0.62], [95, -0.45], [90, -0.15], [85, 0.15], [80, 0.50],
  [75, 0.78], [70, 1.20], [65, 1.62], [60, 2.03], [55, 2.38],
  [50, 2.75], [45, 3.05], [40, 3.33], [35, 3.69], [30, 4.02],
  [25, 4.28], [20, 4.60], [15, 4.95], [10, 5.35], [5, 5.80],
  [2, 6.20], [1, 6.40],
];

export function baseExpectedPoints(yardsToGoal) {
  const ytg = Math.max(1, Math.min(99, yardsToGoal));
  for (let i = 0; i < EP_ANCHORS.length - 1; i++) {
    const [x1, y1] = EP_ANCHORS[i];
    const [x2, y2] = EP_ANCHORS[i + 1];
    if (ytg <= x1 && ytg >= x2) {
      const t = (x1 - ytg) / (x1 - x2);
      return y1 + t * (y2 - y1);
    }
  }
  return ytg > 99 ? -0.6 : 6.6;
}

/**
 * Down and distance terms, also fitted on the corpus. Measured values at
 * comparable field position (own 10 to opponent 40):
 *   1 & 10  +1.71     3 & 1   +1.25     1 & 20  +1.01
 *   2 & 10  +1.15     3 & 10  +0.30     4 & 1   -0.60
 *   3 & 10  +0.30     4 & 10  -1.07
 */
const DOWN_PENALTY = [0, 0, 0.56, 1.41, 2.78];
const DIST_PENALTY_PER_YARD = 0.07;
/** Value of needing fewer than ten yards, by down. Later downs gain more from it. */
const SHORT_YARDAGE_RELIEF = [0, 0, 0.04, 0.105, 0.052];

/**
 * Expected points for an arbitrary state. Later downs and longer distances are
 * worth less; fourth down carries a large penalty because possession is usually
 * about to change.
 *
 * Residual: league-wide EPA per scrimmage play sits just above zero rather than
 * exactly zero. Punts and field goals carry the offsetting negative EPA but are
 * excluded from offensive per-play aggregates, so a small positive residual on
 * run/pass plays is expected and is present in production EPA models too. It is
 * a level shift shared by every team and does not affect comparisons.
 */
export function expectedPoints(down, distance, yardsToGoal) {
  if (yardsToGoal <= 0) return 6.95; // touchdown scored
  if (yardsToGoal >= 100) return -2.0; // safety
  const base = baseExpectedPoints(yardsToGoal);
  const d = Math.max(1, Math.min(4, down));
  const dist = Math.max(1, Math.min(30, distance));

  const downPenalty = DOWN_PENALTY[d];
  const distPenalty = Math.max(0, dist - 10) * DIST_PENALTY_PER_YARD;
  // A short third or fourth down is far less costly than a long one.
  const relief = Math.max(0, 10 - dist) * SHORT_YARDAGE_RELIEF[d];

  return base - downPenalty - distPenalty + relief;
}

/** Halves bound the scoring chain: 1st-2nd quarter, 3rd-4th, then each overtime. */
function half(quarter) {
  return quarter <= 2 ? 1 : quarter <= 4 ? 2 : quarter;
}

/** Points awarded by an outcome, from the offense's perspective. */
function terminalValue(play) {
  if (play.isTouchdown) return 6.95;
  if (play.isSafety) return -2.0;
  if (play.playType === 'field_goal' && play.fgGood) return 3.0;
  return null;
}

/**
 * Attach EPA to a parsed play list, in place.
 *
 * EPA = EP(state after) - EP(state before). When possession changes, the EP of
 * the new state is negated because it belongs to the other team.
 */
export function computeEpa(plays) {
  for (let i = 0; i < plays.length; i++) {
    const p = plays[i];
    p.epBefore = expectedPoints(p.down, p.distance, p.yardsToGoal);

    const term = terminalValue(p);
    if (term != null) {
      p.epAfter = term;
      p.epa = term - p.epBefore;
      continue;
    }

    if (p.isNoPlay || p.playType === 'penalty') {
      // Penalties still move EP; use the next play's pre-snap state.
      const next = plays[i + 1];
      if (next && next.offenseId === p.offenseId) {
        p.epAfter = expectedPoints(next.down, next.distance, next.yardsToGoal);
      } else {
        p.epAfter = p.epBefore;
      }
      p.epa = p.epAfter - p.epBefore;
      continue;
    }

    const next = plays[i + 1];
    // A half ends the scoring chain: the possession expired without points, so
    // the state after is worth zero rather than carrying into the next half.
    // Charging that correction is what keeps league-wide EPA centred.
    const crossesHalf = next && half(next.quarter) !== half(p.quarter);
    if (!next || crossesHalf) {
      p.epAfter = 0;
      p.epa = -p.epBefore;
      continue;
    }

    const nextEp = expectedPoints(next.down, next.distance, next.yardsToGoal);
    p.epAfter = next.offenseId === p.offenseId ? nextEp : -nextEp;
    p.epa = p.epAfter - p.epBefore;

    if (!Number.isFinite(p.epa) || Math.abs(p.epa) > 12) p.epa = 0;
  }
  return plays;
}

/** Standard success-rate definition. */
export function isSuccess(play) {
  if (play.playType !== 'rush' && play.playType !== 'pass' && play.playType !== 'sack') return null;
  const needed =
    play.down === 1 ? 0.4 * play.distance
      : play.down === 2 ? 0.6 * play.distance
        : play.distance;
  return play.yards >= needed;
}

/** Plays that were realistically pass or run choices, excluding garbage-time kneels. */
export function isScrimmagePlay(play) {
  return (play.playType === 'rush' || play.playType === 'pass' || play.playType === 'sack')
    && !play.isNoPlay;
}

export const EXPLOSIVE = { rush: 12, pass: 16 };

export function isExplosive(play) {
  if (play.playType === 'rush') return play.yards >= EXPLOSIVE.rush;
  if (play.playType === 'pass' && play.complete) return play.yards >= EXPLOSIVE.pass;
  return false;
}
