/**
 * Stat aggregation.
 *
 * Everything here is derived from parsed play-by-play rows — no box score is
 * ever read from a source. That is what makes the advanced metrics possible:
 * once you own the play table, EPA, success rate, down-and-distance splits and
 * red-zone efficiency all fall out of the same pass.
 */

import { computeEpa, isSuccess, isScrimmagePlay, isExplosive } from './epa.js';

function blankTeamStats(teamId) {
  return {
    teamId,
    points: 0,
    plays: 0,
    yards: 0,
    passAtt: 0,
    passComp: 0,
    passYards: 0,
    passTd: 0,
    interceptions: 0,
    sacksAllowed: 0,
    rushAtt: 0,
    rushYards: 0,
    rushTd: 0,
    firstDowns: 0,
    thirdDownAtt: 0,
    thirdDownConv: 0,
    fourthDownAtt: 0,
    fourthDownConv: 0,
    redZoneTrips: 0,
    redZoneTd: 0,
    redZoneScores: 0,
    turnovers: 0,
    takeaways: 0,
    penalties: 0,
    penaltyYards: 0,
    epa: 0,
    epaPass: 0,
    epaRush: 0,
    successes: 0,
    successPlays: 0,
    passSuccesses: 0,
    passPlays: 0,
    rushSuccesses: 0,
    rushPlays: 0,
    explosives: 0,
    dropbacks: 0,
    drives: 0,
    driveStartYtgSum: 0,
    possessionSeconds: 0,
    sacksMade: 0,
    // Defensive mirror: filled from the opponent's offensive rows.
    epaAllowed: 0,
    yardsAllowed: 0,
    playsAllowed: 0,
    successesAllowed: 0,
    successPlaysAllowed: 0,
    explosivesAllowed: 0,
  };
}

function blankPlayerStats(key) {
  return {
    key,
    passAtt: 0, passComp: 0, passYards: 0, passTd: 0, passInt: 0, passEpa: 0, sacked: 0,
    rushAtt: 0, rushYards: 0, rushTd: 0, rushEpa: 0, rushSuccess: 0,
    targets: 0, rec: 0, recYards: 0, recTd: 0, recEpa: 0, recSuccess: 0,
    tackles: 0, sacks: 0, ints: 0, forcedFumbles: 0, pbu: 0,
    fga: 0, fgm: 0, fgLong: 0, xpa: 0, xpm: 0,
    punts: 0, puntYards: 0,
    games: 0,
  };
}

/**
 * Aggregate one parsed game.
 * @returns {{team: Object<string, object>, players: Object<string, object>, drives: Array}}
 */
