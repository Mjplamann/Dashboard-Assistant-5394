import { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useData } from '../data/DataContext.jsx';
import { teamRows, playerRows } from '../data/views.js';
import { Card, DataTable, StatTile, TeamLink, TeamMark, Select, Segmented, fmt, epaColor } from '../components/ui.jsx';
import { QuadrantScatter, MagnitudeBars } from '../components/charts.jsx';

/**
 * The metric catalog powering the scatter axes and the ranked bar chart.
 * `invert` marks metrics where lower is better, so the quadrant labels and
 * ranked bars stay meaningful.
 */
export const METRICS = [
  { key: 'epaPerPlay', label: 'Offensive EPA / play', fmt: (v) => fmt.signed(v, 3), group: 'Offense' },
  { key: 'successRate', label: 'Offensive success rate', fmt: (v) => fmt.pct(v), group: 'Offense' },
  { key: 'epaPerPass', label: 'EPA / dropback', fmt: (v) => fmt.signed(v, 3), group: 'Offense' },
  { key: 'epaPerRush', label: 'EPA / rush', fmt: (v) => fmt.signed(v, 3), group: 'Offense' },
  { key: 'explosiveRate', label: 'Explosive play rate', fmt: (v) => fmt.pct(v), group: 'Offense' },
  { key: 'thirdDownRate', label: 'Third-down conversion', fmt: (v) => fmt.pct(v), group: 'Offense' },
  { key: 'redZoneTdRate', label: 'Red-zone TD rate', fmt: (v) => fmt.pct(v), group: 'Offense' },
  { key: 'yardsPerPlay', label: 'Yards / play', fmt: (v) => fmt.n(v, 2), group: 'Offense' },
  { key: 'yardsPerAttempt', label: 'Yards / pass attempt', fmt: (v) => fmt.n(v, 2), group: 'Offense' },
  { key: 'yardsPerCarry', label: 'Yards / carry', fmt: (v) => fmt.n(v, 2), group: 'Offense' },
  { key: 'pointsPerDrive', label: 'Points / drive', fmt: (v) => fmt.n(v, 2), group: 'Offense' },
  { key: 'ppg', label: 'Points / game', fmt: (v) => fmt.n(v, 1), group: 'Offense' },
  { key: 'epaAllowedPerPlay', label: 'Defensive EPA / play allowed', fmt: (v) => fmt.signed(v, 3), invert: true, group: 'Defense' },
  { key: 'successRateAllowed', label: 'Success rate allowed', fmt: (v) => fmt.pct(v), invert: true, group: 'Defense' },
  { key: 'explosiveRateAllowed', label: 'Explosive rate allowed', fmt: (v) => fmt.pct(v), invert: true, group: 'Defense' },
  { key: 'yardsPerPlayAllowed', label: 'Yards / play allowed', fmt: (v) => fmt.n(v, 2), invert: true, group: 'Defense' },
  { key: 'papg', label: 'Points allowed / game', fmt: (v) => fmt.n(v, 1), invert: true, group: 'Defense' },
  { key: 'sackRateAllowed', label: 'Sack rate allowed', fmt: (v) => fmt.pct(v), invert: true, group: 'Offense' },
  { key: 'turnoverMargin', label: 'Turnover margin', fmt: (v) => fmt.signed(v, 0), group: 'Other' },
  { key: 'avgStartYtg', label: 'Avg. drive start (yds to goal)', fmt: (v) => fmt.n(v, 1), invert: true, group: 'Other' },
  { key: 'npi', label: 'NPI (model)', fmt: (v) => fmt.n(v, 2), group: 'Other' },
  { key: 'sos', label: 'Strength of schedule', fmt: (v) => fmt.n(v, 2), group: 'Other' },
  { key: 'margin', label: 'Scoring margin / game', fmt: (v) => fmt.signed(v, 1), group: 'Other' },
];

const METRIC_OPTIONS = METRICS.map((m) => ({ value: m.key, label: m.label }));

