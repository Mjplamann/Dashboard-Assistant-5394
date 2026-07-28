/**
 * Play-by-play parser.
 *
 * Turns raw SID-format play-by-play text into a structured play table. This is
 * the module that would sit directly downstream of a real scraper: give it the
 * same lines an NCAA stat feed publishes and it produces the normalized rows the
 * warehouse and every advanced metric are built on.
 *
 * Handles: rushes, pass complete/incomplete/intercepted, sacks, fumbles, punts,
 * field goals, kickoffs, PATs/two-point tries, penalties, safeties, quarter and
 * drive boundaries, and score reconstruction.
 *
 * Per-play game clock is not present on every line in real feeds either — only
 * drive starts and scoring plays carry it. We reconstruct the rest by
 * distributing each drive's elapsed time across its plays (see assignClocks).
 */

const RE_QUARTER = /^=== (1st|2nd|3rd|4th) Quarter ===$/;
const RE_OT = /^=== Overtime (\d+) ===$/;
const RE_DRIVE_START = /^(\S+) drive start at (\d{2}):(\d{2}) \((\w+)\) at (\S+?)\.$/;
const RE_DRIVE_END = /^(\S+) drive end: (\d+) plays, (-?\d+) yards, (\d{2}):(\d{2})\. (.+)\.$/;
// Down is allowed two digits so a malformed feed line is surfaced rather than
// silently skipped — a dropped play would quietly lose its points.
const RE_PLAY = /^(\d{1,2})-(\d+|G) (\S+?) (.+)$/;

/** Mean seconds a snap takes off the clock, used only where the feed omits it. */
const AVG_PLAY_SECONDS = 28;

/** Build a resolver for "ABBR + yardline" spot strings, longest abbr first. */
function makeSpotResolver(homeAbbr, awayAbbr) {
  const abbrs = [homeAbbr, awayAbbr].sort((a, b) => b.length - a.length);
  return function resolve(spot, offAbbr) {
    for (const a of abbrs) {
      if (spot.startsWith(a)) {
        const num = parseInt(spot.slice(a.length), 10);
        if (Number.isNaN(num)) return null;
        if (a === offAbbr) {
          // Own side of the field (or midfield, which SIDs write with either abbr).
          return num === 50 ? 50 : 100 - num;
        }
        return num === 50 ? 50 : num;
      }
    }
    return null;
  };
}

function parseClock(mm, ss) {
  return parseInt(mm, 10) * 60 + parseInt(ss, 10);
}

/**
 * @param {string[]} lines raw play-by-play
 * @param {{homeAbbr:string, awayAbbr:string, homeId:string, awayId:string}} ctx
 * @returns {{plays:Array, drives:Array, finalScore:{home:number,away:number}, periods:number}}
 */