export function aggregateGame(parsed, ctx) {
  const { homeId, awayId } = ctx;
  computeEpa(parsed.plays);

  const team = { [homeId]: blankTeamStats(homeId), [awayId]: blankTeamStats(awayId) };
  const players = {}; // "teamId|Last, First" -> stats

  const P = (teamId, sidName) => {
    if (!sidName) return null;
    const key = `${teamId}|${sidName}`;
    if (!players[key]) players[key] = blankPlayerStats(key);
    return players[key];
  };

  for (const d of parsed.drives) {
    const t = team[d.offenseId];
    if (!t) continue;
    t.drives += 1;
    t.driveStartYtgSum += d.startYtg ?? 75;
    t.possessionSeconds += d.elapsed ?? 0;
  }

  for (const p of parsed.plays) {
    const off = team[p.offenseId];
    const def = team[p.defenseId];
    if (!off || !def) continue;

    if (p.isPenalty) {
      const on = team[p.penaltyOn];
      if (on) {
        on.penalties += 1;
        on.penaltyYards += p.penaltyYards ?? 0;
      }
      continue;
    }

    const scrimmage = isScrimmagePlay(p);

    if (scrimmage) {
      off.plays += 1;
      off.yards += p.yards;
      off.epa += p.epa ?? 0;
      def.epaAllowed += p.epa ?? 0;
      def.yardsAllowed += p.yards;
      def.playsAllowed += 1;

      const succ = isSuccess(p);
      if (succ != null) {
        off.successPlays += 1;
        def.successPlaysAllowed += 1;
        if (succ) {
          off.successes += 1;
          def.successesAllowed += 1;
        }
      }
      if (isExplosive(p)) {
        off.explosives += 1;
        def.explosivesAllowed += 1;
      }
      if (p.isFirstDown) off.firstDowns += 1;

      if (p.down === 3) {
        off.thirdDownAtt += 1;
        if (p.isFirstDown || p.isTouchdown) off.thirdDownConv += 1;
      }
      if (p.down === 4) {
        off.fourthDownAtt += 1;
        if (p.isFirstDown || p.isTouchdown) off.fourthDownConv += 1;
      }
    }

    // Red zone: charge a trip the first time a drive reaches the 20.
    if (p.yardsToGoal <= 20 && p.driveIndex >= 0) {
      const d = parsed.drives[p.driveIndex];
      if (d && !d._rzCounted) {
        d._rzCounted = true;
        off.redZoneTrips += 1;
        if (/TOUCHDOWN/.test(d.result ?? '')) {
          off.redZoneTd += 1;
          off.redZoneScores += 1;
        } else if (/FIELD GOAL/.test(d.result ?? '')) {
          off.redZoneScores += 1;
        }
      }
    }

    switch (p.playType) {
      case 'pass': {
        off.passAtt += 1;
        off.dropbacks += 1;
        off.passPlays += 1;
        off.epaPass += p.epa ?? 0;
        if (isSuccess(p)) off.passSuccesses += 1;
        const passer = P(p.offenseId, p.passer);
        const rec = P(p.offenseId, p.receiver);
        if (passer) {
          passer.passAtt += 1;
          passer.passEpa += p.epa ?? 0;
        }
        if (rec) {
          rec.targets += 1;
          rec.recEpa += p.epa ?? 0;
        }
        if (p.complete) {
          off.passComp += 1;
          off.passYards += p.yards;
          if (passer) {
            passer.passComp += 1;
            passer.passYards += p.yards;
          }
          if (rec) {
            rec.rec += 1;
            rec.recYards += p.yards;
            if (isSuccess(p)) rec.recSuccess += 1;
          }
          if (p.isTouchdown) {
            off.passTd += 1;
            if (passer) passer.passTd += 1;
            if (rec) rec.recTd += 1;
          }
        }
        if (p.interceptedBy) {
          off.interceptions += 1;
          off.turnovers += 1;
          def.takeaways += 1;
          if (passer) passer.passInt += 1;
          const db = P(p.defenseId, p.interceptedBy);
          if (db) db.ints += 1;
        }
        break;
      }
      case 'sack': {
        off.sacksAllowed += 1;
        off.dropbacks += 1;
        off.passPlays += 1;
        off.epaPass += p.epa ?? 0;
        def.sacksMade += 1;
        const passer = P(p.offenseId, p.passer);
        if (passer) {
          passer.sacked += 1;
          passer.passEpa += p.epa ?? 0;
        }
        const sacker = P(p.defenseId, p.sackedBy);
        if (sacker) {
          sacker.sacks += 1;
          sacker.tackles += 1;
        }
        break;
      }
      case 'rush': {
        off.rushAtt += 1;
        off.rushYards += p.yards;
        off.rushPlays += 1;
        off.epaRush += p.epa ?? 0;
        if (isSuccess(p)) off.rushSuccesses += 1;
        const rusher = P(p.offenseId, p.rusher);
        if (rusher) {
          rusher.rushAtt += 1;
          rusher.rushYards += p.yards;
          rusher.rushEpa += p.epa ?? 0;
          if (isSuccess(p)) rusher.rushSuccess += 1;
          if (p.isTouchdown) {
            rusher.rushTd += 1;
            off.rushTd += 1;
          }
        } else if (p.isTouchdown) {
          off.rushTd += 1;
        }
        break;
      }
      case 'field_goal': {
        const k = P(p.offenseId, p.kicker);
        if (k) {
          k.fga += 1;
          if (p.fgGood) {
            k.fgm += 1;
            k.fgLong = Math.max(k.fgLong, p.fgDistance);
          }
        }
        break;
      }
      case 'punt': {
        const pu = P(p.offenseId, p.punter);
        if (pu) {
          pu.punts += 1;
          pu.puntYards += p.puntYards ?? 0;
        }
        break;
      }
      default:
        break;
    }

    if (p.fumbleLost) {
      off.turnovers += 1;
      def.takeaways += 1;
      const forcer = P(p.defenseId, p.fumbleForcedBy);
      if (forcer) forcer.forcedFumbles += 1;
    }

    // Tacklers credited to the defense.
    for (const t of p.tacklers) {
      const d = P(p.defenseId, t);
      if (d) d.tackles += 1;
    }

    if (p.patKicker && p.patTeamId) {
      const k = P(p.patTeamId, p.patKicker);
      if (k) {
        k.xpa += 1;
        if (p.patGood) k.xpm += 1;
      }
    }
  }

  team[homeId].points = parsed.finalScore.home;
  team[awayId].points = parsed.finalScore.away;

  return { team, players, drives: parsed.drives };
}

