import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../data/DataContext.jsx';
import { playerRows } from '../data/views.js';
import { formatHeight } from '../engine/roster.js';
import { Card, DataTable, StatTile, TeamMark, Pill, Select, fmt, epaColor, MiniBar, Empty } from '../components/ui.jsx';
import { DivergingBars, MagnitudeBars, TrendLine } from '../components/charts.jsx';

/** Which per-game series make sense for each position group. */
const SERIES_BY_GROUP = {
  QB: [
    { key: 'passYards', label: 'Passing yards', kind: 'magnitude' },
    { key: 'passEpa', label: 'Passing EPA', kind: 'diverging' },
    { key: 'passAtt', label: 'Attempts', kind: 'magnitude' },
    { key: 'rushYards', label: 'Rushing yards', kind: 'magnitude' },
  ],
  SKILL: [
    { key: 'recYards', label: 'Receiving yards', kind: 'magnitude' },
    { key: 'targets', label: 'Targets', kind: 'magnitude' },
    { key: 'recEpa', label: 'Receiving EPA', kind: 'diverging' },
    { key: 'rushYards', label: 'Rushing yards', kind: 'magnitude' },
    { key: 'rushEpa', label: 'Rushing EPA', kind: 'diverging' },
  ],
  DEF: [
    { key: 'tackles', label: 'Tackles', kind: 'magnitude' },
    { key: 'sacks', label: 'Sacks', kind: 'magnitude' },
    { key: 'ints', label: 'Interceptions', kind: 'magnitude' },
  ],
  ST: [
    { key: 'fgm', label: 'Field goals made', kind: 'magnitude' },
    { key: 'punts', label: 'Punts', kind: 'magnitude' },
  ],
};

function groupOf(pos) {
  if (pos === 'QB') return 'QB';
  if (['RB', 'WR', 'TE'].includes(pos)) return 'SKILL';
  if (['K', 'P'].includes(pos)) return 'ST';
  return 'DEF';
}

/** Percentile card metrics per group, with the qualifying threshold for peers. */
const PERCENTILE_METRICS = {
  QB: {
    qualify: (p) => p.passAtt >= 60,
    metrics: [
      { key: 'epaPerDropback', label: 'EPA / dropback', fmt: (v) => fmt.signed(v, 3) },
      { key: 'yardsPerAttempt', label: 'Yards / attempt', fmt: (v) => fmt.n(v, 2) },
      { key: 'completionPct', label: 'Completion %', fmt: (v) => fmt.pct(v) },
      { key: 'passYards', label: 'Passing yards', fmt: (v) => fmt.n(v) },
      { key: 'passTd', label: 'Touchdowns', fmt: (v) => fmt.n(v) },
    ],
  },
  SKILL: {
    qualify: (p) => p.targets + p.rushAtt >= 25,
    metrics: [
      { key: 'yprrEst', label: 'YPRR (est.)', fmt: (v) => fmt.n(v, 2) },
      { key: 'yardsPerTarget', label: 'Yards / target', fmt: (v) => fmt.n(v, 2) },
      { key: 'targetShare', label: 'Target share', fmt: (v) => fmt.pct(v, 1) },
      { key: 'epaPerTarget', label: 'EPA / target', fmt: (v) => fmt.signed(v, 3) },
      { key: 'yardsPerCarry', label: 'Yards / carry', fmt: (v) => fmt.n(v, 2) },
    ],
  },
  DEF: {
    qualify: (p) => p.tackles >= 8,
    metrics: [
      { key: 'tackles', label: 'Tackles', fmt: (v) => fmt.n(v) },
      { key: 'sacks', label: 'Sacks', fmt: (v) => fmt.n(v) },
      { key: 'ints', label: 'Interceptions', fmt: (v) => fmt.n(v) },
      { key: 'forcedFumbles', label: 'Forced fumbles', fmt: (v) => fmt.n(v) },
    ],
  },
  ST: {
    qualify: (p) => p.fga + p.punts >= 5,
    metrics: [
      { key: 'fgPct', label: 'Field goal %', fmt: (v) => fmt.pct(v) },
      { key: 'fgLong', label: 'Long', fmt: (v) => fmt.n(v) },
      { key: 'puntAvg', label: 'Punt average', fmt: (v) => fmt.n(v, 1) },
    ],
  },
};

