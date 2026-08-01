import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext.jsx';
import { weekBoard, teamRows } from '../data/views.js';
import { winProbability } from '../engine/winprob.js';
import { computeEpa } from '../engine/epa.js';
import { StatTile, TeamMark, Pill, LiveBadge, fmt, epaColor, Empty, SectionTitle } from '../components/ui.jsx';

export default function LiveHub() {
  const { W, now } = useData();
  const [week, setWeek] = useState(() => W.currentWeek());
  const rows = useMemo(() => teamRows(now), [now]);
  const npiById = useMemo(() => new Map(rows.map((r) => [r.id, r.npi])), [rows]);

  const board = useMemo(() => weekBoard(week, now), [week, now]);
  const live = board.filter((b) => b.status === 'live');
  const finals = board.filter((b) => b.status === 'final');
  const upcoming = board.filter((b) => b.status === 'scheduled').sort((a, b) => a.startsInMin - b.startsInMin);

  const weekOptions = Array.from({ length: W.TOTAL_WEEKS }, (_, i) => ({
    value: String(i + 1),
    label: `Wk ${i + 1}`,
  }));

  return (
    <div className="p-4 md:p-5 space-y-5 max-w-[1500px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Live game hub</h1>
          <p className="text-xs text-ink-3 mt-0.5">
            Win probability recomputed from the play feed as each play lands. No page refresh.
          </p>
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {weekOptions.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => setWeek(Number(o.value))}
              className={`px-2 py-1 rounded text-2xs font-medium whitespace-nowrap border transition-colors ${
                Number(o.value) === week
                  ? 'bg-s1 border-s1 text-white'
                  : 'bg-surface border-grid text-ink-2 hover:border-line'
              }`}
            >
              {o.label}
              {Number(o.value) === W.liveWeek() && <span className="ml-1 text-critical">•</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="In progress" value={live.length} sub={`of ${board.length} games`} />
        <StatTile label="Final" value={finals.length} />
        <StatTile label="Upcoming" value={upcoming.length} sub={upcoming.length ? `next in ${fmt.n(upcoming[0].startsInMin)}m` : undefined} />
        <StatTile
          label="Closest live game"
          value={live.length ? closestGame(live, npiById).label : '—'}
          sub={live.length ? 'by win probability' : 'no games in progress'}
        />
      </div>

      {live.length > 0 && (
        <div>
          <SectionTitle right={<LiveBadge />}>In progress</SectionTitle>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {live.map((b) => (
              <LiveCard key={b.game.id} board={b} npiById={npiById} W={W} now={now} />
            ))}
          </div>
        </div>
      )}

      {finals.length > 0 && (
        <div>
          <SectionTitle>Final</SectionTitle>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {finals.map((b) => (
              <FinalCard key={b.game.id} board={b} />
            ))}
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div>
          <SectionTitle>Upcoming</SectionTitle>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {upcoming.map((b) => (
              <UpcomingCard key={b.game.id} board={b} npiById={npiById} />
            ))}
          </div>
        </div>
      )}

      {board.length === 0 && <Empty>No games scheduled for this week.</Empty>}
    </div>
  );
}

function closestGame(live, npiById) {
  let best = null;
  for (const b of live) {
    const wp = liveWinProb(b, npiById);
    const gap = Math.abs(wp - 0.5);
    if (!best || gap < best.gap) best = { gap, label: `${b.away.abbr}–${b.home.abbr}` };
  }
  return best ?? { label: '—' };
}

/** Win probability for the home team at the current moment. */
function liveWinProb(b, npiById) {
  if (b.homeScore == null) return 0.5;
  const edge = ((npiById.get(b.home.id) ?? 50) - (npiById.get(b.away.id) ?? 50)) * 0.32 + 2.2;
  const secondsRemaining = Math.max(0, (4 - Math.min(b.quarter ?? 1, 4)) * 900 + (b.clock ?? 900));
  return winProbability({
    scoreDiff: b.homeScore - b.awayScore,
    secondsRemaining,
    down: 1,
    distance: 10,
    yardsToGoal: 70,
    pregameEdge: edge,
  });
}

function LiveCard({ board, npiById, W, now }) {
  const { game, home, away, homeScore, awayScore, quarter, clock } = board;
  const view = W.liveGameView(game.id, now);
  const plays = view?.parsed?.plays ?? [];
  computeEpa(plays);
  const last = plays[plays.length - 1];
  const wp = liveWinProb(board, npiById);

  return (
    <Link
      to={`/game/${game.id}`}
      className="block bg-surface border border-grid rounded-card p-3.5 hover:border-line transition-colors"
    >
      <div className="flex items-center justify-between mb-2.5">
        <LiveBadge />
        <span className="text-2xs tnum text-ink-2">
          {quarter > 4 ? `OT${quarter - 4}` : `Q${quarter}`} · {fmt.clock(clock)}
        </span>
      </div>

      <div className="space-y-1 mb-3">
        <TeamRow team={away} score={awayScore} leading={awayScore > homeScore} />
        <TeamRow team={home} score={homeScore} leading={homeScore > awayScore} />
      </div>

      <div className="mb-2.5">
        <div className="flex items-center justify-between text-2xs text-ink-3 mb-1">
          <span>{away.abbr} {fmt.pct(1 - wp, 0)}</span>
          <span className="text-ink-3">win probability</span>
          <span>{fmt.pct(wp, 0)} {home.abbr}</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden flex bg-grid">
          <div style={{ width: `${(1 - wp) * 100}%`, background: 'var(--series-2)' }} />
          <div style={{ width: `${wp * 100}%`, background: 'var(--series-1)' }} />
        </div>
      </div>

      {last && (
        <div className="pt-2.5 border-t border-grid">
          <p className="text-2xs text-ink-2 leading-snug line-clamp-2">{last.text}</p>
          <p className="text-[10px] text-ink-3 mt-1 tnum">
            {fmt.ordinalDown(last.down)} &amp; {last.goalToGo ? 'G' : last.distance} · EPA{' '}
            <span style={{ color: epaColor(last.epa ?? 0) }}>{fmt.signed(last.epa ?? 0, 2)}</span>
            <span className="ml-2">{plays.length} plays ingested</span>
          </p>
        </div>
      )}
    </Link>
  );
}

function FinalCard({ board }) {
  const { game, home, away, homeScore, awayScore } = board;
  return (
    <Link to={`/game/${game.id}`} className="block bg-surface border border-grid rounded-card p-3 hover:border-line transition-colors">
      <div className="flex items-center justify-between mb-2">
        <Pill>Final</Pill>
        <span className="text-2xs text-ink-3">{game.isConference ? 'Conf.' : 'Non-conf.'}</span>
      </div>
      <TeamRow team={away} score={awayScore} leading={awayScore > homeScore} />
      <TeamRow team={home} score={homeScore} leading={homeScore > awayScore} />
    </Link>
  );
}

function UpcomingCard({ board, npiById }) {
  const { game, home, away, startsInMin } = board;
  const edge = ((npiById.get(home.id) ?? 50) - (npiById.get(away.id) ?? 50)) * 0.32 + 2.2;
  const pregameWp = winProbability({
    scoreDiff: 0, secondsRemaining: 3600, down: 1, distance: 10, yardsToGoal: 75, pregameEdge: edge,
  });
  return (
    <Link to={`/game/${game.id}`} className="block bg-surface border border-grid rounded-card p-3 hover:border-line transition-colors">
      <div className="flex items-center justify-between mb-2">
        <Pill>{startsInMin < 10080 ? `in ${fmt.n(startsInMin)}m` : `Week ${game.week}`}</Pill>
        <span className="text-2xs text-ink-3">{game.isConference ? 'Conf.' : 'Non-conf.'}</span>
      </div>
      <TeamRow team={away} score={null} />
      <TeamRow team={home} score={null} />
      <div className="mt-2 pt-2 border-t border-grid flex items-center justify-between">
        <span className="text-2xs text-ink-3">Pregame model</span>
        <span className="text-2xs tnum text-ink-2">
          {home.abbr} {fmt.pct(pregameWp, 0)}
        </span>
      </div>
    </Link>
  );
}

function TeamRow({ team, score, leading }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <TeamMark team={team} size={18} />
      <span className={`text-[13px] truncate flex-1 ${leading ? 'text-ink font-medium' : 'text-ink-2'}`}>{team.name}</span>
      <span className={`text-[13px] tnum ${leading ? 'text-ink font-semibold' : 'text-ink-2'}`}>{score ?? '—'}</span>
    </div>
  );
}
