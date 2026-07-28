import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { teamRows } from '../data/views.js';
import { Card, DataTable, TeamLink, Select, fmt, epaColor } from '../components/ui.jsx';

export default function Teams() {
  const { W, now } = useData();
  const db = W.getDb();
  const rows = useMemo(() => teamRows(now), [now]);
  const [conf, setConf] = useState('all');
  const [q, setQ] = useState('');

  const filtered = rows
    .filter((r) => (conf === 'all' ? true : r.conferenceId === conf))
    .filter((r) => (q.trim() ? r.name.toLowerCase().includes(q.trim().toLowerCase()) : true));

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">All teams</h1>
        <p className="text-xs text-ink-3 mt-0.5">
          {db.teams.length} programs across {db.conferences.length} conferences.
        </p>
      </div>

      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-raised border border-grid rounded px-2 py-1.5 min-w-[200px]">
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
            options={[{ value: 'all', label: 'All conferences' }, ...db.conferences.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <span className="text-2xs text-ink-3 ml-auto tnum">{filtered.length} teams</span>
        </div>
      </Card>

      <Card bodyClass="p-0">
        <DataTable
          dense
          rows={filtered}
          rowKey={(r) => r.id}
          initialSort="npi"
          columns={[
            { key: 'npiRank', label: '#', align: 'right', width: 40, render: (r) => <span className="text-ink-3">{r.npiRank}</span> },
            { key: 'name', label: 'Team', render: (r) => <TeamLink team={r.team} size={19} /> },
            { key: 'conference', label: 'Conference', width: 92, render: (r) => <span className="text-2xs text-ink-3">{r.conference}</span> },
            { key: 'record', label: 'Overall', align: 'right', width: 62, value: (r) => r.wins - r.losses },
            { key: 'confWins', label: 'Conf', align: 'right', width: 56, render: (r) => `${r.confWins}-${r.confLosses}` },
            { key: 'ppg', label: 'PF/G', align: 'right', width: 56, render: (r) => fmt.n(r.ppg, 1) },
            { key: 'papg', label: 'PA/G', align: 'right', width: 56, render: (r) => fmt.n(r.papg, 1) },
            {
              key: 'netEpa', label: 'Net EPA', align: 'right', width: 70,
              render: (r) => <span style={{ color: epaColor(r.netEpa) }}>{fmt.signed(r.netEpa)}</span>,
            },
            { key: 'npi', label: 'NPI', align: 'right', width: 60, render: (r) => fmt.n(r.npi, 2) },
          ]}
        />
      </Card>
    </div>
  );
}