export default function PlayerPage() {
  const { playerId } = useParams();
  const { W } = useData();
  const db = W.getDb();
  const player = db.playerById.get(playerId);
  const all = useMemo(() => playerRows(), []);
  const row = all.find((r) => r.id === playerId);
  const group = player ? groupOf(player.pos) : 'DEF';
  const seriesOptions = SERIES_BY_GROUP[group];
  const [seriesKey, setSeriesKey] = useState(seriesOptions[0].key);

  const peers = useMemo(() => {
    const cfg = PERCENTILE_METRICS[group];
    return all.filter((p) => groupOf(p.pos) === group && cfg.qualify(p));
  }, [all, group]);

  if (!player) return <Empty>Player not found.</Empty>;
  const team = db.teamById.get(player.teamId);

  if (!row) {
    return (
      <div className="p-5 max-w-3xl">
        <PlayerHeader player={player} team={team} row={null} />
        <Card className="mt-4">
          <Empty>
            {player.name} has not recorded a statistic in a completed game this season.
          </Empty>
        </Card>
      </div>
    );
  }

  const log = row.gameLog ?? [];
  // Routing between players never unmounts this component, so `seriesKey` can
  // hold a metric that belongs to the previous player's position group.
  const activeSeries = seriesOptions.find((s) => s.key === seriesKey) ?? seriesOptions[0];

  // Spread the raw log FIRST — otherwise `g.week` (a number) overwrites the
  // formatted axis label below it.
  const chartData = log.map((g) => ({
    ...g,
    week: `W${g.week}`,
    opp: db.teamById.get(g.opponentId)?.abbr ?? '',
    oppFull: db.teamById.get(g.opponentId)?.name ?? '',
    home: g.home,
    value: g[activeSeries.key] ?? 0,
  }));

  // Usage trend: share of the team's dropbacks that came this player's way, week by week.
  const usage = log.map((g) => {
    const res = db.gameResult.get(g.gameId);
    const teamStats = res?.teamStats?.[player.teamId];
    const db_ = teamStats?.dropbacks ?? 0;
    return {
      week: `W${g.week}`,
      share: db_ > 0 ? (g.targets ?? 0) / db_ : 0,
      targets: g.targets ?? 0,
      dropbacks: db_,
      oppFull: db.teamById.get(g.opponentId)?.name ?? '',
    };
  });

  // Cumulative production across the season.
  const cumulativeKey = group === 'QB' ? 'passYards' : group === 'SKILL' ? 'recYards' : 'tackles';
  const cumulativeLabel = group === 'QB' ? 'Passing yards' : group === 'SKILL' ? 'Receiving yards' : 'Tackles';
  const cumulative = log.reduce((acc, g) => {
    const gameValue = g[cumulativeKey] ?? 0;
    const total = (acc.length ? acc[acc.length - 1].total : 0) + gameValue;
    acc.push({
      week: `W${g.week}`,
      total,
      game: gameValue,
      oppFull: db.teamById.get(g.opponentId)?.name ?? '',
    });
    return acc;
  }, []);

  const cfg = PERCENTILE_METRICS[group];

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <PlayerHeader player={player} team={team} row={row} />

      <KeyStats row={row} group={group} />

      <div className="grid xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4">
        <Card
          title="Game by game"
          subtitle={`${activeSeries.label} in each of ${log.length} appearances`}
          right={
            <Select
              value={activeSeries.key}
              onChange={setSeriesKey}
              options={seriesOptions.map((s) => ({ value: s.key, label: s.label }))}
            />
          }
        >
          {activeSeries.kind === 'diverging' ? (
            <DivergingBars
              data={chartData}
              xKey="week"
              yKey="value"
              height={260}
              yLabel={activeSeries.label}
              tooltipTitle={(p) => `${p.home ? 'vs' : '@'} ${p.oppFull}`}
              tooltipRows={(p) => [[activeSeries.label, fmt.signed(p.value, 2)]]}
            />
          ) : (
            <MagnitudeBars
              data={chartData}
              xKey="week"
              yKey="value"
              height={260}
              yLabel={activeSeries.label}
              format={(v) => fmt.n(v)}
              tooltipTitle={(p) => `${p.home ? 'vs' : '@'} ${p.oppFull}`}
              tooltipRows={(p) => [[activeSeries.label, fmt.n(p.value)]]}
            />
          )}
        </Card>

        <Card title={`Percentile rank vs. ${group === 'QB' ? 'qualified quarterbacks' : group === 'SKILL' ? 'qualified skill players' : group === 'ST' ? 'specialists' : 'defenders'}`}
          subtitle={`Compared against ${peers.length} players nationally`}>
          <div className="space-y-2.5">
            {cfg.metrics.map((m) => {
              const values = peers.map((p) => p[m.key]).filter(Number.isFinite);
              const below = values.filter((v) => v < row[m.key]).length;
              const pct = values.length > 1 ? below / (values.length - 1) : 0;
              return (
                <div key={m.key} className="flex items-center gap-3">
                  <span className="text-xs text-ink-2 flex-1 min-w-0 truncate">{m.label}</span>
                  <span className="text-xs tnum text-ink w-16 text-right">{m.fmt(row[m.key])}</span>
                  <MiniBar value={pct} max={1} width={80} color={pct > 0.5 ? 'var(--div-pos)' : 'var(--div-neg)'} />
                  <span className="text-2xs tnum text-ink-3 w-10 text-right">{fmt.pct(pct, 0)}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 pt-3 border-t border-grid text-2xs text-ink-3 leading-relaxed">
            Percentile is the share of qualified peers this player outranks. Bars encode the
            percentile; the number to their left is the raw value.
          </p>
        </Card>
      </div>

      {group === 'SKILL' && (
        <div className="grid xl:grid-cols-2 gap-4">
          <Card title="Target share by week" subtitle="Share of the team's dropbacks that targeted this player">
            <TrendLine
              data={usage}
              xKey="week"
              yKey="share"
              height={220}
              format={(v) => `${(v * 100).toFixed(0)}%`}
              yLabel="Target share"
              tooltipTitle={(p) => p.oppFull}
              tooltipRows={(p) => [
                ['Target share', fmt.pct(p.share, 1)],
                ['Targets', p.targets],
                ['Team dropbacks', p.dropbacks],
              ]}
            />
          </Card>
          <Card title={`Cumulative ${cumulativeLabel.toLowerCase()}`} subtitle="Season production to date">
            <TrendLine
              data={cumulative}
              xKey="week"
              yKey="total"
              height={220}
              color="var(--series-3)"
              yLabel={cumulativeLabel}
              tooltipTitle={(p) => p.oppFull}
              tooltipRows={(p) => [['Season total', p.total], ['This game', p.game]]}
            />
          </Card>
        </div>
      )}

      <Card title="Game log" bodyClass="p-0">
        <GameLog log={log} db={db} group={group} />
      </Card>

      <Card title="Career" subtitle="Season-by-season production">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-grid">
                {['Season', 'Class', 'Team', 'G', 'Production'].map((h) => (
                  <th key={h} className="text-left text-2xs uppercase tracking-wide text-ink-3 pb-2 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-2 pr-4 text-[13px] tnum">{W.SEASON_YEAR}</td>
                <td className="py-2 pr-4 text-[13px]">{player.class}</td>
                <td className="py-2 pr-4 text-[13px]">{team.name}</td>
                <td className="py-2 pr-4 text-[13px] tnum">{row.games}</td>
                <td className="py-2 pr-4 text-[13px] text-ink-2">{productionLine(row, group)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 pt-3 border-t border-grid text-2xs text-ink-3 leading-relaxed">
          This build ingests a single season. The warehouse schema is keyed by
          (player, season), so multi-year career arcs render here unchanged once
          prior seasons are loaded.
        </p>
      </Card>
    </div>
  );
}

function productionLine(row, group) {
  if (group === 'QB') return `${row.passComp}/${row.passAtt}, ${row.passYards} yds, ${row.passTd} TD, ${row.passInt} INT`;
  if (group === 'SKILL') {
    const parts = [];
    if (row.rec) parts.push(`${row.rec} rec, ${row.recYards} yds, ${row.recTd} TD`);
    if (row.rushAtt) parts.push(`${row.rushAtt} car, ${row.rushYards} yds, ${row.rushTd} TD`);
    return parts.join(' · ') || '—';
  }
  if (group === 'ST') return `${row.fgm}/${row.fga} FG, ${row.xpm}/${row.xpa} XP, ${row.punts} punts`;
  return `${row.tackles} tackles, ${row.sacks} sacks, ${row.ints} INT`;
}

function PlayerHeader({ player, team, row }) {
  return (
    <div className="bg-surface border border-grid rounded-card p-4 md:p-5">
      <div className="flex flex-wrap items-start gap-4">
        <div
          className="h-16 w-16 rounded-lg grid place-items-center shrink-0 font-bold text-plane text-2xl"
          style={{ background: team.color }}
          aria-hidden="true"
        >
          {player.number}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">{player.name}</h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
            <Link to={`/team/${team.id}`} className="flex items-center gap-1.5 text-xs text-s1 hover:underline">
              <TeamMark team={team} size={16} />
              {team.name}
            </Link>
            <span className="text-xs text-ink-3">·</span>
            <span className="text-xs text-ink-2">{player.pos}</span>
            <span className="text-xs text-ink-3">·</span>
            <span className="text-xs text-ink-2">{player.class}</span>
            <span className="text-xs text-ink-3">·</span>
            <span className="text-xs text-ink-2">{formatHeight(player.heightIn)}, {player.weight} lbs</span>
            <span className="text-xs text-ink-3">·</span>
            <span className="text-xs text-ink-2">{player.hometown}</span>
          </div>
          {row && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Pill>{row.games} games</Pill>
              <Pill tone="info">{team.conference}</Pill>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KeyStats({ row, group }) {
  const tiles = {
    QB: [
      { label: 'Passing yards', value: fmt.n(row.passYards) },
      { label: 'TD / INT', value: `${row.passTd}/${row.passInt}` },
      { label: 'Completion %', value: fmt.pct(row.completionPct) },
      { label: 'Yards / attempt', value: fmt.n(row.yardsPerAttempt, 2) },
      { label: 'EPA / dropback', value: fmt.signed(row.epaPerDropback, 3), tone: row.epaPerDropback > 0 ? 'good' : 'bad' },
    ],
    SKILL: [
      { label: 'Receptions', value: fmt.n(row.rec), sub: `${row.targets} targets` },
      { label: 'Receiving yards', value: fmt.n(row.recYards) },
      { label: 'Touchdowns', value: fmt.n(row.recTd + row.rushTd) },
      { label: 'Target share', value: fmt.pct(row.targetShare, 1) },
      { label: 'YPRR (est.)', value: fmt.n(row.yprrEst, 2), sub: 'routes modelled' },
    ],
    DEF: [
      { label: 'Tackles', value: fmt.n(row.tackles) },
      { label: 'Sacks', value: fmt.n(row.sacks) },
      { label: 'Interceptions', value: fmt.n(row.ints) },
      { label: 'Forced fumbles', value: fmt.n(row.forcedFumbles) },
    ],
    ST: [
      { label: 'Field goals', value: `${row.fgm}/${row.fga}` },
      { label: 'FG %', value: fmt.pct(row.fgPct) },
      { label: 'Long', value: fmt.n(row.fgLong) },
      { label: 'Punt average', value: fmt.n(row.puntAvg, 1) },
    ],
  }[group];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {tiles.map((t) => (
        <StatTile key={t.label} {...t} />
      ))}
    </div>
  );
}

function GameLog({ log, db, group }) {
  const cols = {
    QB: [
      { key: 'passComp', label: 'C/A', align: 'right', render: (g) => `${g.passComp}/${g.passAtt}` },
      { key: 'passYards', label: 'Yds', align: 'right' },
      { key: 'passTd', label: 'TD', align: 'right' },
      { key: 'passInt', label: 'INT', align: 'right' },
      { key: 'passEpa', label: 'EPA', align: 'right', render: (g) => <span style={{ color: epaColor(g.passEpa) }}>{fmt.signed(g.passEpa, 1)}</span> },
    ],
    SKILL: [
      { key: 'targets', label: 'Tgt', align: 'right' },
      { key: 'rec', label: 'Rec', align: 'right' },
      { key: 'recYards', label: 'Yds', align: 'right' },
      { key: 'recTd', label: 'TD', align: 'right' },
      { key: 'rushAtt', label: 'Car', align: 'right' },
      { key: 'rushYards', label: 'RuYds', align: 'right' },
      { key: 'recEpa', label: 'EPA', align: 'right', render: (g) => <span style={{ color: epaColor(g.recEpa + g.rushEpa) }}>{fmt.signed(g.recEpa + g.rushEpa, 1)}</span> },
    ],
    DEF: [
      { key: 'tackles', label: 'Tack', align: 'right' },
      { key: 'sacks', label: 'Sacks', align: 'right' },
      { key: 'ints', label: 'INT', align: 'right' },
      { key: 'forcedFumbles', label: 'FF', align: 'right' },
    ],
    ST: [
      { key: 'fgm', label: 'FGM', align: 'right' },
      { key: 'fga', label: 'FGA', align: 'right' },
      { key: 'xpm', label: 'XPM', align: 'right' },
      { key: 'punts', label: 'Punts', align: 'right' },
    ],
  }[group];

  return (
    <DataTable
      dense
      rows={log}
      rowKey={(g) => g.gameId}
      initialSort="week"
      initialDir="asc"
      columns={[
        { key: 'week', label: 'Wk', align: 'right', width: 36 },
        {
          key: 'opp', label: 'Opponent', value: (g) => db.teamById.get(g.opponentId)?.name ?? '',
          render: (g) => (
            <div className="flex items-center gap-1.5">
              <span className="text-2xs text-ink-3 w-4">{g.home ? 'vs' : '@'}</span>
              <Link to={`/team/${g.opponentId}`} className="text-[13px] text-ink hover:text-s1">
                {db.teamById.get(g.opponentId)?.name}
              </Link>
            </div>
          ),
        },
        ...cols,
        {
          key: 'box', label: '', align: 'right', width: 44, sortable: false,
          render: (g) => <Link to={`/game/${g.gameId}`} className="text-2xs text-s1 hover:underline">Box</Link>,
        },
      ]}
    />
  );
}
