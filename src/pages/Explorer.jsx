import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { teamRows, playerRows } from '../data/views.js';
import { Card, DataTable, TeamMark, TeamLink, Segmented, Select, Slider, fmt, epaColor } from '../components/ui.jsx';

/**
 * The stat explorer: one filterable, sortable surface over both the team and
 * player tables. Filters live in a single row above the table, per the
 * interaction spec.
 */

const TEAM_COLUMNS = [
  { key: 'npi', label: 'NPI', fmt: (v) => fmt.n(v, 2) },
  { key: 'sos', label: 'SOS', fmt: (v) => fmt.n(v, 2) },
  { key: 'ppg', label: 'PF/G', fmt: (v) => fmt.n(v, 1) },
  { key: 'papg', label: 'PA/G', fmt: (v) => fmt.n(v, 1) },
  { key: 'epaPerPlay', label: 'EPA/play', fmt: (v) => fmt.signed(v, 3), diverging: true },
  { key: 'epaAllowedPerPlay', label: 'EPA/play allowed', fmt: (v) => fmt.signed(v, 3), diverging: true, invert: true },
  { key: 'successRate', label: 'Success%', fmt: (v) => fmt.pct(v) },
  { key: 'successRateAllowed', label: 'Success% allowed', fmt: (v) => fmt.pct(v) },
  { key: 'explosiveRate', label: 'Explosive%', fmt: (v) => fmt.pct(v) },
  { key: 'thirdDownRate', label: '3rd down%', fmt: (v) => fmt.pct(v) },
  { key: 'fourthDownRate', label: '4th down%', fmt: (v) => fmt.pct(v) },
  { key: 'redZoneTdRate', label: 'RZ TD%', fmt: (v) => fmt.pct(v) },
  { key: 'yardsPerPlay', label: 'Y/P', fmt: (v) => fmt.n(v, 2) },
  { key: 'yardsPerAttempt', label: 'Y/A', fmt: (v) => fmt.n(v, 2) },
  { key: 'yardsPerCarry', label: 'Y/C', fmt: (v) => fmt.n(v, 2) },
  { key: 'completionPct', label: 'Comp%', fmt: (v) => fmt.pct(v) },
  { key: 'sackRateAllowed', label: 'Sack% allowed', fmt: (v) => fmt.pct(v) },
  { key: 'pointsPerDrive', label: 'Pts/drive', fmt: (v) => fmt.n(v, 2) },
  { key: 'avgStartYtg', label: 'Avg start', fmt: (v) => fmt.n(v, 1) },
  { key: 'turnoverMargin', label: 'TO margin', fmt: (v) => fmt.signed(v, 0), diverging: true },
  { key: 'penaltyYards', label: 'Pen yds', fmt: (v) => fmt.n(v) },
];