export default function Conferences() {
  const { confId } = useParams();
  const nav = useNavigate();
  const { W, now } = useData();
  const db = W.getDb();
  const active = confId ?? db.conferences[0].id;

  const rows = useMemo(() => teamRows(now), [now]);
  const conf = db.conferences.find((c) => c.id === active) ?? db.conferences[0];
  const confRows = useMemo(() => rows.filter((r) => r.conferenceId === conf.id), [rows, conf.id]);

  const [xKey, setXKey] = useState('epaPerPlay');
  const [yKey, setYKey] = useState('epaAllowedPerPlay');
  const [barKey, setBarKey] = useState('successRate');
  const [scope, setScope] = useState('conference');

  const xMeta = METRICS.find((m) => m.key === xKey);
  const yMeta = METRICS.find((m) => m.key === yKey);
  const barMeta = METRICS.find((m) => m.key === barKey);

  const scatterRows = scope === 'conference' ? confRows : rows;
  const scatterData = useMemo(
    () =>
      scatterRows.map((r) => ({
        id: r.id,
        name: r.name,
        abbr: scope === 'conference' || r.conferenceId === conf.id ? r.abbr : '',
        record: r.record,
        [xKey]: r[xKey],
        [yKey]: r[yKey],
      })),
    [scatterRows, xKey, yKey, scope, conf.id]
  );

  const barData = useMemo(
    () =>
      confRows
        .slice()
        .sort((a, b) => (barMeta.invert ? a[barKey] - b[barKey] : b[barKey] - a[barKey]))
        .map((r) => ({ abbr: r.abbr, name: r.name, value: r[barKey], record: r.record })),
    [confRows, barKey, barMeta]
  );

  const players = useMemo(() => playerRows().filter((p) => p.conferenceId === conf.id), [conf.id]);

  const champ = confRows.slice().sort((a, b) => b.confWins - a.confWins || b.npi - a.npi)[0];
  const confAvgPts = confRows.reduce((s, r) => s + r.ppg, 0) / Math.max(1, confRows.length);
  const bestNpiRank = Math.min(...confRows.map((r) => r.npiRank));

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">{conf.name}</h1>
        <p className="text-xs text-ink-3 mt-0.5">
          {conf.short} · {confRows.length} teams · {conf.region} region
        </p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {db.conferences.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => nav(`/conferences/${c.id}`)}
            className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors border ${
              c.id === conf.id
                ? 'bg-s1 border-s1 text-white'
                : 'bg-surface border-grid text-ink-2 hover:text-ink hover:border-line'
            }`}
          >
            {c.short}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Conference leader" value={champ?.abbr ?? '—'} sub={`${champ?.confWins}-${champ?.confLosses} in league`} />
        <StatTile label="Best national rank" value={`#${bestNpiRank}`} sub="by NPI (model)" />
        <StatTile label="Scoring average" value={fmt.n(confAvgPts, 1)} unit="ppg" sub="conference-wide" />
        <StatTile
          label="Teams in playoff field"
          value={confRows.filter((r) => r.npiRank <= 40).length}
          sub="projected, top-40 NPI"
        />
      </div>

      <Card
        title="Efficiency explorer"
        subtitle="Pick any two metrics. Dashed lines mark the mean of the plotted set; quadrants read against those."
        right={
          <Segmented
            value={scope}
            onChange={setScope}
            options={[
              { value: 'conference', label: conf.short },
              { value: 'national', label: 'All D3' },
            ]}
          />
        }
      >
        <div className="flex flex-wrap gap-3 mb-3">
          <Select label="X" value={xKey} onChange={setXKey} options={METRIC_OPTIONS} />
          <Select label="Y" value={yKey} onChange={setYKey} options={METRIC_OPTIONS} />
        </div>
        <QuadrantScatter
          data={scatterData}
          xKey={xKey}
          yKey={yKey}
          xLabel={xMeta.label}
          yLabel={yMeta.label}
          invertY={!!yMeta.invert}
          height={scope === 'national' ? 440 : 380}
          quadrantLabels={[
            { text: `← weaker ${xMeta.label.toLowerCase()}` },
            { text: `stronger ${xMeta.label.toLowerCase()} →`, align: 'right' },
            yMeta.invert
              ? { text: 'y-axis inverted so higher on the chart is always better', span: true }
              : { text: `higher on the chart = more ${yMeta.label.toLowerCase()}`, span: true },
          ]}
        />
      </Card>

      <div className="grid xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-4">
        <Card title="Standings" subtitle="Conference record, then NPI as the tiebreak" bodyClass="p-0">
          <DataTable
            dense
            rows={confRows}
            rowKey={(r) => r.id}
            initialSort="confWins"
            columns={[
              { key: 'name', label: 'Team', render: (r) => <TeamLink team={r.team} size={18} /> },
              { key: 'confWins', label: 'Conf', align: 'right', width: 52, render: (r) => `${r.confWins}-${r.confLosses}` },
              { key: 'wins', label: 'Overall', align: 'right', width: 58, value: (r) => r.wins - r.losses, render: (r) => r.record },
              { key: 'ppg', label: 'PF', align: 'right', width: 48, render: (r) => fmt.n(r.ppg, 1) },
              { key: 'papg', label: 'PA', align: 'right', width: 48, render: (r) => fmt.n(r.papg, 1) },
              {
                key: 'netEpa', label: 'Net EPA', align: 'right', width: 68,
                render: (r) => <span style={{ color: epaColor(r.netEpa) }}>{fmt.signed(r.netEpa)}</span>,
              },
              { key: 'npi', label: 'NPI', align: 'right', width: 56, render: (r) => fmt.n(r.npi, 2) },
              { key: 'npiRank', label: 'Nat.', align: 'right', width: 44, render: (r) => <span className="text-ink-3">#{r.npiRank}</span> },
            ]}
          />
        </Card>

        <Card
          title="Ranked comparison"
          subtitle={barMeta.invert ? 'Sorted best-first; lower is better for this metric' : 'Sorted best-first'}
          right={<Select value={barKey} onChange={setBarKey} options={METRIC_OPTIONS} />}
        >
          <MagnitudeBars
            data={barData}
            xKey="abbr"
            yKey="value"
            height={330}
            format={(v) => (Math.abs(v) < 1 && v !== 0 ? v.toFixed(2) : v.toFixed(1))}
            yLabel={barMeta.label}
            tooltipTitle={(p) => p.name}
            tooltipRows={(p) => [['Record', p.record], [barMeta.label, barMeta.fmt(p.value)]]}
          />
        </Card>
      </div>

      <Card title={`${conf.short} statistical leaders`} bodyClass="p-0">
        <ConferenceLeaders players={players} />
      </Card>
    </div>
  );
}

