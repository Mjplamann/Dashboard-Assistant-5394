/**
 * In-game win probability.
 *
 * A closed-form model rather than a fitted one: the margin a team needs to
 * overcome is compared against the standard deviation of remaining scoring,
 * which shrinks as the clock runs out. Possession value is folded in through
 * the expected points of the current drive state.
 *
 * Inputs come entirely from parsed play-by-play, so this runs identically on
 * simulated and real feeds.
 */

import { expectedPoints } from './epa.js';

function normalCdf(z) {
  // Zelen & Severo approximation.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}

/**
 * @param {object} s
 * @param {number} s.scoreDiff  offense score minus defense score
 * @param {number} s.secondsRemaining seconds left in regulation
 * @param {number} s.down
 * @param {number} s.distance
 * @param {number} s.yardsToGoal
 * @param {number} [s.pregameEdge] expected point margin for the offense, pregame
 * @returns {number} win probability for the team with the ball, 0-1
 */
export function winProbability(s) {
  const t = Math.max(0, Math.min(3600, s.secondsRemaining));
  if (t <= 0) {
    if (s.scoreDiff > 0) return 1;
    if (s.scoreDiff < 0) return 0;
    return 0.5;
  }

  const ep = expectedPoints(s.down ?? 1, s.distance ?? 10, s.yardsToGoal ?? 75);
  const effectiveMargin = s.scoreDiff + ep * driveWeight(t);

  // Remaining-scoring uncertainty: ~ +/-16 points over a full game, collapsing
  // toward zero at the whistle.
  const sd = 4.9 * Math.sqrt((t + 45) / 900) + 1.2;

  // Pregame team-quality prior, decaying as actual results accumulate.
  const prior = (s.pregameEdge ?? 0) * (t / 3600) * 0.35;

  let wp = normalCdf((effectiveMargin + prior) / sd);

  // A tie with little time left heads for overtime, not a coin flip decided by EP.
  if (Math.abs(s.scoreDiff) < 0.5 && t < 60) wp = 0.5 + (wp - 0.5) * (t / 60);

  return Math.max(0.005, Math.min(0.995, wp));
}

/** Possession is worth its full EP early and progressively more late. */
function driveWeight(secondsRemaining) {
  if (secondsRemaining > 1800) return 0.55;
  if (secondsRemaining > 600) return 0.75;
  return 0.95;
}

/**
 * Win-probability series for a parsed game, from the home team's perspective.
 * @returns {Array<{index:number, quarter:number, clock:number, gameClock:number, homeWp:number, ...}>}
 */
export function winProbabilitySeries(plays, ctx) {
  const { homeId, pregameEdge = 0 } = ctx;
  const out = [];
  for (const p of plays) {
    const offIsHome = p.offenseId === homeId;
    const scoreDiff = offIsHome
      ? p.homeScoreBefore - p.awayScoreBefore
      : p.awayScoreBefore - p.homeScoreBefore;
    const wpOff = winProbability({
      scoreDiff,
      secondsRemaining: p.gameClock,
      down: p.down,
      distance: p.distance,
      yardsToGoal: p.yardsToGoal,
      pregameEdge: offIsHome ? pregameEdge : -pregameEdge,
    });
    out.push({
      index: p.index,
      quarter: p.quarter,
      clock: p.quarterClock,
      gameClock: p.gameClock,
      homeWp: offIsHome ? wpOff : 1 - wpOff,
      offenseId: p.offenseId,
      text: p.text,
      homeScore: p.homeScoreAfter,
      awayScore: p.awayScoreAfter,
    });
  }
  // Each entry's `homeWp` is the state BEFORE that snap, so a play's win
  // probability added is the forward difference. Attributing the backward
  // difference would credit every play with its predecessor's swing.
  for (let i = 0; i < out.length; i++) {
    const next = out[i + 1];
    out[i].homeWpa = next ? next.homeWp - out[i].homeWp : 0;
  }
  return out;
}