export function parsePlayByPlay(lines, ctx) {
  const { homeAbbr, awayAbbr, homeId, awayId } = ctx;
  const resolve = makeSpotResolver(homeAbbr, awayAbbr);
  const idOf = (abbr) => (abbr === homeAbbr ? homeId : awayId);

  const plays = [];
  const drives = [];

  let quarter = 1;
  let periods = 4;
  let drive = null;
  let homeScore = 0;
  let awayScore = 0;
  let pendingScoreFor = null; // team that just scored a TD, awaiting PAT line

  const addScore = (teamId, pts) => {
    if (teamId === homeId) homeScore += pts;
    else awayScore += pts;
  };

  /**
   * `explicit` marks a drive that ended on a parsed "drive end" line, which is
   * the only case where we actually know when it finished. A drive cut off by
   * the end of the feed (a live game) or by a missing line must have its end
   * estimated instead, or its plays get smeared across the whole quarter.
   */
  const closeDrive = (result, endClock, explicit = false) => {
    if (!drive) return;
    drive.result = result;
    drive.endClock = explicit
      ? endClock
      : Math.max(0, drive.startClock - AVG_PLAY_SECONDS * drive.playIndexes.length);
    drive.clockEstimated = !explicit;
    if (drive.yards == null) {
      // No summary line to read the total from, so measure it off the last snap.
      const lastIdx = drive.playIndexes[drive.playIndexes.length - 1];
      const lastPlay = lastIdx == null ? null : plays[lastIdx];
      drive.yards = lastPlay
        ? drive.startYtg - (lastPlay.yardsToGoal - (lastPlay.yards ?? 0))
        : 0;
    }
    drive.playCount = drive.playIndexes.length;
    drives.push(drive);
    drive = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    let m;

    if ((m = line.match(RE_QUARTER))) {
      quarter = ['1st', '2nd', '3rd', '4th'].indexOf(m[1]) + 1;
      continue;
    }
    if ((m = line.match(RE_OT))) {
      quarter = 4 + parseInt(m[1], 10);
      periods = Math.max(periods, quarter);
      continue;
    }
    if ((m = line.match(RE_DRIVE_START))) {
      const offAbbr = m[1];
      const startClock = parseClock(m[2], m[3]);
      const startYtg = resolve(m[5], offAbbr);
      closeDrive('UNKNOWN', startClock);
      drive = {
        index: drives.length,
        offenseId: idOf(offAbbr),
        defenseId: idOf(offAbbr === homeAbbr ? awayAbbr : homeAbbr),
        offAbbr,
        quarter,
        startClock,
        startYtg,
        playIndexes: [],
        result: null,
        startHomeScore: homeScore,
        startAwayScore: awayScore,
      };
      continue;
    }
    if ((m = line.match(RE_DRIVE_END))) {
      const elapsed = parseClock(m[4], m[5]);
      if (drive) {
        drive.elapsed = elapsed;
        drive.yards = parseInt(m[3], 10);
        // A drive that rolls over a quarter ends at 15:00 minus the overhang,
        // not at 0:00. Clamping instead of wrapping here is what pinned
        // quarter-spanning drives to an end clock of zero.
        let end = drive.startClock - elapsed;
        while (end < 0) end += 900;
        closeDrive(m[6], end, true);
      }
      continue;
    }

    // Non-scrimmage lines that still change the score
    if ((m = line.match(/^(.+?) kick attempt (good|failed)\.$/))) {
      const good = m[2] === 'good';
      if (good && pendingScoreFor) addScore(pendingScoreFor, 1);
      if (plays.length) {
        const last = plays[plays.length - 1];
        last.patKicker = m[1];
        last.patTeamId = pendingScoreFor;
        last.patGood = good;
      }
      pendingScoreFor = null;
      continue;
    }
    if (/two-point conversion GOOD/.test(line)) {
      if (pendingScoreFor) addScore(pendingScoreFor, 2);
      pendingScoreFor = null;
      continue;
    }
    if (/two-point conversion FAILED/.test(line)) {
      pendingScoreFor = null;
      continue;
    }
    if (/kickoff /.test(line)) {
      // Kick-return touchdowns are the only kickoffs that move the score.
      if (/TOUCHDOWN/.test(line)) {
        const abbrMatch = line.match(/return \d+ yards to the (\S+?)0, TOUCHDOWN/);
        if (abbrMatch) {
          // The return ends in the KICKING team's end zone, so the scorer is the other side.
          const endzoneAbbr = abbrMatch[1];
          const scorer = idOf(endzoneAbbr === homeAbbr ? awayAbbr : homeAbbr);
          addScore(scorer, 6);
          pendingScoreFor = scorer;
        }
      }
      continue;
    }
    if (/^(End of|FINAL:)/.test(line)) continue;

    // Scrimmage play
    if ((m = line.match(RE_PLAY))) {
      const down = parseInt(m[1], 10);
      const distance = m[2] === 'G' ? 0 : parseInt(m[2], 10);
      const spot = m[3];
      const text = m[4];
      const offAbbr = drive ? drive.offAbbr : homeAbbr;
      const offenseId = idOf(offAbbr);
      const defenseId = offenseId === homeId ? awayId : homeId;
      const yardsToGoal = resolve(spot, offAbbr);
      if (yardsToGoal == null) continue;

      const play = {
        index: plays.length,
        driveIndex: drive ? drive.index : -1,
        quarter,
        offenseId,
        defenseId,
        down,
        distance: distance === 0 ? Math.min(yardsToGoal, 10) : distance,
        goalToGo: distance === 0,
        yardsToGoal,
        text,
        raw: line,
        playType: 'unknown',
        yards: 0,
        isFirstDown: /1ST DOWN/.test(text),
        isTouchdown: /TOUCHDOWN/.test(text),
        isTurnover: false,
        isPenalty: false,
        isNoPlay: /NO PLAY/.test(text),
        isSafety: /SAFETY/.test(text),
        passer: null,
        receiver: null,
        rusher: null,
        tacklers: [],
        sackedBy: null,
        interceptedBy: null,
        fumble: false,
        fumbleLost: false,
        complete: null,
        homeScoreBefore: homeScore,
        awayScoreBefore: awayScore,
      };

      // --- classify -------------------------------------------------
      let mm;
      if (/^PENALTY /.test(text)) {
        play.playType = 'penalty';
        play.isPenalty = true;
        const pm = text.match(/^PENALTY (\S+) ([A-Za-z ]+?) (\d+) yards/);
        if (pm) {
          play.penaltyOn = idOf(pm[1]);
          play.penaltyType = pm[2].trim();
          play.penaltyYards = parseInt(pm[3], 10);
        }
      } else if ((mm = text.match(/^(.+?) field goal attempt from (\d+) (GOOD|MISSED)/))) {
        play.playType = 'field_goal';
        play.kicker = mm[1];
        play.fgDistance = parseInt(mm[2], 10);
        play.fgGood = mm[3] === 'GOOD';
        if (play.fgGood) addScore(offenseId, 3);
      } else if ((mm = text.match(/^(.+?) punt (\d+) yards/))) {
        play.playType = 'punt';
        play.punter = mm[1];
        play.puntYards = parseInt(mm[2], 10);
        const rm = text.match(/, (.+?) return (\d+) yards/);
        if (rm) {
          play.returner = rm[1];
          play.returnYards = parseInt(rm[2], 10);
        }
        play.touchback = /touchback/.test(text);
        play.downed = /downed/.test(text);
      } else if ((mm = text.match(/^(.+?) sacked by (.+?) for loss of (\d+) yards/))) {
        play.playType = 'sack';
        play.passer = mm[1];
        play.sackedBy = mm[2];
        play.yards = -parseInt(mm[3], 10);
        play.dropback = true;
      } else if ((mm = text.match(/^(.+?) pass intercepted by (.+?) at the/))) {
        play.playType = 'pass';
        play.passer = mm[1];
        play.interceptedBy = mm[2];
        play.complete = false;
        play.isTurnover = true;
        play.dropback = true;
        const rm = text.match(/, return (\d+) yards/);
        if (rm) play.returnYards = parseInt(rm[1], 10);
      } else if ((mm = text.match(/^(.+?) pass complete to (.+?) for (\d+) yards/))) {
        play.playType = 'pass';
        play.passer = mm[1];
        play.receiver = mm[2];
        play.yards = parseInt(mm[3], 10);
        play.complete = true;
        play.dropback = true;
      } else if ((mm = text.match(/^(.+?) pass incomplete to (.+?)(?:\s+\([^)]*\))?\.?$/))) {
        play.playType = 'pass';
        play.passer = mm[1];
        play.receiver = mm[2];
        play.complete = false;
        play.yards = 0;
        play.dropback = true;
      } else if ((mm = text.match(/^(.+?) rush for (\d+) yards/))) {
        play.playType = 'rush';
        play.rusher = mm[1];
        play.yards = parseInt(mm[2], 10);
      } else if ((mm = text.match(/^(.+?) rush for loss of (\d+) yards/))) {
        play.playType = 'rush';
        play.rusher = mm[1];
        play.yards = -parseInt(mm[2], 10);
      } else if ((mm = text.match(/^(.+?) rush for no gain/))) {
        play.playType = 'rush';
        play.rusher = mm[1];
        play.yards = 0;
      }

      // --- fumbles --------------------------------------------------
      const fm = text.match(/(.+?) fumble forced by (.+?), recovered by (\S+) (.+?) at the/);
      if (fm) {
        play.fumble = true;
        play.fumbleForcedBy = fm[2];
        play.fumbleRecoveredBy = idOf(fm[3]);
        if (play.fumbleRecoveredBy !== offenseId) {
          play.fumbleLost = true;
          play.isTurnover = true;
        }
      }

      // --- tacklers -------------------------------------------------
      const tm = text.match(/\(([^)]+)\)/);
      if (tm) play.tacklers = tm[1].split(';').map((s) => s.trim());

      // --- scoring --------------------------------------------------
      if (play.isTouchdown) {
        addScore(offenseId, 6);
        pendingScoreFor = offenseId;
      }
      if (play.isSafety) {
        addScore(defenseId, 2);
      }

      // Clock is present only on scoring lines in real feeds.
      const cm = text.match(/clock (\d{2}):(\d{2})/);
      if (cm) play.clock = parseClock(cm[1], cm[2]);

      play.homeScoreAfter = homeScore;
      play.awayScoreAfter = awayScore;

      if (drive) drive.playIndexes.push(play.index);
      plays.push(play);
    }
  }

  closeDrive('IN PROGRESS', 0);
  assignClocks(plays, drives);

  return {
    plays,
    drives,
    finalScore: { home: homeScore, away: awayScore },
    periods,
  };
}

