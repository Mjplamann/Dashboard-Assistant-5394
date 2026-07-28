import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { playerRows } from '../data/views.js';
import { Card, DataTable, StatTile, TeamMark, TeamLink, Pill, Segmented, Select, fmt } from '../components/ui.jsx';

const POSITIONS = ['All', 'QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'DB'];

export default function Portal() {
  const { W } = useData();
  const db = W.getDb();
  const statsById = useMemo(() => new Map(playerRows().map((p) => [p.id, p])), []);

  const [status, setStatus] = useState('All');
  const [pos, setPos] = useState('All');
  const [conf, setConf] = useState('all');
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    return db.transfers
      .map((t) => {
        const from = db.teamById.get(t.fromTeamId);
        const to = t.toTeamId ? db.teamById.get(t.toTeamId) : null;
        const s = statsById.get(t.playerId);
        return {
          ...t,
          from,
          to,
          stats: s,
          production: s ? productionSummary(s, t.player.pos) : 'No recorded snaps',
          productionValue: s ? s.passYards + s.rushYards + s.recYards + s.tackles * 8 : 0,
        };
      })
      .filter((t) => (status === 'All' ? true : t.status === status))
      .filter((t) => (pos === 'All' ? true : t.player.pos === pos))
      .filter((t) => (conf === 'all' ? true : t.from.conferenceId === conf || t.to?.conferenceId === conf))
      .filter((t) => {
        const term = q.trim().toLowerCase();
        if (!term) return true;
        return (
          t.player.name.toLowerCase().includes(term) ||
          t.from.name.toLowerCase().includes(term) ||
          (t.to?.name.toLowerCase().includes(term) ?? false)
        );
      });
  }, [db, status, pos, conf, q, statsById]);

  const committed = db.transfers.filter((t) => t.status === 'Committed').length;
  const available = db.transfers.filter((t) => t.status === 'Entered').length;

  // Which programs are net importers of production?
  const netFlow = useMemo(() => {
    const m = new Map();
    for (const t of db.transfers) {
      if (t.status !== 'Committed' || !t.toTeamId) continue;
      m.set(t.toTeamId, (m.get(t.toTeamId) ?? 0) + 1);
      m.set(t.fromTeamId, (m.get(t.fromTeamId) ?? 0) - 1);
    }
    return [...m.entries()]
      .map(([teamId, net]) => ({ teamId, team: db.teamById.get(teamId), net }))
      .sort((a, b) => b.net - a.net);
  }, [db]);

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Transfer portal tracker</h1>
        <p className="text-xs text-ink-3 mt-0.5 max-w-2xl">
          Every entrant, with their production at their previous school carried across to the new one.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="In the portal" value={db.transfers.length} sub="this cycle" />
        <StatTile label="Committed" value={committed} />
        <StatTile label="Still available" value={available} />
        <StatTile label="Biggest net gain" value={netFlow[0]?.team.abbr ?? '—'} sub={`+${netFlow[0]?.net ?? 0} players`} />
      </div>

      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-raised border border-grid rounded px-2 py-1.5 min-w-[200px] flex-1 max-w-xs">
            <Search size={13} className="text-ink-3 shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Player or school…"
              className="bg-transparent text-xs text-ink placeholder:text-ink-3 focus:outline-none w-full"
            />
          </div>
          <Segmented
            value={status}
            onChange={setStatus}
            options={[
              { value: 'All', label: 'All' },
              { value: 'Entered', label: 'Available' },
              { value: 'Committed', label: 'Committed' },
              { value: 'Withdrawn', label: 'Withdrawn' },
            ]}
          />
          <Segmented value={pos} onChange={setPos} options={POSITIONS.map((p) => ({ value: p, label: p }))} />
          <Select
            label="Conference"
            value={conf}
            onChange={setConf}
            options={[{ value: 'all', label: 'All conferences' }, ...db.conferences.map((c) => ({ value: c.id, label: c.short }))]}
          />
          <span className="text-2xs text-ink-3 ml-auto tnum">{rows.length} entries</span>
        </div>
      </Card>

      <div className="grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] gap-4">
        <Card bodyClass="p-0">
          <DataTable
            dense
            maxHeight={640}
            rows={rows}
            rowKey={(r) => r.id}
            initialSort="productionValue"
            columns={[
              {
                key: 'player', label: 'Player', value: (r) => r.player.name,
                render: (r) => (
                  <Link to={`/player/${r.playerId}`} className="group min-w-0 block">
                    <span className="text-[13px] text-ink group-hover:text-s1">{r.player.name}</span>
                    <span className="ml-1.5 text-2xs text-ink-3">
                      {r.player.pos} · {r.player.class}
                    </span>
                  </Link>
                ),
              },
              {
                key: 'move', label: 'Move', sortable: false,
                render: (r) => (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="flex items-center gap-1 min-w-0">
                      <TeamMark team={r.from} size={15} />
                      <span className="text-2xs text-ink-2 truncate">{r.from.abbr}</span>
                    </span>
                    <ArrowRight size={11} className="text-ink-3 shrink-0" />
                    {r.to ? (
                      <span className="flex items-center gap-1 min-w-0">
                        <TeamMark team={r.to} size={15} />
                        <span className="text-2xs text-ink-2 truncate">{r.to.abbr}</span>
                      </span>
                    ) : (
                      <span className="text-2xs text-ink-3">undecided</span>
                    )}
                  </div>
                ),
              },
              {
                key: 'status', label: 'Status', width: 92, align: 'center',
                render: (r) => (
                  <Pill tone={r.status === 'Committed' ? 'good' : r.status === 'Entered' ? 'info' : 'neutral'}>
                    {r.status}
                  </Pill>
                ),
              },
              {
                key: 'productionValue', label: 'Production at previous school',
                render: (r) => <span className="text-2xs text-ink-2">{r.production}</span>,
              },
            ]}
          />
        </Card>

        <Card title="Net roster flow" subtitle="Commitments in minus departures out" bodyClass="p-0">
          <DataTable
            dense
            maxHeight={640}
            rows={netFlow.filter((f) => f.net !== 0)}
            rowKey={(r) => r.teamId}
            initialSort="net"
            columns={[
              { key: 'name', label: 'Team', value: (r) => r.team.name, render: (r) => <TeamLink team={r.team} size={17} showConf /> },
              {
                key: 'net', label: 'Net', align: 'right', width: 54,
                render: (r) => (
                  <span className={r.net > 0 ? 'text-good' : 'text-critical'}>{fmt.signed(r.net, 0)}</span>
                ),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

function productionSummary(s, pos) {
  if (pos === 'QB' && s.passAtt) return `${s.passYards} pass yds, ${s.passTd} TD, ${s.passInt} INT`;
  if (['RB'].includes(pos) && s.rushAtt) return `${s.rushAtt} car, ${s.rushYards} yds, ${s.rushTd} TD`;
  if (['WR', 'TE'].includes(pos) && s.targets) return `${s.rec} rec, ${s.recYards} yds, ${s.recTd} TD`;
  if (['DL', 'LB', 'DB'].includes(pos) && s.tackles) return `${s.tackles} tackles, ${s.sacks} sacks, ${s.ints} INT`;
  const bits = [];
  if (s.rushYards) bits.push(`${s.rushYards} rush yds`);
  if (s.recYards) bits.push(`${s.recYards} rec yds`);
  if (s.tackles) bits.push(`${s.tackles} tackles`);
  return bits.join(', ') || 'Limited action';
}
