import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Play } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { teamRows, playerRows, weekBoard } from '../data/views.js';
import { Card, DataTable, StatTile, TeamLink, TeamMark, Pill, LiveBadge, fmt, epaColor, Segmented, SectionTitle } from '../components/ui.jsx';
import { QuadrantScatter } from '../components/charts.jsx';

export default function Overview() {
  const { W, now, season, setSeason, advancing } = useData();
  const rows = useMemo(() => teamRows(now), [now, season]);
  const board = useMemo(() => weekBoard(W.currentWeek(), now), [W, now, season]);
  const players = useMemo(() => playerRows(), [season]);
  const [leaderTab, setLeaderTab] = useState('passing');

  if (season.isPreseason) {
    return <Preseason board={board} rows={rows} setSeason={setSeason} advancing={advancing} W={W} />;
  }

  const live = board.filter((b) => b.status === 'live');
  const recent = board.filter((b) => b.status === 'final');
  const scoreboard = [...live, ...recent].slice(0, 8);

  const leagueAvgPts = rows.reduce((s, r) => s + r.ppg, 0) / rows.length;
  const bestOffense = rows.slice().sort((a, b) => b.epaPerPlay - a.epaPerPlay)[0];
  const bestDefense = rows.slice().sort((a, b) => a.epaAllowedPerPlay - b.epaAllowedPerPlay)[0];
  const unbeaten = rows.filter((r) => r.losses === 0 && r.games > 0);

  return (
    <div className="p-4 md:p-5 space-y-5 max-w-[1500px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Division III · {W.SEASON_YEAR} Season</h1>
          <p className="text-xs text-ink-3 mt-0.5">
            Through Week {season.completedWeeks}
            {season.liveWeek ? ` · Week ${season.liveWeek} in progress` : ''}
          </p>
        </div>
        <Link to="/live" className="flex items-center gap-1.5 text-xs text-s1 hover:underline">
          Live game hub <ArrowUpRight size={13} />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Unbeaten teams" value={unbeaten.length} sub={unbeaten.slice(0, 2).map((u) => u.abbr).join(', ')} />
        <StatTile label="Scoring average" value={fmt.n(leagueAvgPts, 1)} unit="ppg" sub="per team, per game" />
        <StatTile label="Top offense" value={fmt.signed(bestOffense.epaPerPlay)} unit="EPA/play" sub={bestOffense.name} tone="good" />
        <StatTile label="Top defense" value={fmt.signed(bestDefense.epaAllowedPerPlay)} unit="EPA/play allowed" sub={bestDefense.name} tone="good" />
      </div>

      <div>
        <SectionTitle right={<Link to="/live" className="text-2xs text-s1 hover:underline">Full scoreboard</Link>}>
          Week {W.currentWeek()} {season.liveWeek ? 'scoreboard' : 'results'}
        </SectionTitle>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {scoreboard.map((b) => (
            <ScoreCard key={b.game.id} board={b} />
          ))}
        </div>
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-4">
        <Card
          title="National Top 25"
          subtitle="Ranked by NPI (model) — the same résumé rating that drives at-large selection"
          bodyClass="p-0"
        >
          <DataTable
            dense
            maxHeight={430}
            rows={rows.slice(0, 25)}
            rowKey={(r) => r.id}
            initialSort="npi"
            columns={[
              { key: 'npiRank', label: '#', align: 'right', width: 34, render: (r) => <span className="text-ink-3">{r.npiRank}</span> },
              { key: 'name', label: 'Team', render: (r) => <TeamLink team={r.team} size={18} showConf /> },
              { key: 'record', label: 'Rec', align: 'right', width: 48, value: (r) => r.wins - r.losses },
              { key: 'npi', label: 'NPI', align: 'right', width: 56, render: (r) => <span className="font-medium">{fmt.n(r.npi, 2)}</span> },
              { key: 'sos', label: 'SOS', align: 'right', width: 52, render: (r) => fmt.n(r.sos, 1) },
              {
                key: 'netEpa', label: 'Net EPA', align: 'right', width: 66,
                title: 'Offensive EPA per play minus defensive EPA per play allowed',
                render: (r) => <span style={{ color: epaColor(r.netEpa) }}>{fmt.signed(r.netEpa)}</span>,
              },
            ]}
          />
        </Card>

        <Card
          title="National efficiency"
          subtitle="Every team by offensive and defensive EPA per play. Up and to the right is better; top ten labeled."
        >
          <NationalScatter rows={rows} />
        </Card>
      </div>

      <Card
        title="Statistical leaders"
        subtitle="Season totals derived from parsed play-by-play"
        bodyClass="p-0"
        right={
          <Segmented
            value={leaderTab}
            onChange={setLeaderTab}
            options={[
              { value: 'passing', label: 'Passing' },
              { value: 'rushing', label: 'Rushing' },
              { value: 'receiving', label: 'Receiving' },
              { value: 'defense', label: 'Defense' },
            ]}
          />
        }
      >
        <Leaders players={players} tab={leaderTab} />
      </Card>
    </div>
  );
}