const PLAYER_VIEWS = {
  passing: {
    label: 'Passing',
    qualify: (p) => p.passAtt > 0,
    minKey: 'passAtt',
    minDefault: 60,
    minMax: 250,
    sort: 'passYards',
    columns: [
      { key: 'passAtt', label: 'Att', fmt: (v) => v },
      { key: 'passComp', label: 'Comp', fmt: (v) => v },
      { key: 'completionPct', label: 'Comp%', fmt: (v) => fmt.pct(v) },
      { key: 'passYards', label: 'Yds', fmt: (v) => v },
      { key: 'yardsPerAttempt', label: 'Y/A', fmt: (v) => fmt.n(v, 2) },
      { key: 'passTd', label: 'TD', fmt: (v) => v },
      { key: 'passInt', label: 'INT', fmt: (v) => v },
      { key: 'sacked', label: 'Sacked', fmt: (v) => v },
      { key: 'passEpa', label: 'Total EPA', fmt: (v) => fmt.signed(v, 1), diverging: true },
      { key: 'epaPerDropback', label: 'EPA/db', fmt: (v) => fmt.signed(v, 3), diverging: true },
    ],
  },
  rushing: {
    label: 'Rushing',
    qualify: (p) => p.rushAtt > 0,
    minKey: 'rushAtt',
    minDefault: 30,
    minMax: 150,
    sort: 'rushYards',
    columns: [
      { key: 'rushAtt', label: 'Att', fmt: (v) => v },
      { key: 'rushYards', label: 'Yds', fmt: (v) => v },
      { key: 'yardsPerCarry', label: 'Y/C', fmt: (v) => fmt.n(v, 2) },
      { key: 'rushTd', label: 'TD', fmt: (v) => v },
      { key: 'rushSuccessRate', label: 'Success%', fmt: (v) => fmt.pct(v) },
      { key: 'rushEpa', label: 'Total EPA', fmt: (v) => fmt.signed(v, 1), diverging: true },
      { key: 'epaPerRush', label: 'EPA/rush', fmt: (v) => fmt.signed(v, 3), diverging: true },
    ],
  },
  receiving: {
    label: 'Receiving',
    qualify: (p) => p.targets > 0,
    minKey: 'targets',
    minDefault: 20,
    minMax: 120,
    sort: 'recYards',
    columns: [
      { key: 'targets', label: 'Tgt', fmt: (v) => v },
      { key: 'rec', label: 'Rec', fmt: (v) => v },
      { key: 'catchRate', label: 'Catch%', fmt: (v) => fmt.pct(v) },
      { key: 'recYards', label: 'Yds', fmt: (v) => v },
      { key: 'yardsPerTarget', label: 'Y/Tgt', fmt: (v) => fmt.n(v, 2) },
      { key: 'recTd', label: 'TD', fmt: (v) => v },
      { key: 'targetShare', label: 'Tgt share', fmt: (v) => fmt.pct(v, 1) },
      { key: 'yprrEst', label: 'YPRR est.', fmt: (v) => fmt.n(v, 2) },
      { key: 'recEpa', label: 'Total EPA', fmt: (v) => fmt.signed(v, 1), diverging: true },
      { key: 'epaPerTarget', label: 'EPA/tgt', fmt: (v) => fmt.signed(v, 3), diverging: true },
    ],
  },
  defense: {
    label: 'Defense',
    qualify: (p) => p.tackles > 0,
    minKey: 'tackles',
    minDefault: 10,
    minMax: 80,
    sort: 'tackles',
    columns: [
      { key: 'tackles', label: 'Tackles', fmt: (v) => v },
      { key: 'sacks', label: 'Sacks', fmt: (v) => v },
      { key: 'ints', label: 'INT', fmt: (v) => v },
      { key: 'forcedFumbles', label: 'FF', fmt: (v) => v },
    ],
  },
  kicking: {
    label: 'Kicking',
    qualify: (p) => p.fga + p.punts > 0,
    minKey: 'fga',
    minDefault: 0,
    minMax: 30,
    sort: 'fgm',
    columns: [
      { key: 'fga', label: 'FGA', fmt: (v) => v },
      { key: 'fgm', label: 'FGM', fmt: (v) => v },
      { key: 'fgPct', label: 'FG%', fmt: (v) => fmt.pct(v) },
      { key: 'fgLong', label: 'Long', fmt: (v) => v },
      { key: 'xpm', label: 'XPM', fmt: (v) => v },
      { key: 'punts', label: 'Punts', fmt: (v) => v },
      { key: 'puntAvg', label: 'Punt avg', fmt: (v) => fmt.n(v, 1) },
    ],
  },
};

export default function Explorer() {
  const { W, now } = useData();
  const db = W.getDb();
  const [mode, setMode] = useState('teams');

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Stat explorer</h1>
          <p className="text-xs text-ink-3 mt-0.5">
            Every column is sortable. Every number is computed from parsed play-by-play.
          </p>
        </div>
        <Segmented
          size="md"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'teams', label: 'Teams' },
            { value: 'players', label: 'Players' },
          ]}
        />
      </div>

      {mode === 'teams' ? <TeamExplorer db={db} now={now} /> : <PlayerExplorer db={db} />}
    </div>
  );
}