function ConferenceLeaders({ players }) {
  const [tab, setTab] = useState('passing');
  const cfgs = {
    passing: { filter: (p) => p.passAtt >= 40, sort: 'passYards' },
    rushing: { filter: (p) => p.rushAtt >= 25, sort: 'rushYards' },
    receiving: { filter: (p) => p.targets >= 15, sort: 'recYards' },
    defense: { filter: (p) => p.tackles >= 10, sort: 'tackles' },
  };
  const cfg = cfgs[tab];
  const rows = players.filter(cfg.filter).sort((a, b) => b[cfg.sort] - a[cfg.sort]).slice(0, 8);

  const cols = {
    passing: [
      { key: 'passComp', label: 'C/A', align: 'right', render: (p) => `${p.passComp}/${p.passAtt}` },
      { key: 'passYards', label: 'Yds', align: 'right' },
      { key: 'passTd', label: 'TD', align: 'right' },
      { key: 'epaPerDropback', label: 'EPA/db', align: 'right', render: (p) => <span style={{ color: epaColor(p.epaPerDropback) }}>{fmt.signed(p.epaPerDropback)}</span> },
    ],
    rushing: [
      { key: 'rushAtt', label: 'Att', align: 'right' },
      { key: 'rushYards', label: 'Yds', align: 'right' },
      { key: 'rushTd', label: 'TD', align: 'right' },
      { key: 'yardsPerCarry', label: 'Y/C', align: 'right', render: (p) => fmt.n(p.yardsPerCarry, 2) },
    ],
    receiving: [
      { key: 'rec', label: 'Rec', align: 'right' },
      { key: 'recYards', label: 'Yds', align: 'right' },
      { key: 'recTd', label: 'TD', align: 'right' },
      { key: 'targetShare', label: 'Tgt%', align: 'right', render: (p) => fmt.pct(p.targetShare, 1) },
    ],
    defense: [
      { key: 'tackles', label: 'Tack', align: 'right' },
      { key: 'sacks', label: 'Sacks', align: 'right' },
      { key: 'ints', label: 'INT', align: 'right' },
    ],
  };

  return (
    <>
      <div className="px-4 pt-3 pb-2">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'passing', label: 'Passing' },
            { value: 'rushing', label: 'Rushing' },
            { value: 'receiving', label: 'Receiving' },
            { value: 'defense', label: 'Defense' },
          ]}
        />
      </div>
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
                <span className="text-2xs text-ink-3">{p.pos}</span>
              </Link>
            ),
          },
          { key: 'teamAbbr', label: 'Team', width: 64, render: (p) => <span className="text-2xs text-ink-3">{p.teamAbbr}</span> },
          ...cols[tab],
        ]}
      />
    </>
  );
}