/**
 * Before kickoff there are no results to analyse, so the page leads with what
 * genuinely exists in the preseason: the opening slate, the teams, and roster
 * movement. Showing empty efficiency charts and a table of identical ratings
 * would be worse than showing nothing.
 */
function Preseason({ board, rows, setSeason, advancing, W }) {
  const db = W.getDb();
  const conferences = db.conferences.length;
  const committed = db.transfers.filter((t) => t.status === 'Committed').length;

  return (
    <div className="p-4 md:p-5 space-y-5 max-w-[1500px]">
      <div className="bg-surface border border-grid rounded-card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 mb-2">
              <CalendarDays size={14} className="text-s1" />
              <span className="text-2xs uppercase tracking-wide text-s1 font-medium">Preseason</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight leading-tight">
              The {W.SEASON_YEAR} season hasn&apos;t kicked off
            </h1>
            <p className="text-[13px] text-ink-2 mt-2.5 leading-relaxed">
              No games have been played, so there are no scores, no statistics and no rankings yet —
              every team sits at an identical rating. Play a week and the whole platform fills in:
              play-by-play is ingested, parsed, and turned into EPA, win probability, NPI ratings and
              a playoff field.
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => setSeason({ completedWeeks: 1 })}
                disabled={advancing}
                className="flex items-center gap-1.5 px-3 py-2 rounded bg-s1 text-white text-xs font-medium hover:bg-s1/85 disabled:opacity-40 transition-colors"
              >
                <Play size={12} strokeWidth={2.5} />
                {advancing ? 'Playing Week 1…' : 'Play Week 1'}
              </button>
              <button
                type="button"
                onClick={() => setSeason({ liveEnabled: true })}
                disabled={advancing}
                className="flex items-center gap-1.5 px-3 py-2 rounded border border-grid bg-raised text-xs text-ink-2 hover:border-line disabled:opacity-40 transition-colors"
              >
                Watch Week 1 live
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-3 shrink-0">
            {[
              ['Teams', db.teams.length],
              ['Conferences', conferences],
              ['Players', db.players.length.toLocaleString()],
              ['Games scheduled', db.games.length],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="text-2xs uppercase tracking-wide text-ink-3">{label}</div>
                <div className="text-xl font-semibold tnum mt-0.5">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <SectionTitle right={<Link to="/live" className="text-2xs text-s1 hover:underline">Full schedule</Link>}>
          Week 1 · opening slate
        </SectionTitle>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {board.slice(0, 8).map((b) => (
            <div key={b.game.id} className="bg-surface border border-grid rounded-card p-3">
              <div className="flex items-center justify-between mb-2">
                <Pill>{b.game.isConference ? 'Conference' : 'Non-conference'}</Pill>
              </div>
              <Row team={b.away} score={null} />
              <Row team={b.home} score={null} />
            </div>
          ))}
        </div>
        {board.length > 8 && (
          <p className="text-2xs text-ink-3 mt-2">
            {board.length - 8} more games in Week 1.
          </p>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card title="Transfer portal" subtitle="Roster movement ahead of the season">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tnum">{db.transfers.length}</span>
            <span className="text-xs text-ink-3">entrants, {committed} committed</span>
          </div>
          <Link to="/portal" className="text-2xs text-s1 hover:underline mt-2 inline-block">
            Browse the portal →
          </Link>
        </Card>
        <Card title="Playoff sandbox" subtitle="Every game is still undecided">
          <p className="text-xs text-ink-2 leading-relaxed">
            With nothing played, you can pick the winner of any game on the schedule and watch the
            projected field build from scratch.
          </p>
          <Link to="/playoffs" className="text-2xs text-s1 hover:underline mt-2 inline-block">
            Open the sandbox →
          </Link>
        </Card>
        <Card title="Conferences" subtitle={`${conferences} leagues, ${rows.length} programs`}>
          <p className="text-xs text-ink-2 leading-relaxed">
            Schedules, rosters and returning production are already in place. Efficiency dashboards
            populate as results come in.
          </p>
          <Link to="/conferences" className="text-2xs text-s1 hover:underline mt-2 inline-block">
            Browse conferences →
          </Link>
        </Card>
      </div>
    </div>
  );
}

function NationalScatter({ rows }) {
  // Label only the ten best by net EPA; the rest stay unlabeled to avoid collisions.
  const top = new Set(rows.slice().sort((a, b) => b.netEpa - a.netEpa).slice(0, 10).map((r) => r.id));
  const data = rows.map((r) => ({
    id: r.id,
    name: r.name,
    abbr: top.has(r.id) ? r.abbr : '',
    record: r.record,
    off: r.epaPerPlay,
    def: r.epaAllowedPerPlay,
  }));
  return (
    <QuadrantScatter
      data={data}
      xKey="off"
      yKey="def"
      xLabel="Offensive EPA / play"
      yLabel="Defensive EPA / play allowed"
      invertY
      height={370}
      quadrantLabels={[
        { text: '← weaker offense' },
        { text: 'stronger offense →', align: 'right' },
        { text: 'y-axis inverted: higher on the chart = fewer points allowed', span: true },
      ]}
    />
  );
}

function ScoreCard({ board }) {
  const { game, home, away, status, homeScore, awayScore, quarter, clock, lastPlay } = board;
  return (
    <Link
      to={`/game/${game.id}`}
      className="block bg-surface border border-grid rounded-card p-3 hover:border-line transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        {status === 'live' ? <LiveBadge /> : <Pill>{status === 'final' ? 'Final' : 'Scheduled'}</Pill>}
        <span className="text-2xs text-ink-3 tnum">
          {status === 'live' ? `${quarter > 4 ? `OT${quarter - 4}` : `Q${quarter}`} · ${fmt.clock(clock)}` : game.isConference ? 'Conference' : 'Non-conference'}
        </span>
      </div>
      <Row team={away} score={awayScore} winner={awayScore > homeScore && status === 'final'} />
      <Row team={home} score={homeScore} winner={homeScore > awayScore && status === 'final'} />
      {status === 'live' && lastPlay && (
        <p className="mt-2 pt-2 border-t border-grid text-[10px] text-ink-3 line-clamp-2 leading-snug">{lastPlay}</p>
      )}
    </Link>
  );
}

function Row({ team, score, winner }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <TeamMark team={team} size={18} />
      <span className={`text-[13px] truncate flex-1 ${winner ? 'text-ink font-medium' : 'text-ink-2'}`}>{team.name}</span>
      <span className={`text-[13px] tnum ${winner ? 'text-ink font-semibold' : 'text-ink-2'}`}>
        {score ?? '—'}
      </span>
    </div>
  );
}

const LEADER_CONFIG = {
  passing: {
    filter: (p) => p.passAtt >= 60,
    sort: 'passYards',
    columns: [
      { key: 'passComp', label: 'C/A', align: 'right', render: (p) => `${p.passComp}/${p.passAtt}` },
      { key: 'passYards', label: 'Yds', align: 'right' },
      { key: 'passTd', label: 'TD', align: 'right' },
      { key: 'passInt', label: 'INT', align: 'right' },
      { key: 'yardsPerAttempt', label: 'Y/A', align: 'right', render: (p) => fmt.n(p.yardsPerAttempt, 1) },
      {
        key: 'epaPerDropback', label: 'EPA/db', align: 'right', title: 'Expected points added per dropback, sacks included',
        render: (p) => <span style={{ color: epaColor(p.epaPerDropback) }}>{fmt.signed(p.epaPerDropback)}</span>,
      },
    ],
  },
  rushing: {
    filter: (p) => p.rushAtt >= 40,
    sort: 'rushYards',
    columns: [
      { key: 'rushAtt', label: 'Att', align: 'right' },
      { key: 'rushYards', label: 'Yds', align: 'right' },
      { key: 'rushTd', label: 'TD', align: 'right' },
      { key: 'yardsPerCarry', label: 'Y/C', align: 'right', render: (p) => fmt.n(p.yardsPerCarry, 2) },
      { key: 'rushSuccessRate', label: 'Succ%', align: 'right', render: (p) => fmt.pct(p.rushSuccessRate, 0) },
      {
        key: 'epaPerRush', label: 'EPA/rush', align: 'right',
        render: (p) => <span style={{ color: epaColor(p.epaPerRush) }}>{fmt.signed(p.epaPerRush)}</span>,
      },
    ],
  },
  receiving: {
    filter: (p) => p.targets >= 20,
    sort: 'recYards',
    columns: [
      { key: 'rec', label: 'Rec', align: 'right' },
      { key: 'targets', label: 'Tgt', align: 'right' },
      { key: 'recYards', label: 'Yds', align: 'right' },
      { key: 'recTd', label: 'TD', align: 'right' },
      { key: 'targetShare', label: 'Tgt%', align: 'right', title: 'Share of team dropbacks that targeted this player', render: (p) => fmt.pct(p.targetShare, 1) },
      { key: 'yprrEst', label: 'YPRR est.', align: 'right', title: 'Estimated yards per route run — routes are modelled, not counted. See Methodology.', render: (p) => fmt.n(p.yprrEst, 2) },
    ],
  },
  defense: {
    filter: (p) => p.tackles >= 12,
    sort: 'tackles',
    columns: [
      { key: 'tackles', label: 'Tack', align: 'right' },
      { key: 'sacks', label: 'Sacks', align: 'right' },
      { key: 'ints', label: 'INT', align: 'right' },
      { key: 'forcedFumbles', label: 'FF', align: 'right' },
    ],
  },
};

function Leaders({ players, tab }) {
  const cfg = LEADER_CONFIG[tab];
  const rows = useMemo(
    () => players.filter(cfg.filter).sort((a, b) => b[cfg.sort] - a[cfg.sort]).slice(0, 10),
    [players, cfg]
  );
  return (
    <DataTable
      dense
      rows={rows}
      rowKey={(r) => r.id}
      initialSort={cfg.sort}
      columns={[
        {
          key: 'name', label: 'Player',
          render: (p) => (
            <Link to={`/player/${p.id}`} className="flex items-center gap-2 min-w-0 group">
              <TeamMark team={p.team} size={18} />
              <span className="text-[13px] text-ink group-hover:text-s1 truncate">{p.name}</span>
              <span className="text-2xs text-ink-3 shrink-0">{p.pos} · {p.cls}</span>
            </Link>
          ),
        },
        { key: 'teamAbbr', label: 'Team', width: 64, render: (p) => <span className="text-2xs text-ink-3">{p.teamAbbr}</span> },
        ...cfg.columns,
      ]}
    />
  );
}