function TeamExplorer({ db, now }) {
  const rows = useMemo(() => teamRows(now), [now]);
  const [conf, setConf] = useState('all');
  const [q, setQ] = useState('');
  const [cols, setCols] = useState(['npi', 'ppg', 'papg', 'epaPerPlay', 'epaAllowedPerPlay', 'successRate', 'thirdDownRate', 'yardsPerPlay']);

  const filtered = rows
    .filter((r) => (conf === 'all' ? true : r.conferenceId === conf))
    .filter((r) => (q.trim() ? r.name.toLowerCase().includes(q.trim().toLowerCase()) : true));

  const toggleCol = (key) =>
    setCols((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));

  return (
    <>
      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <div className="flex items-center gap-2 bg-raised border border-grid rounded px-2 py-1.5 min-w-[180px]">
            <Search size={13} className="text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter teams…"
              className="bg-transparent text-xs text-ink placeholder:text-ink-3 focus:outline-none w-full"
            />
          </div>
          <Select
            label="Conference"
            value={conf}
            onChange={setConf}
            options={[{ value: 'all', label: 'All conferences' }, ...db.conferences.map((c) => ({ value: c.id, label: c.short }))]}
          />
          <span className="text-2xs text-ink-3 ml-auto tnum">{filtered.length} teams</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {TEAM_COLUMNS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => toggleCol(c.key)}
              aria-pressed={cols.includes(c.key)}
              className={`px-1.5 py-0.5 rounded text-2xs border transition-colors ${
                cols.includes(c.key)
                  ? 'bg-s1/15 border-s1/45 text-s1'
                  : 'bg-raised border-grid text-ink-3 hover:text-ink-2'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </Card>

      <Card bodyClass="p-0">
        <DataTable
          dense
          maxHeight={680}
          rows={filtered}
          rowKey={(r) => r.id}
          initialSort={cols[0] ?? 'npi'}
          columns={[
            { key: 'npiRank', label: '#', align: 'right', width: 38, render: (r) => <span className="text-ink-3">{r.npiRank}</span> },
            { key: 'name', label: 'Team', render: (r) => <TeamLink team={r.team} size={18} showConf /> },
            { key: 'record', label: 'Rec', align: 'right', width: 52, value: (r) => r.wins - r.losses },
            ...TEAM_COLUMNS.filter((c) => cols.includes(c.key)).map((c) => ({
              key: c.key,
              label: c.label,
              align: 'right',
              width: 78,
              render: (r) =>
                c.diverging ? (
                  <span style={{ color: epaColor(r[c.key], c.invert) }}>{c.fmt(r[c.key])}</span>
                ) : (
                  c.fmt(r[c.key])
                ),
            })),
          ]}
        />
      </Card>
    </>
  );
}

function PlayerExplorer({ db }) {
  const all = useMemo(() => playerRows(), []);
  const [view, setView] = useState('passing');
  const [conf, setConf] = useState('all');
  const [cls, setCls] = useState('all');
  const [q, setQ] = useState('');
  const cfg = PLAYER_VIEWS[view];
  const [min, setMin] = useState(cfg.minDefault);

  const rows = useMemo(
    () =>
      all
        .filter(cfg.qualify)
        .filter((p) => p[cfg.minKey] >= min)
        .filter((p) => (conf === 'all' ? true : p.conferenceId === conf))
        .filter((p) => (cls === 'all' ? true : p.cls === cls))
        .filter((p) => (q.trim() ? p.name.toLowerCase().includes(q.trim().toLowerCase()) : true)),
    [all, cfg, min, conf, cls, q]
  );

  const changeView = (v) => {
    setView(v);
    setMin(PLAYER_VIEWS[v].minDefault);
  };

  return (
    <>
      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            value={view}
            onChange={changeView}
            options={Object.entries(PLAYER_VIEWS).map(([k, v]) => ({ value: k, label: v.label }))}
          />
          <div className="flex items-center gap-2 bg-raised border border-grid rounded px-2 py-1.5 min-w-[170px]">
            <Search size={13} className="text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter players…"
              className="bg-transparent text-xs text-ink placeholder:text-ink-3 focus:outline-none w-full"
            />
          </div>
          <Select
            label="Conf"
            value={conf}
            onChange={setConf}
            options={[{ value: 'all', label: 'All' }, ...db.conferences.map((c) => ({ value: c.id, label: c.short }))]}
          />
          <Select
            label="Class"
            value={cls}
            onChange={setCls}
            options={[
              { value: 'all', label: 'All' },
              { value: 'Fr.', label: 'Freshman' },
              { value: 'So.', label: 'Sophomore' },
              { value: 'Jr.', label: 'Junior' },
              { value: 'Sr.', label: 'Senior' },
            ]}
          />
          <div className="w-44">
            <Slider
              label={`Min ${cfg.minKey}`}
              min={0}
              max={cfg.minMax}
              value={min}
              onChange={setMin}
              format={(v) => v.toFixed(0)}
            />
          </div>
          <span className="text-2xs text-ink-3 ml-auto tnum">{rows.length} players</span>
        </div>
      </Card>

      <Card bodyClass="p-0">
        <DataTable
          dense
          maxHeight={680}
          rows={rows}
          rowKey={(r) => r.id}
          initialSort={cfg.sort}
          columns={[
            {
              key: 'name', label: 'Player',
              render: (p) => (
                <Link to={`/player/${p.id}`} className="flex items-center gap-2 min-w-0 group">
                  <TeamMark team={p.team} size={17} />
                  <span className="text-[13px] text-ink group-hover:text-s1 truncate">{p.name}</span>
                </Link>
              ),
            },
            { key: 'pos', label: 'Pos', width: 46, render: (p) => <span className="text-2xs text-ink-2">{p.pos}</span> },
            { key: 'cls', label: 'Cl', width: 42, render: (p) => <span className="text-2xs text-ink-3">{p.cls}</span> },
            { key: 'teamAbbr', label: 'Team', width: 64, render: (p) => <span className="text-2xs text-ink-3">{p.teamAbbr}</span> },
            { key: 'games', label: 'G', align: 'right', width: 38 },
            ...cfg.columns.map((c) => ({
              key: c.key,
              label: c.label,
              align: 'right',
              width: 74,
              render: (p) =>
                c.diverging ? (
                  <span style={{ color: epaColor(p[c.key]) }}>{c.fmt(p[c.key])}</span>
                ) : (
                  c.fmt(p[c.key])
                ),
            })),
          ]}
        />
      </Card>
    </>
  );
}
