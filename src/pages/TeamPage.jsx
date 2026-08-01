import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../data/DataContext.jsx';
import { teamRows, rankBy } from '../data/views.js';
import { teamRates } from '../engine/stats.js';
import { Card, DataTable, StatTile, TeamMark, TeamLink, Pill, Segmented, fmt, epaColor, MiniBar, Empty } from '../components/ui.jsx';
import { DivergingBars } from '../components/charts.jsx';
import { formatHeight } from '../engine/roster.js';

const PROFILE_METRICS = [
  { key: 'epaPerPlay', label: 'EPA / play', fmt: (v) => fmt.signed(v, 3) },
  { key: 'successRate', label: 'Success rate', fmt: (v) => fmt.pct(v) },
  { key: 'epaPerPass', label: 'EPA / dropback', fmt: (v) => fmt.signed(v, 3) },
  { key: 'epaPerRush', label: 'EPA / rush', fmt: (v) => fmt.signed(v, 3) },
  { key: 'explosiveRate', label: 'Explosive rate', fmt: (v) => fmt.pct(v) },
  { key: 'thirdDownRate', label: 'Third down', fmt: (v) => fmt.pct(v) },
  { key: 'redZoneTdRate', label: 'Red-zone TD rate', fmt: (v) => fmt.pct(v) },
  { key: 'epaAllowedPerPlay', label: 'EPA / play allowed', fmt: (v) => fmt.signed(v, 3), invert: true },
  { key: 'successRateAllowed', label: 'Success rate allowed', fmt: (v) => fmt.pct(v), invert: true },
  { key: 'explosiveRateAllowed', label: 'Explosive rate allowed', fmt: (v) => fmt.pct(v), invert: true },
  { key: 'avgStartYtg', label: 'Avg. drive start', fmt: (v) => fmt.n(v, 1), invert: true },
  { key: 'turnoverMargin', label: 'Turnover margin', fmt: (v) => fmt.signed(v, 0) },
];