/**
 * Fill in the per-play game clock.
 *
 * Real SID feeds timestamp drive starts and scoring plays but not every snap.
 * We linearly distribute each drive's elapsed time across its plays and honor
 * any explicit clock we did parse, which is enough resolution for win
 * probability and drive charts.
 */
function assignClocks(plays, drives) {
  for (const d of drives) {
    if (!d.playIndexes.length) continue;

    // Split the drive into per-quarter segments. The quarter markers in the
    // feed are authoritative, so a drive that crosses a boundary is two
    // stretches of clock, not one: the first runs from the drive's start down
    // to 0:00, the second from 15:00 down to where the drive ended. Treating it
    // as a single linear run is what made the clock appear to jump backwards at
    // the handoff to the next drive.
    const segments = [];
    for (const pi of d.playIndexes) {
      const q = plays[pi].quarter;
      const last = segments[segments.length - 1];
      if (last && last.quarter === q) last.indexes.push(pi);
      else segments.push({ quarter: q, indexes: [pi] });
    }

    segments.forEach((seg, si) => {
      const isLast = si === segments.length - 1;
      // Use the drive's own start clock only for the segment that is actually
      // in the drive's starting quarter. A drive that begins at 0:00 and takes
      // its first snap after the whistle has all its plays in the NEXT quarter,
      // where the clock starts at 15:00 again.
      const segStart = si === 0 && seg.quarter === d.quarter ? (d.startClock ?? 900) : 900;
      // Only the drive's final segment knows where the drive actually ended;
      // earlier segments simply run out the quarter.
      const segEnd = isLast ? (d.endClock ?? 0) : 0;
      const n = seg.indexes.length;
      // Never let a stale boundary produce a negative step, which would run the
      // clock upward through the drive.
      const known = d.clockEstimated ? null : Math.max(0, segStart - segEnd) / n;

      seg.indexes.forEach((pi, i) => {
        const p = plays[pi];
        if (p.clock == null) {
          const step = known ?? AVG_PLAY_SECONDS;
          p.clock = Math.max(0, Math.round(segStart - step * (i + 1)));
        }
        p.quarterClock = p.clock;
        p.gameClock = gameClockOf(p.quarter, p.clock);
      });
    });
  }
  for (const p of plays) {
    if (p.gameClock == null) {
      p.quarterClock = p.clock ?? 0;
      p.gameClock = gameClockOf(p.quarter, p.quarterClock);
    }
  }
}

/** Seconds remaining in regulation. Overtime is past the horizon, so zero. */
function gameClockOf(quarter, quarterClock) {
  if (quarter > 4) return 0;
  return Math.max(0, (4 - quarter) * 900 + (quarterClock ?? 0));
}
