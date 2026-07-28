import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../data/DataContext.jsx';
import { teamRows } from '../data/views.js';
import { aggregateGame, teamRates } from '../engine/stats.js';
import { winProbabilitySeries } from '../engine/winprob.js';
import { Card, TeamMark, Pill, LiveBadge, Segmented, DataTable, fmt, epaColor, Empty, MiniBar } from '../components/ui.jsx';
import { WinProbChart, DriveChart } from '../components/charts.jsx';

export default function GameCenter() {
  const { gameId } = useParams();
  const { W, now } = useData();
  const db = W.getDb();
  const game = db.gameById.get(gameId);
  const rows = useMemo(() => teamRows(now), [now]);
  const [tab, setTab] = useState('summary');

  const view = useMemo(() => (game ? W.liveGameView(gameId, now) : null), [W, gameId, now, game]);

  const analysis = useMemo(() => {
    if (!view?.parsed) return null;
    const agg = aggregateGame(view.parsed, { homeId: game.homeId, awayId: game.awayId });
    const homeNpi = rows.find((r) => r.id === game.homeId)?.npi ?? 50;
    const awayNpi = rows.find((r) => r.id === game.awayId)?.npi ?? 50;
    const pregameEdge = (homeNpi - awayNpi) * 0.32 + 2.2;
    const wp = winProbabilitySeries(view.parsed.plays, { homeId: game.homeId, pregameEdge });
    return { agg, wp, pregameEdge };
  }, [view, game, rows]);

  if (!game) return <Empty>Game not found.</Empty>;

  const home = db.teamById.get(game.homeId);
  const away = db.teamById.get(game.awayId);
  const status = view?.status ?? 'scheduled';

  if (status === 'scheduled' || !view?.parsed) {
    return (
      <div className="p-5 max-w-3xl">
        <GameHeader game={game} home={home} away={away} status="scheduled" />
        <Card className="mt-4">
          <Empty>This game has not kicked off yet.</Empty>
        </Card>
      </div>
    );
  }

  const { parsed } = view;
  const { agg, wp } = analysis;
  const homeStats = agg.team[game.homeId];
  const awayStats = agg.team[game.awayId];
  const currentWp = wp.length ? wp[wp.length - 1].homeWp : 0.5;

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <GameHeader game={game} home={home} away={away} status={status} parsed={parsed} />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Segmented
          size="md"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'summary', label: 'Summary' },
            { value: 'drives', label: 'Drives' },
            { value: 'box', label: 'Box score' },
            { value: 'pbp', label: 'Play-by-play' },
            { value: 'feed', label: 'Raw feed' },
          ]}
        />
        {status === 'live' && (
          <span className="text-2xs text-ink-3">
            {view.visibleLines} of {view.totalLines} feed lines ingested · refreshes every 5s
          </span>
        )}
      </div>

      {tab === 'summary' && (
        <div className="space-y-4">
          <Card
            title={`Win probability — ${home.name}`}
            subtitle="Derived from score, time, field position and down-and-distance on every parsed play"
          >
            <WinProbChart series={wp} homeTeam={home} awayTeam={away} height={250} />
            <div className="mt-3 pt-3 border-t border-grid grid grid-cols-2 gap-3">
              <div>
                <div className="text-2xs text-ink-3 mb-1">{away.abbr} win probability</div>
                <div className="flex items-center gap-2">
                  <MiniBar value={1 - currentWp} max={1} width={90} color="var(--series-2)" />
                  <span className="text-sm tnum font-medium">{fmt.pct(1 - currentWp, 1)}</span>
                </div>
              </div>
              <div>
                <div className="text-2xs text-ink-3 mb-1">{home.abbr} win probability</div>
                <div className="flex items-center gap-2">
                  <MiniBar value={currentWp} max={1} width={90} color="var(--series-1)" />
                  <span className="text-sm tnum font-medium">{fmt.pct(currentWp, 1)}</span>
                </div>
              </div>
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Team efficiency" subtitle="Manufactured from the play log, not a published box score">
              <TeamCompare home={home} away={away} homeStats={homeStats} awayStats={awayStats} />
            </Card>
            <Card title="Biggest swings" subtitle="Plays that moved win probability the most">
              <BigPlays wp={wp} home={home} away={away} plays={parsed.plays} />
            </Card>
          </div>

          <Card title="Scoring summary" bodyClass="p-0">
            <ScoringSummary parsed={parsed} db={db} />
          </Card>
        </div>
      )}

      {tab === 'drives' && (
        <Card title="Drive chart" subtitle="Every possession, plotted from where it started to where it ended">
          <DriveChart drives={parsed.drives} homeTeam={home} awayTeam={away} homeId={game.homeId} />
        </Card>
      )}

      {tab === 'box' && <BoxScore agg={agg} db={db} home={home} away={away} />}

      {tab === 'pbp' && (
        <Card title="Play-by-play" subtitle="Structured rows parsed from the raw feed, with EPA on every snap" bodyClass="p-0">
          <PlayByPlay plays={parsed.plays} db={db} />
        </Card>
      )}

      {tab === 'feed' && (
        <Card
          title="Raw ingested feed"
          subtitle="The SID-format text the parser consumes. Every number on this page is derived from these lines."
        >
          <pre className="text-[11px] leading-relaxed text-ink-2 font-mono overflow-x-auto max-h-[600px] overflow-y-auto whitespace-pre-wrap">
            {(db.feed.get(gameId) ?? []).slice(0, view.visibleLines).join('\n')}
          </pre>
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function GameHeader({ game, home, away, status, parsed }) {
  const score = parsed?.finalScore;
  const last = parsed?.plays?.[parsed.plays.length - 1];
  return (
    <div className="bg-surface border border-grid rounded-card p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {status === 'live' ? <LiveBadge /> : <Pill>{status === 'final' ? 'Final' : 'Scheduled'}</Pill>}
          <span className="text-2xs text-ink-3">
            Week {game.week} · {game.isConference ? 'Conference' : 'Non-conference'}
          </span>
        </div>
        {status === 'live' && last && (
          <span className="text-xs tnum text-ink-2">
            {last.quarter > 4 ? `OT${last.quarter - 4}` : `Q${last.quarter}`} · {fmt.clock(last.quarterClock)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <Link to={`/team/${away.id}`} className="flex items-center gap-3 min-w-0 justify-end text-right group">
          <div className="min-w-0">
            <div className="text-[15px] font-medium text-ink group-hover:text-s1 truncate">{away.name}</div>
            <div className="text-2xs text-ink-3">{away.conference} · away</div>
          </div>
          <TeamMark team={away} size={40} />
        </Link>

        <div className="flex items-center gap-4">
          <span className="text-3xl font-semibold tnum">{score ? score.away : '—'}</span>
          <span className="text-ink-3 text-sm">–</span>
          <span className="text-3xl font-semibold tnum">{score ? score.home : '—'}</span>
        </div>

        <Link to={`/team/${home.id}`} className="flex items-center gap-3 min-w-0 group">
          <TeamMark team={home} size={40} />
          <div className="min-w-0">
            <div className="text-[15px] font-medium text-ink group-hover:text-s1 truncate">{home.name}</div>
            <div className="text-2xs text-ink-3">{home.conference} · home</div>
          </div>
        </Link>
      </div>

      {status === 'live' && last && (
        <p className="mt-3 pt-3 border-t border-grid text-xs text-ink-2 leading-snug">
          <span className="text-ink-3">Last play · </span>
          {last.text}
        </p>
      )}
    </div>
  );
}

const COMPARE_ROWS = [
  { key: 'epaPerPlay', label: 'EPA / play', fmt: (v) => fmt.signed(v, 3) },
  { key: 'successRate', label: 'Success rate', fmt: (v) => fmt.pct(v) },
  { key: 'yardsPerPlay', label: 'Yards / play', fmt: (v) => fmt.n(v, 2) },
  { key: 'explosiveRate', label: 'Explosive rate', fmt: (v) => fmt.pct(v) },
  { key: 'thirdDownRate', label: 'Third down', fmt: (v) => fmt.pct(v, 0) },
  { key: 'redZoneTdRate', label: 'Red-zone TD rate', fmt: (v) => fmt.pct(v, 0) },
  { key: 'pointsPerDrive', label: 'Points / drive', fmt: (v) => fmt.n(v, 2) },
  { key: 'avgStartYtg', label: 'Avg. start (yds to goal)', fmt: (v) => fmt.n(v, 1), lowerIsBetter: true },
];

function TeamCompare({ home, away, homeStats, awayStats }) {
  const h = teamRates(homeStats);
  const a = teamRates(awayStats);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-2xs text-ink-3 pb-1.5 border-b border-grid">
        <span className="w-16">{away.abbr}</span>
        <span />
        <span className="w-16 text-right">{home.abbr}</span>
      </div>
      {COMPARE_ROWS.map((r) => {
        const av = a[r.key];
        const hv = h[r.key];
        const awayBetter = r.lowerIsBetter ? av < hv : av > hv;
        return (
          <div key={r.key} className="flex items-center justify-between gap-2">
            <span className={`w-16 text-xs tnum ${awayBetter ? 'text-ink font-medium' : 'text-ink-3'}`}>
              {r.fmt(av)}
            </span>
            <span className="text-2xs text-ink-3 flex-1 text-center truncate">{r.label}</span>
            <span className={`w-16 text-xs tnum text-right ${!awayBetter ? 'text-ink font-medium' : 'text-ink-3'}`}>
              {r.fmt(hv)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function BigPlays({ wp, home, away, plays }) {
  const top = useMemo(
    () =>
      wp
        .map((w, i) => ({ ...w, play: plays[i] }))
        .filter((w) => w.play && Math.abs(w.homeWpa) > 0.001)
        .sort((a, b) => Math.abs(b.homeWpa) - Math.abs(a.homeWpa))
        .slice(0, 6),
    [wp, plays]
  );
  if (!top.length) return <Empty>Not enough plays yet.</Empty>;
  return (
    <ol className="space-y-2.5">
      {top.map((w) => {
        const forHome = w.homeWpa > 0;
        const team = forHome ? home : away;
        return (
          <li key={w.index} className="flex gap-2.5">
            <span
              className="mt-0.5 shrink-0 text-2xs tnum font-medium px-1.5 py-0.5 rounded border"
              style={{
                color: forHome ? 'var(--series-1)' : 'var(--series-2)',
                borderColor: forHome ? 'var(--series-1)' : 'var(--series-2)',
                background: forHome ? 'rgba(57,135,229,0.12)' : 'rgba(217,89,38,0.12)',
              }}
            >
              {team.abbr} {fmt.signed(Math.abs(w.homeWpa) * 100, 1)}%
            </span>
            <div className="min-w-0">
              <p className="text-xs text-ink-2 leading-snug">{w.play.text}</p>
              <p className="text-2xs text-ink-3 mt-0.5 tnum">
                {w.quarter > 4 ? `OT${w.quarter - 4}` : `Q${w.quarter}`} {fmt.clock(w.clock)} ·{' '}
                {fmt.ordinalDown(w.play.down)} &amp; {w.play.distance} · EPA {fmt.signed(w.play.epa ?? 0, 2)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ScoringSummary({ parsed, db }) {
  const scores = parsed.plays.filter((p) => p.isTouchdown || (p.playType === 'field_goal' && p.fgGood) || p.isSafety);
  if (!scores.length) return <Empty>No scoring yet.</Empty>;
  return (
    <DataTable
      dense
      rows={scores}
      rowKey={(p) => p.index}
      initialSort="index"
      initialDir="asc"
      columns={[
        {
          key: 'quarter', label: 'Time', width: 90,
          render: (p) => (
            <span className="text-2xs tnum text-ink-3">
              {p.quarter > 4 ? `OT${p.quarter - 4}` : `Q${p.quarter}`} {fmt.clock(p.quarterClock)}
            </span>
          ),
        },
        {
          key: 'team', label: 'Team', width: 60, value: (p) => p.offenseId,
          render: (p) => {
            const t = db.teamById.get(p.isSafety ? p.defenseId : p.offenseId);
            return <span className="text-2xs font-medium">{t.abbr}</span>;
          },
        },
        { key: 'text', label: 'Play', render: (p) => <span className="text-xs text-ink-2">{p.text}</span> },
        {
          key: 'score', label: 'Score', align: 'right', width: 74, sortable: false,
          render: (p) => (
            <span className="text-xs tnum">
              {p.awayScoreAfter}–{p.homeScoreAfter}
            </span>
          ),
        },
      ]}
    />
  );
}

function PlayByPlay({ plays, db }) {
  const [filter, setFilter] = useState('all');
  const filtered = useMemo(() => {
    if (filter === 'all') return plays;
    if (filter === 'scoring') return plays.filter((p) => p.isTouchdown || (p.playType === 'field_goal' && p.fgGood) || p.isSafety);
    if (filter === 'thirddown') return plays.filter((p) => p.down === 3);
    if (filter === 'explosive') return plays.filter((p) => (p.epa ?? 0) > 1.5 || (p.epa ?? 0) < -1.5);
    if (filter === 'turnovers') return plays.filter((p) => p.isTurnover);
    return plays;
  }, [plays, filter]);

  return (
    <>
      <div className="px-4 pt-3 pb-2">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `All (${plays.length})` },
            { value: 'scoring', label: 'Scoring' },
            { value: 'thirddown', label: '3rd down' },
            { value: 'explosive', label: 'High leverage' },
            { value: 'turnovers', label: 'Turnovers' },
          ]}
        />
      </div>
      <DataTable
        dense
        maxHeight={620}
        rows={filtered}
        rowKey={(p) => p.index}
        initialSort="index"
        initialDir="asc"
        columns={[
          {
            key: 'quarter', label: 'Time', width: 78,
            render: (p) => (
              <span className="text-2xs tnum text-ink-3">
                {p.quarter > 4 ? `OT${p.quarter - 4}` : `Q${p.quarter}`} {fmt.clock(p.quarterClock)}
              </span>
            ),
          },
          {
            key: 'off', label: 'Off', width: 52, value: (p) => p.offenseId,
            render: (p) => <span className="text-2xs font-medium text-ink-2">{db.teamById.get(p.offenseId).abbr}</span>,
          },
          {
            key: 'dd', label: 'Dn & Dist', width: 92, sortable: false,
            render: (p) => (
              <span className="text-2xs tnum text-ink-3">
                {p.isPenalty ? '—' : `${fmt.ordinalDown(p.down)} & ${p.goalToGo ? 'G' : p.distance}`}
              </span>
            ),
          },
          {
            key: 'ytg', label: 'Yd line', align: 'right', width: 60,
            render: (p) => <span className="text-2xs tnum text-ink-3">{p.yardsToGoal}</span>,
          },
          { key: 'text', label: 'Play', render: (p) => <span className="text-xs text-ink-2">{p.text}</span> },
          {
            key: 'yards', label: 'Yds', align: 'right', width: 46,
            render: (p) => <span className="text-xs tnum">{p.playType === 'rush' || p.playType === 'pass' || p.playType === 'sack' ? p.yards : '—'}</span>,
          },
          {
            key: 'epa', label: 'EPA', align: 'right', width: 58,
            title: 'Expected points added, from the offense\'s perspective',
            value: (p) => p.epa ?? 0,
            render: (p) => <span className="text-xs tnum" style={{ color: epaColor(p.epa ?? 0) }}>{fmt.signed(p.epa ?? 0, 2)}</span>,
          },
        ]}
      />
    </>
  );
}

function BoxScore({ agg, db, home, away }) {
  const build = (teamId) => {
    const out = [];
    for (const [key, s] of Object.entries(agg.players)) {
      const [tid, sidName] = key.split('|');
      if (tid !== teamId) continue;
      const p = db.playerBySidKey.get(key);
      out.push({ key, name: p?.name ?? sidName, id: p?.id, pos: p?.pos ?? '', ...s });
    }
    return out;
  };

  return (
    <div className="space-y-4">
      {[away, home].map((team) => {
        const rows = build(team.id);
        return (
          <Card key={team.id} title={team.name} subtitle="Individual statistics reconstructed from the play log" bodyClass="p-0">
            <div className="grid lg:grid-cols-2">
              <StatBlock title="Passing" rows={rows.filter((r) => r.passAtt > 0)} cols={[
                ['C/A', (r) => `${r.passComp}/${r.passAtt}`],
                ['Yds', (r) => r.passYards],
                ['TD', (r) => r.passTd],
                ['INT', (r) => r.passInt],
                ['EPA', (r) => fmt.signed(r.passEpa, 1)],
              ]} />
              <StatBlock title="Rushing" rows={rows.filter((r) => r.rushAtt > 0).sort((a, b) => b.rushYards - a.rushYards)} cols={[
                ['Att', (r) => r.rushAtt],
                ['Yds', (r) => r.rushYards],
                ['TD', (r) => r.rushTd],
                ['EPA', (r) => fmt.signed(r.rushEpa, 1)],
              ]} />
              <StatBlock title="Receiving" rows={rows.filter((r) => r.targets > 0).sort((a, b) => b.recYards - a.recYards)} cols={[
                ['Tgt', (r) => r.targets],
                ['Rec', (r) => r.rec],
                ['Yds', (r) => r.recYards],
                ['TD', (r) => r.recTd],
                ['EPA', (r) => fmt.signed(r.recEpa, 1)],
              ]} />
              <StatBlock title="Defense" rows={rows.filter((r) => r.tackles > 0).sort((a, b) => b.tackles - a.tackles).slice(0, 10)} cols={[
                ['Tack', (r) => r.tackles],
                ['Sacks', (r) => r.sacks],
                ['INT', (r) => r.ints],
                ['FF', (r) => r.forcedFumbles],
              ]} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function StatBlock({ title, rows, cols }) {
  if (!rows.length) return null;
  return (
    <div className="border-b lg:border-r border-grid last:border-r-0">
      <div className="px-4 pt-3 pb-1.5 text-2xs uppercase tracking-wide text-ink-3">{title}</div>
      <table className="w-full">
        <thead>
          <tr>
            <th className="text-left text-2xs text-ink-3 font-normal px-4 pb-1">Player</th>
            {cols.map(([h]) => (
              <th key={h} className="text-right text-2xs text-ink-3 font-normal px-2 pb-1">{h}</th>
            ))}
            <th className="w-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-grid/60">
              <td className="px-4 py-1.5">
                {r.id ? (
                  <Link to={`/player/${r.id}`} className="text-xs text-ink hover:text-s1">{r.name}</Link>
                ) : (
                  <span className="text-xs text-ink">{r.name}</span>
                )}
                <span className="ml-1.5 text-2xs text-ink-3">{r.pos}</span>
              </td>
              {cols.map(([h, get]) => (
                <td key={h} className="px-2 py-1.5 text-right text-xs tnum text-ink-2">{get(r)}</td>
              ))}
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