/** Merge a game's stat object into a season accumulator. */
export function accumulate(target, source) {
  for (const k of Object.keys(source)) {
    if (typeof source[k] === 'number') {
      target[k] = (target[k] ?? 0) + source[k];
    }
  }
  return target;
}

export { blankTeamStats, blankPlayerStats };

/* ------------------------------------------------------------------ *
 * Derived rate metrics
 * ------------------------------------------------------------------ */

export function teamRates(s) {
  const safe = (n, d) => (d > 0 ? n / d : 0);
  return {
    epaPerPlay: safe(s.epa, s.plays),
    epaPerPass: safe(s.epaPass, s.passPlays),
    epaPerRush: safe(s.epaRush, s.rushPlays),
    epaAllowedPerPlay: safe(s.epaAllowed, s.playsAllowed),
    successRate: safe(s.successes, s.successPlays),
    passSuccessRate: safe(s.passSuccesses, s.passPlays),
    rushSuccessRate: safe(s.rushSuccesses, s.rushPlays),
    successRateAllowed: safe(s.successesAllowed, s.successPlaysAllowed),
    explosiveRate: safe(s.explosives, s.plays),
    explosiveRateAllowed: safe(s.explosivesAllowed, s.playsAllowed),
    thirdDownRate: safe(s.thirdDownConv, s.thirdDownAtt),
    fourthDownRate: safe(s.fourthDownConv, s.fourthDownAtt),
    redZoneTdRate: safe(s.redZoneTd, s.redZoneTrips),
    redZoneScoreRate: safe(s.redZoneScores, s.redZoneTrips),
    yardsPerPlay: safe(s.yards, s.plays),
    yardsPerPlayAllowed: safe(s.yardsAllowed, s.playsAllowed),
    completionPct: safe(s.passComp, s.passAtt),
    yardsPerAttempt: safe(s.passYards, s.passAtt),
    yardsPerCarry: safe(s.rushYards, s.rushAtt),
    sackRateAllowed: safe(s.sacksAllowed, s.dropbacks),
    avgStartYtg: safe(s.driveStartYtgSum, s.drives),
    pointsPerDrive: safe(s.points, s.drives),
    turnoverMargin: s.takeaways - s.turnovers,
  };
}

export function playerRates(s) {
  const safe = (n, d) => (d > 0 ? n / d : 0);
  return {
    completionPct: safe(s.passComp, s.passAtt),
    yardsPerAttempt: safe(s.passYards, s.passAtt),
    epaPerDropback: safe(s.passEpa, s.passAtt + s.sacked),
    yardsPerCarry: safe(s.rushYards, s.rushAtt),
    epaPerRush: safe(s.rushEpa, s.rushAtt),
    rushSuccessRate: safe(s.rushSuccess, s.rushAtt),
    catchRate: safe(s.rec, s.targets),
    yardsPerTarget: safe(s.recYards, s.targets),
    yardsPerReception: safe(s.recYards, s.rec),
    epaPerTarget: safe(s.recEpa, s.targets),
    recSuccessRate: safe(s.recSuccess, s.targets),
    fgPct: safe(s.fgm, s.fga),
    puntAvg: safe(s.puntYards, s.punts),
  };
}

/**
 * Estimated Yards Per Route Run.
 *
 * D3 feeds report no snap or participation data, so routes cannot be counted.
 * We estimate them from team dropbacks in games the player appeared in, scaled
 * by a participation factor inferred from the player's target share — heavily
 * targeted receivers are on the field for more dropbacks. This is explicitly an
 * estimate and is labelled as such everywhere it is displayed.
 */
export function estimateRoutes(playerTargets, teamDropbacks) {
  if (!teamDropbacks) return 0;
  const share = playerTargets / teamDropbacks;
  const participation = Math.max(0.28, Math.min(0.95, 0.34 + share * 1.7));
  return teamDropbacks * participation;
}
