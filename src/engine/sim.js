/**
 * Game simulator.
 *
 * IMPORTANT ARCHITECTURAL NOTE
 * ---------------------------
 * This module's only public output is an array of play-by-play *text lines* in
 * the format NCAA Sports Information Directors publish. It deliberately does
 * NOT export box scores, yardage totals or any structured stat object.
 *
 * Everything the app displays is re-derived by parsing that text (see pbp.js),
 * exactly as it would be if the lines came from a scraped SID feed. That keeps
 * the analytics layer honest: replace this file with a real scraper that yields
 * the same line format and the rest of the platform is unchanged.
 */

import { makeRng, normal, clamp } from './rng.js';

const QUARTER_SECONDS = 900;

/* ------------------------------------------------------------------ *
 * Field position helpers
 * ------------------------------------------------------------------ */

/**
 * ytg = yards to the opponent's goal line. Out-of-range values are the end
 * zones: <= 0 is the defense's end zone (touchdown), >= 100 is the offense's
 * own end zone (safety).
 */
function spotText(ytg, offAbbr, defAbbr) {
  if (ytg <= 0) return `${defAbbr}0`;
  if (ytg >= 100) return `${offAbbr}0`;
  if (ytg === 50) return `${offAbbr}50`;
  if (ytg > 50) return `${offAbbr}${100 - ytg}`;
  return `${defAbbr}${ytg}`;
}

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const ORDINAL = ['1st', '2nd', '3rd', '4th', 'OT'];

/* ------------------------------------------------------------------ *
 * Team ability derived from roster
 * ------------------------------------------------------------------ */

function unitRatings(roster) {
  const avg = (pos, n) => {
    const g = roster.filter((p) => p.pos === pos).slice(0, n);
    return g.reduce((s, p) => s + p.rating, 0) / Math.max(1, g.length);
  };
  return {
    qb: avg('QB', 1),
    rb: avg('RB', 2),
    wr: avg('WR', 4),
    ol: avg('OL', 5),
    dl: avg('DL', 4),
    lb: avg('LB', 3),
    db: avg('DB', 4),
    k: avg('K', 1),
    p: avg('P', 1),
  };
}

/** Target share weights: WR1 gets the most, TEs and backs fill in. */
function receiverBoard(roster) {
  const board = [];
  const wrs = roster.filter((p) => p.pos === 'WR').slice(0, 5);
  const tes = roster.filter((p) => p.pos === 'TE').slice(0, 2);
  const rbs = roster.filter((p) => p.pos === 'RB').slice(0, 3);
  wrs.forEach((p, i) => board.push({ p, w: [30, 22, 15, 8, 4][i] ?? 3 }));
  tes.forEach((p, i) => board.push({ p, w: [12, 5][i] ?? 3 }));
  rbs.forEach((p, i) => board.push({ p, w: [9, 5, 2][i] ?? 1 }));
  return board;
}

function rusherBoard(roster) {
  const board = [];
  const rbs = roster.filter((p) => p.pos === 'RB').slice(0, 3);
  rbs.forEach((p, i) => board.push({ p, w: [42, 24, 10][i] ?? 4 }));
  const qb = roster.find((p) => p.pos === 'QB');
  if (qb) board.push({ p: qb, w: 16 });
  const wr = roster.find((p) => p.pos === 'WR');
  if (wr) board.push({ p: wr, w: 3 });
  return board;
}

function defenderBoard(roster) {
  const board = [];
  roster.filter((p) => p.pos === 'LB').slice(0, 4).forEach((p) => board.push({ p, w: 10 }));
  roster.filter((p) => p.pos === 'DB').slice(0, 5).forEach((p) => board.push({ p, w: 8 }));
  roster.filter((p) => p.pos === 'DL').slice(0, 4).forEach((p) => board.push({ p, w: 7 }));
  return board;
}

function drawBoard(rng, board) {
  let total = 0;
  for (const b of board) total += b.w;
  let r = rng() * total;
  for (const b of board) {
    r -= b.w;
    if (r <= 0) return b.p;
  }
  return board[board.length - 1].p;
}

/* ------------------------------------------------------------------ *
 * Kicking
 * ------------------------------------------------------------------ */