export default function TeamPage() {
  const { teamId } = useParams();
  const { W, now } = useData();
  const db = W.getDb();
  const team = db.teamById.get(teamId);
  const rows = useMemo(() => teamRows(now), [now]);
  const row = rows.find((r) => r.id === teamId);
  const [rosterTab, setRosterTab] = useState('offense');

  const ranks = useMemo(() => {
    const m = {};
    for (const met of PROFILE_METRICS) m[met.key] = rankBy(rows, met.key, !!met.invert);
    return m;
  }, [rows]);

  const schedule = useMemo(() => W.teamSchedule(teamId), [W, teamId]);
  const roster = useMemo(() => W.rosterWithStats(teamId), [W, teamId]);

  const gameEpa = useMemo(() => {
    const out = [];
    for (const s of schedule) {
      const res = db.gameResult.get(s.game.id);
      if (!res) continue;
      const own = res.teamStats[teamId];
      const rates = teamRates(own);
      out.push({
        week: `W${s.game.week}`,
        opp: db.teamById.get(s.opponentId).abbr,
        oppFull: db.teamById.get(s.opponentId).name,
        epaPerPlay: rates.epaPerPlay,
        points: s.points,
        oppPoints: s.oppPoints,
        result: s.result > 0 ? 'W' : s.result < 0 ? 'L' : 'T',
        home: s.isHome,
      });
    }
    return out;
  }, [schedule, db, teamId]);

  if (!team || !row) return <Empty>Team not found.</Empty>;

  const conf = db.conferences.find((c) => c.id === team.conferenceId);

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <div className="flex flex-wrap items-center gap-4">
        <TeamMark team={team} size={52} />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">{team.name}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <Link to={`/conferences/${conf.id}`} className="text-xs text-s1 hover:underline">
              {conf.name}
            </Link>
            <span className="text-xs text-ink-3">·</span>
            <span className="text-xs text-ink-2 tnum">
              {row.record} overall, {row.confWins}-{row.confLosses} conference
            </span>
            <Pill tone={row.npiRank <= 40 ? 'good' : 'neutral'}>
              NPI #{row.npiRank}
            </Pill>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatTile label="NPI (model)" value={fmt.n(row.npi, 2)} rank={row.npiRank} sub="of 110" />
        <StatTile label="Points / game" value={fmt.n(row.ppg, 1)} rank={rankBy(rows, 'ppg').get(teamId)} />
        <StatTile label="Points allowed" value={fmt.n(row.papg, 1)} rank={rankBy(rows, 'papg', true).get(teamId)} />
        <StatTile
          label="Net EPA / play" value={fmt.signed(row.netEpa)}
          tone={row.netEpa > 0 ? 'good' : 'bad'} rank={rankBy(rows, 'netEpa').get(teamId)}
        />
        <StatTile label="Strength of schedule" value={fmt.n(row.sos, 2)} rank={rankBy(rows, 'sos').get(teamId)} />
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        <Card title="Results" subtitle="Every game, with the team's EPA per play that day" bodyClass="p-0">
          <DataTable
            dense
            rows={schedule}
            rowKey={(s) => s.game.id}
            initialSort="week"
            initialDir="asc"
            columns={[
              { key: 'week', label: 'Wk', align: 'right', width: 34, value: (s) => s.game.week, render: (s) => s.game.week },
              {
                key: 'opp', label: 'Opponent', value: (s) => db.teamById.get(s.opponentId).name,
                render: (s) => (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-2xs text-ink-3 w-4 shrink-0">{s.isHome ? 'vs' : '@'}</span>
                    <TeamLink team={db.teamById.get(s.opponentId)} size={16} />
                  </div>
                ),
              },
              {
                key: 'result', label: 'Result', align: 'right', width: 84, value: (s) => s.result ?? -999,
                render: (s) =>
                  s.points == null ? (
                    <span className="text-ink-3 text-2xs">{s.game.week === W.liveWeek() ? 'Live' : 'Scheduled'}</span>
                  ) : (
                    <span className={s.result > 0 ? 'text-good' : s.result < 0 ? 'text-critical' : 'text-ink-2'}>
                      {s.result > 0 ? 'W' : s.result < 0 ? 'L' : 'T'} {s.points}-{s.oppPoints}
                    </span>
                  ),
              },
              {
                key: 'link', label: '', align: 'right', width: 40, sortable: false,
                render: (s) => (
                  <Link to={`/game/${s.game.id}`} className="text-2xs text-s1 hover:underline">
                    {s.points == null && s.game.week !== W.liveWeek() ? '' : 'Box'}
                  </Link>
                ),
              },
            ]}
          />
        </Card>

        <Card title="Game-by-game offensive EPA per play" subtitle="Blue is above break-even, red below">
          {gameEpa.length ? (
            <DivergingBars
              data={gameEpa}
              xKey="week"
              yKey="epaPerPlay"
              height={300}
              tooltipTitle={(p) => `${p.home ? 'vs' : '@'} ${p.oppFull}`}
              tooltipRows={(p) => [
                ['Result', `${p.result} ${p.points}-${p.oppPoints}`],
                ['EPA / play', fmt.signed(p.epaPerPlay, 3)],
              ]}
              yLabel="EPA / play"
            />
          ) : (
            <Empty>No completed games yet.</Empty>
          )}
        </Card>
      </div>

      <Card title="Efficiency profile" subtitle="National rank among 110 teams for each metric">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
          {PROFILE_METRICS.map((m) => {
            const rank = ranks[m.key].get(teamId);
            const pct = 1 - (rank - 1) / (rows.length - 1);
            return (
              <div key={m.key} className="flex items-center gap-3">
                <span className="text-xs text-ink-2 w-[132px] shrink-0">{m.label}</span>
                <MiniBar value={pct} max={1} width={72} color={pct > 0.5 ? 'var(--div-pos)' : 'var(--div-neg)'} />
                <span className="text-xs tnum text-ink w-14 text-right">{m.fmt(row[m.key])}</span>
                <span className="text-2xs tnum text-ink-3 w-9 text-right">#{rank}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title="Roster"
        subtitle="Season production for every player who has recorded a snap"
        bodyClass="p-0"
        right={
          <Segmented
            value={rosterTab}
            onChange={setRosterTab}
            options={[
              { value: 'offense', label: 'Offense' },
              { value: 'defense', label: 'Defense' },
              { value: 'special', label: 'Special' },
            ]}
          />
        }
      >
        <RosterTable roster={roster} tab={rosterTab} />
      </Card>
    </div>
  );
}

function RosterTable({ roster, tab }) {
  const groups = {
    offense: ['QB', 'RB', 'WR', 'TE', 'OL'],
    defense: ['DL', 'LB', 'DB'],
    special: ['K', 'P'],
  };
  const rows = roster.filter((p) => groups[tab].includes(p.pos));

  const statCols = {
    offense: [
      { key: 'pass', label: 'Passing', align: 'right', sortable: false, render: (p) => (p.stats?.passAtt ? `${p.stats.passComp}/${p.stats.passAtt}, ${p.stats.passYards} yd, ${p.stats.passTd} TD` : '—') },
      { key: 'rush', label: 'Rushing', align: 'right', sortable: false, render: (p) => (p.stats?.rushAtt ? `${p.stats.rushAtt}-${p.stats.rushYards}, ${p.stats.rushTd} TD` : '—') },
      { key: 'rec', label: 'Receiving', align: 'right', sortable: false, render: (p) => (p.stats?.targets ? `${p.stats.rec}-${p.stats.recYards}, ${p.stats.recTd} TD` : '—') },
      {
        key: 'epa', label: 'EPA', align: 'right', width: 60,
        value: (p) => (p.stats ? p.stats.passEpa + p.stats.rushEpa + p.stats.recEpa : -999),
        render: (p) => {
          if (!p.stats) return '—';
          const v = p.stats.passEpa + p.stats.rushEpa + p.stats.recEpa;
          return <span style={{ color: epaColor(v) }}>{fmt.signed(v, 1)}</span>;
        },
      },
    ],
    defense: [
      { key: 'tackles', label: 'Tack', align: 'right', width: 54, value: (p) => p.stats?.tackles ?? -1, render: (p) => p.stats?.tackles ?? '—' },
      { key: 'sacks', label: 'Sacks', align: 'right', width: 54, value: (p) => p.stats?.sacks ?? -1, render: (p) => p.stats?.sacks ?? '—' },
      { key: 'ints', label: 'INT', align: 'right', width: 48, value: (p) => p.stats?.ints ?? -1, render: (p) => p.stats?.ints ?? '—' },
      { key: 'ff', label: 'FF', align: 'right', width: 44, value: (p) => p.stats?.forcedFumbles ?? -1, render: (p) => p.stats?.forcedFumbles ?? '—' },
    ],
    special: [
      { key: 'fg', label: 'FG', align: 'right', sortable: false, render: (p) => (p.stats?.fga ? `${p.stats.fgm}/${p.stats.fga}, long ${p.stats.fgLong}` : '—') },
      { key: 'xp', label: 'XP', align: 'right', sortable: false, render: (p) => (p.stats?.xpa ? `${p.stats.xpm}/${p.stats.xpa}` : '—') },
      { key: 'punt', label: 'Punting', align: 'right', sortable: false, render: (p) => (p.stats?.punts ? `${p.stats.punts} for ${fmt.n(p.stats.puntAvg, 1)} avg` : '—') },
    ],
  };

  return (
    <DataTable
      dense
      maxHeight={460}
      rows={rows}
      rowKey={(p) => p.id}
      initialSort="pos"
      initialDir="asc"
      columns={[
        { key: 'number', label: '#', align: 'right', width: 34, render: (p) => <span className="text-ink-3">{p.number}</span> },
        {
          key: 'name', label: 'Player',
          render: (p) => (
            <Link to={`/player/${p.id}`} className="text-[13px] text-ink hover:text-s1">
              {p.name}
            </Link>
          ),
        },
        { key: 'pos', label: 'Pos', width: 46, render: (p) => <span className="text-2xs text-ink-2">{p.pos}</span> },
        { key: 'class', label: 'Cl', width: 42, render: (p) => <span className="text-2xs text-ink-3">{p.class}</span> },
        { key: 'ht', label: 'Ht/Wt', width: 72, sortable: false, render: (p) => <span className="text-2xs text-ink-3">{formatHeight(p.heightIn)} / {p.weight}</span> },
        ...statCols[tab],
      ]}
    />
  );
}
