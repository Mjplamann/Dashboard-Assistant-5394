/**
 * Playoff field selection and bracket construction.
 *
 * Division III football's championship field is 40 teams:
 *  - Pool A: one automatic qualifier per eligible conference (the champion).
 *  - Pool C: at-large selections, taken by NPI order from everyone left.
 *  - Eight first-round games get the field from 40 down to 32; the top 24 seeds
 *    are idle that weekend.
 *
 * Real bracketing also weighs regional proximity for travel. We apply a light
 * regional-pairing pass so first-round matchups are geographically plausible,
 * then seed strictly by NPI.
 */

export const FIELD_SIZE = 40;

/**
 * @param {Array} teams
 * @param {Map} npiMap  output of computeNpi
 * @param {Array} standings [{ teamId, confWins, confLosses, wins, losses }]
 * @returns {{ autoBids: Array, atLarge: Array, field: Array, bubble: Array }}
 */
export function selectField(teams, npiMap, standings, opts = {}) {
  const fieldSize = opts.fieldSize ?? FIELD_SIZE;
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const standingBy = new Map(standings.map((s) => [s.teamId, s]));

  const rec = (id) => {
    const n = npiMap.get(id);
    const s = standingBy.get(id);
    return {
      teamId: id,
      team: teamById.get(id),
      npi: n?.npi ?? 0,
      wins: n?.wins ?? 0,
      losses: n?.losses ?? 0,
      confWins: s?.confWins ?? 0,
      confLosses: s?.confLosses ?? 0,
    };
  };

  // --- Pool A: conference champions -------------------------------
  const byConf = new Map();
  for (const t of teams) {
    if (!byConf.has(t.conferenceId)) byConf.set(t.conferenceId, []);
    byConf.get(t.conferenceId).push(rec(t.id));
  }

  const autoBids = [];
  for (const [confId, members] of byConf) {
    const sorted = members.slice().sort((a, b) => {
      const aPct = a.confWins + a.confLosses ? a.confWins / (a.confWins + a.confLosses) : 0;
      const bPct = b.confWins + b.confLosses ? b.confWins / (b.confWins + b.confLosses) : 0;
      if (bPct !== aPct) return bPct - aPct;
      return b.npi - a.npi; // NPI breaks conference ties
    });
    if (sorted.length) {
      autoBids.push({ ...sorted[0], bid: 'A', conferenceId: confId });
    }
  }

  // --- Pool C: at-large by NPI ------------------------------------
  const taken = new Set(autoBids.map((a) => a.teamId));
  const pool = teams
    .map((t) => rec(t.id))
    .filter((r) => !taken.has(r.teamId))
    // A losing record is a practical disqualifier for at-large consideration.
    .filter((r) => r.wins >= r.losses)
    .sort((a, b) => b.npi - a.npi);

  const slots = Math.max(0, fieldSize - autoBids.length);
  const atLarge = pool.slice(0, slots).map((r) => ({ ...r, bid: 'C' }));
  const bubble = pool.slice(slots, slots + 8).map((r, i) => ({ ...r, bid: null, missBy: i + 1 }));

  const field = [...autoBids, ...atLarge]
    .sort((a, b) => b.npi - a.npi)
    .map((r, i) => ({ ...r, seed: i + 1 }));

  return { autoBids, atLarge, field, bubble };
}

/**
 * Build the bracket. Field of 40 -> 8 first-round games (seeds 25-40),
 * then a standard 32-team bracket.
 */
export function buildBracket(field) {
  const n = field.length;
  // Reduce the field to the nearest power of two with a first round among the
  // lowest seeds. 40 teams -> 8 games, 24 byes. Works for any field size.
  let pow = 1;
  while (pow * 2 <= n) pow *= 2;
  const playInCount = Math.min(n, 2 * (n - pow));
  const byes = field.slice(0, n - playInCount);
  const playIn = field.slice(n - playInCount);

  const firstRound = [];
  for (let i = 0; i < playIn.length / 2; i++) {
    const high = playIn[i];
    const low = playIn[playIn.length - 1 - i];
    if (high && low) firstRound.push({ round: 1, high, low });
  }

  // Regional sanity pass: swap opponents where it keeps both games in-region.
  for (let i = 0; i < firstRound.length; i++) {
    for (let j = i + 1; j < firstRound.length; j++) {
      const a = firstRound[i];
      const b = firstRound[j];
      const cost = (g) => (g.high.team?.region === g.low.team?.region ? 0 : 1);
      const before = cost(a) + cost(b);
      const swapA = { ...a, low: b.low };
      const swapB = { ...b, low: a.low };
      const after = cost(swapA) + cost(swapB);
      if (after < before) {
        firstRound[i] = swapA;
        firstRound[j] = swapB;
      }
    }
  }

  return {
    byes,
    firstRound,
    rounds: ['First Round', 'Second Round', 'Sectional Semifinal', 'Sectional Final', 'Semifinal', 'Stagg Bowl'],
  };
}

/**
 * Project the rest of a bracket by NPI, so the sandbox can show a full path.
 * Higher NPI advances; this is a projection, not a simulation.
 */
export function projectBracket(field) {
  const { byes, firstRound } = buildBracket(field);
  const advancing = [
    ...byes,
    ...firstRound.map((g) => (g.high.npi >= g.low.npi ? g.high : g.low)),
  ].sort((a, b) => a.seed - b.seed);

  const rounds = [];
  let alive = advancing;
  const names = ['Second Round', 'Sectional Semifinal', 'Sectional Final', 'Semifinal', 'Stagg Bowl'];
  let ri = 0;
  while (alive.length > 1 && ri < names.length) {
    const games = [];
    const next = [];
    for (let i = 0; i < alive.length / 2; i++) {
      const high = alive[i];
      const low = alive[alive.length - 1 - i];
      if (!high || !low) continue;
      const winner = high.npi >= low.npi ? high : low;
      games.push({ round: names[ri], high, low, winner });
      next.push(winner);
    }
    rounds.push({ name: names[ri], games });
    alive = next.sort((a, b) => a.seed - b.seed);
    ri++;
  }
  return { byes, firstRound, rounds, champion: alive[0] ?? null };
}