function fieldGoalProb(distance, kickerRating) {
  // D3 baseline: sharply worse beyond 40 than FBS.
  const base = 1 / (1 + Math.exp((distance - 38.5) / 6.2));
  const skill = (kickerRating - 60) / 100; // +/- ~0.2
  return clamp(base + skill * 0.35, 0.02, 0.985);
}

function maxFgRange(kickerRating) {
  return Math.round(40 + (kickerRating - 55) * 0.32);
}

/* ------------------------------------------------------------------ *
 * Simulation
 * ------------------------------------------------------------------ */

/**
 * @returns {{ lines: string[] }} raw play-by-play feed
 */
export function simulateGame(game, home, away, homeRoster, awayRoster) {
  const rng = makeRng(`game:${game.id}`);

  const sides = {
    [home.id]: {
      team: home,
      roster: homeRoster,
      units: unitRatings(homeRoster),
      recv: receiverBoard(homeRoster),
      rush: rusherBoard(homeRoster),
      def: defenderBoard(homeRoster),
      qb: homeRoster.find((p) => p.pos === 'QB'),
      k: homeRoster.find((p) => p.pos === 'K'),
      p: homeRoster.find((p) => p.pos === 'P'),
      homeField: 1.6,
    },
    [away.id]: {
      team: away,
      roster: awayRoster,
      units: unitRatings(awayRoster),
      recv: receiverBoard(awayRoster),
      rush: rusherBoard(awayRoster),
      def: defenderBoard(awayRoster),
      qb: awayRoster.find((p) => p.pos === 'QB'),
      k: awayRoster.find((p) => p.pos === 'K'),
      p: awayRoster.find((p) => p.pos === 'P'),
      homeField: 0,
    },
  };

  // Per-game form: teams are not their average every Saturday.
  for (const id of Object.keys(sides)) {
    sides[id].form = normal(rng, 0, 4.5);
  }

  const lines = [];
  const score = { [home.id]: 0, [away.id]: 0 };

  let quarter = 1;
  let clock = QUARTER_SECONDS;
  let offId = rng() < 0.5 ? home.id : away.id;
  const receivedFirst = offId;

  let ytg = 75;
  let down = 1;
  let dist = 10;
  let driveOpen = false;
  let driveStartClock = clock;
  let drivePlays = 0;
  let driveStartYtg = 75;

  const defOf = (id) => (id === home.id ? away.id : home.id);

  lines.push(`=== ${ORDINAL[0]} Quarter ===`);

  const emitDriveStart = () => {
    const off = sides[offId];
    const def = sides[defOf(offId)];
    lines.push(
      `${off.team.abbr} drive start at ${fmtClock(clock)} (${ORDINAL[Math.min(quarter, 5) - 1]}) at ${spotText(ytg, off.team.abbr, def.team.abbr)}.`
    );
    driveOpen = true;
    driveStartClock = clock;
    driveStartYtg = ytg;
    drivePlays = 0;
  };

  const emitDriveEnd = (result) => {
    if (!driveOpen) return;
    const elapsed = driveStartClock - clock + (driveStartClock < clock ? QUARTER_SECONDS : 0);
    const yards = driveStartYtg - ytg;
    lines.push(
      `${sides[offId].team.abbr} drive end: ${drivePlays} plays, ${yards} yards, ${fmtClock(Math.max(0, elapsed))}. ${result}.`
    );
    driveOpen = false;
  };

  const kickoff = (kickingId, isSecondHalf = false) => {
    const kicking = sides[kickingId];
    const receivingId = defOf(kickingId);
    const receiving = sides[receivingId];
    const kicker = kicking.k;
    const dist65 = 58 + normal(rng, 0, 7);
    if (dist65 >= 63 || rng() < 0.42) {
      lines.push(`${kicker.sidName} kickoff 65 yards to the ${receiving.team.abbr}0, touchback.`);
      offId = receivingId;
      ytg = 75;
    } else {
      const landYard = clamp(Math.round(65 - dist65), 1, 25); // receiving team's own yardline
      const ret = clamp(Math.round(18 + normal(rng, 0, 9)), 0, 99);
      const returner = drawBoard(rng, receiving.recv);
      let endOwn = landYard + ret;
      if (endOwn >= 100) {
        lines.push(
          `${kicker.sidName} kickoff ${Math.round(dist65)} yards to the ${receiving.team.abbr}${landYard}, ${returner.sidName} return ${ret} yards to the ${kicking.team.abbr}0, TOUCHDOWN, clock ${fmtClock(clock)}.`
        );
        score[receivingId] += 6;
        offId = receivingId;
        ytg = 3;
        extraPoint(receivingId);
        kickoff(receivingId);
        return;
      }
      endOwn = clamp(endOwn, 1, 99);
      lines.push(
        `${kicker.sidName} kickoff ${Math.round(dist65)} yards to the ${receiving.team.abbr}${landYard}, ${returner.sidName} return ${ret} yards to the ${receiving.team.abbr}${endOwn}.`
      );
      offId = receivingId;
      ytg = 100 - endOwn;
    }
    down = 1;
    dist = 10;
    clock -= 12;
    if (!isSecondHalf) emitDriveStart();
  };

  function extraPoint(scoringId) {
    const s = sides[scoringId];
    const trailing = score[scoringId] - score[defOf(scoringId)];
    const goForTwo = quarter >= 4 && (trailing === -2 || trailing === -5 || trailing === 1);
    if (goForTwo) {
      const ok = rng() < 0.42;
      const carrier = drawBoard(rng, s.rush);
      lines.push(
        ok
          ? `${s.qb.sidName} pass complete to ${carrier.sidName} for 3 yards, two-point conversion GOOD.`
          : `${s.qb.sidName} pass incomplete, two-point conversion FAILED.`
      );
      if (ok) score[scoringId] += 2;
    } else {
      const ok = rng() < clamp(0.9 + (s.units.k - 60) / 400, 0.75, 0.985);
      lines.push(`${s.k.sidName} kick attempt ${ok ? 'good' : 'failed'}.`);
      if (ok) score[scoringId] += 1;
    }
  }

  /** Runs a single scrimmage play; mutates state and appends a line. */
  function runPlay() {
    const off = sides[offId];
    const defId = defOf(offId);
    const def = sides[defId];
    const offAbbr = off.team.abbr;
    const defAbbr = def.team.abbr;
    const header = `${down}-${dist === 0 ? 'G' : dist} ${spotText(ytg, offAbbr, defAbbr)}`;
    drivePlays++;

    const edge =
      (off.units.qb + off.units.wr + off.units.ol + off.units.rb) / 4 -
      (def.units.dl + def.units.lb + def.units.db) / 3 +
      off.homeField +
      off.form -
      def.form;

    // Pre-snap penalty
    if (rng() < 0.045) {
      const isOffense = rng() < 0.6;
      const type = isOffense
        ? ['False Start', 'Holding', 'Illegal Formation'][Math.floor(rng() * 3)]
        : ['Offside', 'Encroachment', 'Pass Interference'][Math.floor(rng() * 3)];
      const yds = type === 'Pass Interference' ? 15 : type === 'Holding' ? 10 : 5;
      if (isOffense) {
        ytg = clamp(ytg + yds, 1, 99);
        dist += yds;
        lines.push(`${header} PENALTY ${offAbbr} ${type} ${yds} yards to the ${spotText(ytg, offAbbr, defAbbr)}. NO PLAY.`);
      } else {
        const gained = Math.min(yds, ytg - 1);
        ytg -= gained;
        if (gained >= dist || type === 'Pass Interference') {
          down = 1;
          dist = Math.min(10, ytg);
          lines.push(`${header} PENALTY ${defAbbr} ${type} ${yds} yards to the ${spotText(ytg, offAbbr, defAbbr)}, 1ST DOWN ${offAbbr}. NO PLAY.`);
        } else {
          dist -= gained;
          lines.push(`${header} PENALTY ${defAbbr} ${type} ${yds} yards to the ${spotText(ytg, offAbbr, defAbbr)}. NO PLAY.`);
        }
      }
      clock -= 10;
      return null;
    }

    // Play call
    const trailing = score[offId] - score[defId];
    const late = quarter >= 4 && clock < 300;
    let passRate = 0.52;
    if (down === 3) passRate = dist >= 7 ? 0.86 : dist <= 2 ? 0.34 : 0.66;
    if (down === 2) passRate = dist >= 8 ? 0.66 : dist <= 3 ? 0.42 : 0.55;
    if (late && trailing < -3) passRate = Math.min(0.9, passRate + 0.25);
    if (late && trailing > 7) passRate = Math.max(0.18, passRate - 0.3);
    if (ytg <= 3) passRate = 0.34;
    const isPass = rng() < passRate;

    const hurry = (quarter === 2 || quarter === 4) && clock < 120 && trailing <= 0;
    let gained = 0;
    let scored = false;
    let turnover = null;
    let text;

    if (isPass) {
      const sackRate = clamp(0.065 - edge / 900 + (dist >= 8 ? 0.02 : 0), 0.015, 0.16);
      if (rng() < sackRate) {
        const loss = clamp(Math.round(5 + normal(rng, 0, 2.6)), 1, 14);
        const sacker = drawBoard(rng, def.def);
        ytg += loss;
        gained = -loss;
        text = `${off.qb.sidName} sacked by ${sacker.sidName} for loss of ${loss} yards to the ${spotText(ytg, offAbbr, defAbbr)}`;
        if (rng() < 0.09) {
          const rec = rng() < 0.5 ? offId : defId;
          text += `, ${off.qb.sidName} fumble forced by ${sacker.sidName}, recovered by ${sides[rec].team.abbr} ${drawBoard(rng, sides[rec].def).sidName} at the ${spotText(ytg, offAbbr, defAbbr)}`;
          if (rec !== offId) turnover = 'fumble';
        }
        clock -= hurry ? 20 : 32;
      } else {
        const target = drawBoard(rng, off.recv);
        const depthRoll = rng();
        const airYards = depthRoll < 0.58 ? Math.round(2 + rng() * 8)
          : depthRoll < 0.85 ? Math.round(10 + rng() * 9)
            : Math.round(20 + rng() * 22);
        const compProb = clamp(
          0.615 + edge / 275 - (airYards - 8) * 0.012,
          0.14,
          0.9
        );
        if (rng() < compProb) {
          const yacBase = airYards < 10 ? 3.6 : airYards < 20 ? 1.9 : 1.0;
          let yac = Math.max(0, Math.round(normal(rng, yacBase, yacBase * 1.3)));
          if (rng() < 0.032) yac += Math.round(5 + rng() * 26); // broken tackle
          gained = Math.min(airYards + yac, ytg);
          ytg -= gained;
          if (ytg <= 0) {
            scored = true;
            ytg = 0;
          }
          text = `${off.qb.sidName} pass complete to ${target.sidName} for ${gained} yards to the ${spotText(ytg, offAbbr, defAbbr)}`;
          if (!scored) {
            const tackler = drawBoard(rng, def.def);
            text += ` (${tackler.sidName})`;
          }
          // Fumble after catch
          if (!scored && rng() < 0.008) {
            const forcer = drawBoard(rng, def.def);
            text += `, ${target.sidName} fumble forced by ${forcer.sidName}, recovered by ${defAbbr} ${drawBoard(rng, def.def).sidName} at the ${spotText(ytg, offAbbr, defAbbr)}`;
            turnover = 'fumble';
          }
          clock -= hurry ? 21 : 32;
        } else {
          const intProb = clamp(0.028 + (airYards > 18 ? 0.03 : 0) - edge / 2200, 0.008, 0.11);
          if (rng() < intProb) {
            const defender = drawBoard(rng, def.def);
            const spot = clamp(ytg - airYards + Math.round(normal(rng, 0, 4)), 0, 99);
            const ret = Math.max(0, Math.round(normal(rng, 8, 9)));
            const newYtgForDef = clamp(100 - spot - ret, 1, 99);
            text = `${off.qb.sidName} pass intercepted by ${defender.sidName} at the ${spotText(spot, offAbbr, defAbbr)}, return ${ret} yards to the ${spotText(100 - newYtgForDef, offAbbr, defAbbr)}`;
            turnover = 'interception';
            ytg = spot;
            clock -= 24;
          } else {
            text = `${off.qb.sidName} pass incomplete to ${target.sidName}`;
            if (rng() < 0.18) {
              const defender = drawBoard(rng, def.def);
              text += ` (${defender.sidName})`;
            }
            gained = 0;
            clock -= 7;
          }
        }
      }
    } else {
      const carrier = drawBoard(rng, off.rush);
      let yards = Math.round(normal(rng, 3.25 + edge / 46, 4.1));
      if (rng() < 0.038) yards += Math.round(7 + rng() * 40); // breakaway
      yards = clamp(yards, -9, ytg);
      gained = yards;
      ytg -= gained;
      if (ytg <= 0) {
        scored = true;
        ytg = 0;
      }
      const dest = spotText(ytg, offAbbr, defAbbr);
      if (yards > 0) text = `${carrier.sidName} rush for ${yards} yards to the ${dest}`;
      else if (yards === 0) text = `${carrier.sidName} rush for no gain to the ${dest}`;
      else text = `${carrier.sidName} rush for loss of ${-yards} yards to the ${dest}`;
      if (!scored) {
        const tackler = drawBoard(rng, def.def);
        text += ` (${tackler.sidName})`;
        if (rng() < 0.011) {
          const forcer = drawBoard(rng, def.def);
          const rec = rng() < 0.48 ? offId : defId;
          text += `, ${carrier.sidName} fumble forced by ${forcer.sidName}, recovered by ${sides[rec].team.abbr} ${drawBoard(rng, sides[rec].def).sidName} at the ${spotText(ytg, offAbbr, defAbbr)}`;
          if (rec !== offId) turnover = 'fumble';
        }
      }
      clock -= hurry ? 22 : 34;
    }

    // Resolve down & distance / scoring
    if (scored) {
      score[offId] += 6;
      lines.push(`${header} ${text}, TOUCHDOWN, clock ${fmtClock(Math.max(clock, 0))}.`);
      emitDriveEnd('TOUCHDOWN');
      extraPoint(offId);
      return 'touchdown';
    }

    if (turnover) {
      lines.push(`${header} ${text}.`);
      emitDriveEnd(turnover === 'interception' ? 'INTERCEPTION' : 'FUMBLE');
      offId = defId;
      ytg = 100 - ytg;
      ytg = clamp(ytg, 1, 99);
      down = 1;
      dist = Math.min(10, ytg);
      emitDriveStart();
      return 'turnover';
    }

    // Safety
    if (ytg >= 100) {
      lines.push(`${header} ${text}, SAFETY.`);
      score[defId] += 2;
      emitDriveEnd('SAFETY');
      offId = defId;
      ytg = 65;
      down = 1;
      dist = 10;
      emitDriveStart();
      return 'safety';
    }

    if (gained >= dist) {
      down = 1;
      dist = Math.min(10, ytg);
      lines.push(`${header} ${text}, 1ST DOWN ${offAbbr}.`);
    } else {
      down += 1;
      dist -= gained;
      lines.push(`${header} ${text}.`);
    }
    return 'play';
  }

  function fourthDown() {
    const off = sides[offId];
    const defId = defOf(offId);
    const def = sides[defId];
    const offAbbr = off.team.abbr;
    const defAbbr = def.team.abbr;
    const header = `4-${dist === 0 ? 'G' : dist} ${spotText(ytg, offAbbr, defAbbr)}`;
    const fgDistance = ytg + 17;
    const range = maxFgRange(off.units.k);
    const trailing = score[offId] - score[defId];
    const desperate = quarter === 4 && clock < 240 && trailing < 0;

    const goForIt =
      (dist <= 2 && ytg <= 48) ||
      (ytg <= 6 && dist <= 4) ||
      (desperate && (ytg <= 60 || dist <= 6)) ||
      (quarter === 4 && trailing < -8 && ytg <= 55);

    if (goForIt && !(fgDistance <= range && ytg <= 12 && trailing <= 0 && quarter === 4 && clock < 120)) {
      const result = runPlay();
      // runPlay() handles scores and turnovers itself and switches possession.
      // A plain 'play' that leaves us past fourth down means the conversion
      // failed, which is a turnover on downs — without this the offense would
      // keep snapping the ball on a fifth, sixth, seventh down.
      if (result === 'play' && down > 4) {
        emitDriveEnd('DOWNS');
        offId = defId;
        ytg = clamp(100 - ytg, 1, 99);
        down = 1;
        dist = Math.min(10, ytg);
        emitDriveStart();
        return 'downs';
      }
      return result ?? 'play';
    }
    if (fgDistance <= range) {
      drivePlays++;
      const ok = rng() < fieldGoalProb(fgDistance, off.units.k);
      lines.push(`${header} ${off.k.sidName} field goal attempt from ${fgDistance} ${ok ? 'GOOD' : 'MISSED'}.`);
      clock -= 8;
      if (ok) {
        score[offId] += 3;
        emitDriveEnd('FIELD GOAL');
        return 'fieldgoal';
      }
      emitDriveEnd('MISSED FG');
      offId = defId;
      ytg = clamp(100 - Math.max(ytg, 20), 1, 99);
      down = 1;
      dist = 10;
      emitDriveStart();
      return 'missedfg';
    }
    // Punt
    drivePlays++;
    const puntDist = clamp(Math.round(normal(rng, 37 + (off.units.p - 60) / 6, 6.5)), 15, 70);
    const landing = ytg - puntDist; // yards to goal after the punt travels
    clock -= 14;
    if (landing <= 0) {
      lines.push(`${header} ${off.p.sidName} punt ${puntDist} yards to the ${defAbbr}0, touchback.`);
      emitDriveEnd('PUNT');
      offId = defId;
      ytg = 80;
    } else {
      const returner = drawBoard(rng, def.recv);
      const doRet = rng() < 0.55 && landing > 8;
      const ret = doRet ? Math.max(0, Math.round(normal(rng, 7, 7))) : 0;
      const spot = spotText(landing, offAbbr, defAbbr);
      if (doRet) {
        const after = clamp(landing + ret, 1, 99);
        lines.push(
          `${header} ${off.p.sidName} punt ${puntDist} yards to the ${spot}, ${returner.sidName} return ${ret} yards to the ${spotText(after, offAbbr, defAbbr)}.`
        );
        emitDriveEnd('PUNT');
        offId = defId;
        ytg = clamp(100 - after, 1, 99);
      } else {
        lines.push(`${header} ${off.p.sidName} punt ${puntDist} yards to the ${spot}, downed.`);
        emitDriveEnd('PUNT');
        offId = defId;
        ytg = clamp(100 - landing, 1, 99);
      }
    }
    down = 1;
    dist = Math.min(10, ytg);
    emitDriveStart();
    return 'punt';
  }

  // ---- Kick it off ----
  offId = defOf(receivedFirst);
  kickoff(offId);

  let guard = 0;
  while (quarter <= 4 && guard++ < 4000) {
    if (clock <= 0) {
      if (quarter === 2) {
        // Halftime terminates whatever drive was live; quarter breaks do not.
        emitDriveEnd('END OF HALF');
        lines.push(`End of 1st half, ${away.abbr} ${score[away.id]}, ${home.abbr} ${score[home.id]}.`);
        quarter = 3;
        clock = QUARTER_SECONDS;
        lines.push(`=== ${ORDINAL[2]} Quarter ===`);
        driveOpen = false;
        // Team that kicked off to start the game receives in the second half.
        kickoff(receivedFirst, true);
        emitDriveStart();
        continue;
      }
      if (quarter === 4) break;
      lines.push(`End of ${ORDINAL[quarter - 1]} quarter, ${away.abbr} ${score[away.id]}, ${home.abbr} ${score[home.id]}.`);
      quarter += 1;
      clock = QUARTER_SECONDS;
      lines.push(`=== ${ORDINAL[quarter - 1]} Quarter ===`);
      continue;
    }

    if (!driveOpen) emitDriveStart();

    const result = down === 4 ? fourthDown() : runPlay();

    if (result === 'touchdown' || result === 'fieldgoal') {
      kickoff(offId);
    }
  }

  emitDriveEnd('END OF REGULATION');
  lines.push(`End of 4th quarter, ${away.abbr} ${score[away.id]}, ${home.abbr} ${score[home.id]}.`);

  // ---- Overtime (D3: ball at the opponent 25, alternating possessions) ----
  let otPeriod = 0;
  while (score[home.id] === score[away.id] && otPeriod < 5) {
    otPeriod++;
    quarter = 4 + otPeriod;
    lines.push(`=== Overtime ${otPeriod} ===`);
    const order = otPeriod % 2 === 1 ? [away.id, home.id] : [home.id, away.id];
    for (const id of order) {
      offId = id;
      ytg = 25;
      down = 1;
      dist = 10;
      clock = 900;
      driveOpen = false;
      emitDriveStart();
      let g2 = 0;
      let done = false;
      while (!done && g2++ < 40) {
        const r = down === 4 ? fourthDown() : runPlay();
        if (r === 'touchdown' || r === 'fieldgoal' || r === 'turnover' || r === 'missedfg' || r === 'punt' || r === 'safety') {
          done = true;
        }
      }
    }
  }

  lines.push(`FINAL: ${away.abbr} ${score[away.id]}, ${home.abbr} ${score[home.id]}.`);
  return { lines };
}
