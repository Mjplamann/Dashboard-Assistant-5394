/**
 * Schedule construction.
 *
 * D3 schedules are ~10 games: a round-robin (or near round-robin) inside the
 * conference plus 1-3 non-conference games. We build conference play with a
 * circle-method round robin so every team gets a balanced home/away split, then
 * fill remaining weeks with cross-conference matchups.
 */

import { makeRng, shuffle } from './rng.js';

export const WEEKS = 11;

function roundRobin(teamIds, rng) {
  const list = shuffle(rng, teamIds);
  if (list.length % 2 === 1) list.push(null); // bye marker
  const n = list.length;
  const rounds = [];
  const arr = list.slice();
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a && b) {
        // Alternate home/away by round so the split stays balanced.
        pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
      }
    }
    rounds.push(pairs);
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop());
    arr.splice(0, arr.length, fixed, ...rest);
  }
  return rounds;
}

/**
 * @param {Array} teams
 * @param {number} seasonYear
 * @returns {Array} game rows { id, week, homeId, awayId, isConference, kickoffOffsetMin }
 */
export function buildSchedule(teams, seasonYear) {
  const rng = makeRng(`schedule:${seasonYear}`);
  const byConf = new Map();
  for (const t of teams) {
    if (!byConf.has(t.conferenceId)) byConf.set(t.conferenceId, []);
    byConf.get(t.conferenceId).push(t.id);
  }

  /** week -> array of matchups */
  const weeks = Array.from({ length: WEEKS }, () => []);
  const busy = Array.from({ length: WEEKS }, () => new Set());

  // 1. Conference round robin, back-loaded into the season the way D3 schedules run.
  for (const [confId, ids] of byConf) {
    const rounds = roundRobin(ids, makeRng(`rr:${confId}:${seasonYear}`));
    const confWeeks = rounds.length;
    const startWeek = Math.max(0, WEEKS - confWeeks);
    rounds.forEach((pairs, i) => {
      const w = startWeek + i;
      if (w >= WEEKS) return;
      for (const [homeId, awayId] of pairs) {
        weeks[w].push({ homeId, awayId, isConference: true });
        busy[w].add(homeId);
        busy[w].add(awayId);
      }
    });
  }

  // 2. Non-conference fill for early weeks.
  for (let w = 0; w < WEEKS; w++) {
    const free = shuffle(rng, teams.map((t) => t.id).filter((id) => !busy[w].has(id)));
    const pool = free.slice();
    while (pool.length >= 2) {
      const a = pool.shift();
      // Prefer an opponent from a different conference and a similar region.
      const teamA = teams.find((t) => t.id === a);
      let bIdx = pool.findIndex((id) => {
        const tb = teams.find((t) => t.id === id);
        return tb.conferenceId !== teamA.conferenceId && tb.region === teamA.region;
      });
      if (bIdx === -1) {
        bIdx = pool.findIndex((id) => {
          const tb = teams.find((t) => t.id === id);
          return tb.conferenceId !== teamA.conferenceId;
        });
      }
      if (bIdx === -1) break;
      const b = pool.splice(bIdx, 1)[0];
      const homeFirst = rng() < 0.5;
      weeks[w].push({
        homeId: homeFirst ? a : b,
        awayId: homeFirst ? b : a,
        isConference: false,
      });
    }
  }

  const games = [];
  weeks.forEach((matchups, w) => {
    matchups.forEach((m, i) => {
      // Stagger kickoffs across a Saturday slate: noon / 1 / 2 / 3:30 / 6 pm local-ish.
      const slot = [0, 60, 120, 210, 360][i % 5];
      games.push({
        id: `${seasonYear}-w${w + 1}-${m.awayId}-at-${m.homeId}`,
        seasonYear,
        week: w + 1,
        homeId: m.homeId,
        awayId: m.awayId,
        isConference: m.isConference,
        kickoffOffsetMin: slot,
      });
    });
  });
  return games;
}
