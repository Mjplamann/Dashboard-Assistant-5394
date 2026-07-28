import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Sliders } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { computeNpi, strengthOfSchedule, DEFAULT_PARAMS } from '../engine/npi.js';
import { selectField, projectBracket } from '../engine/bracket.js';
import { Card, DataTable, StatTile, TeamMark, TeamLink, Pill, Slider, fmt, Empty } from '../components/ui.jsx';

export default function Playoffs() {
  const { W, now } = useData();
  const db = W.getDb();

  const [picks, setPicks] = useState({}); // gameId -> winning teamId
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [fieldSize, setFieldSize] = useState(40);
  const [showParams, setShowParams] = useState(false);
  const [weekFilter, setWeekFilter] = useState(W.LIVE_WEEK);

  /** Games still to be decided: the live week's unfinished games plus future weeks. */
  const remaining = useMemo(() => {
    const out = [];
    for (const g of db.games) {
      if (g.week < W.LIVE_WEEK) continue;
      if (g.week === W.LIVE_WEEK && W.liveState(g, now).status === 'final') continue;
      out.push(g);
    }
    return out;
  }, [db, W, now]);

  const baseResults = useMemo(() => W.completedResults(now), [W, now]);

  const hypothetical = useMemo(() => {
    const extra = [];
    for (const g of remaining) {
      const winner = picks[g.id];
      if (!winner) continue;
      // NPI ignores margin of victory, so a nominal 1-0 carries the full result.
      extra.push({
        gameId: g.id,
        homeId: g.homeId,
        awayId: g.awayId,
        homePoints: winner === g.homeId ? 1 : 0,
        awayPoints: winner === g.awayId ? 1 : 0,
        isConference: g.isConference,
        hypothetical: true,
      });
    }
    return extra;
  }, [remaining, picks]);

  const baseline = useMemo(() => buildProjection(db, baseResults, params, fieldSize), [db, baseResults, params, fieldSize]);
  const scenario = useMemo(
    () => buildProjection(db, [...baseResults, ...hypothetical], params, fieldSize),
    [db, baseResults, hypothetical, params, fieldSize]
  );

  const baselineSeed = useMemo(() => new Map(baseline.field.map((f) => [f.teamId, f.seed])), [baseline]);

  const weekGames = remaining.filter((g) => g.week === weekFilter);
  const pickCount = Object.keys(picks).length;

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1500px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Playoff sandbox</h1>
          <p className="text-xs text-ink-3 mt-0.5 max-w-2xl">
            Pick winners for any undecided game. The NPI ratings re-solve and the bracket
            re-seeds immediately — including the knock-on effect on every opponent&apos;s résumé.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowParams((s) => !s)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-grid bg-surface text-2xs text-ink-2 hover:border-line"
          >
            <Sliders size={13} /> Model parameters
          </button>
          <button
            type="button"
            onClick={() => setPicks({})}
            disabled={!pickCount}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-grid bg-surface text-2xs text-ink-2 hover:border-line disabled:opacity-40"
          >
            <RotateCcw size={13} /> Reset {pickCount ? `(${pickCount})` : ''}
          </button>
        </div>
      </div>

      {showParams && (
        <Card title="NPI model parameters" subtitle="The rating is an approximation of the NCAA's published structure. Every constant is tunable here.">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
            <Slider label="Win value" min={5} max={60} value={params.winValue}
              onChange={(v) => setParams((p) => ({ ...p, winValue: v, lossValue: v }))} format={(v) => v.toFixed(0)} />
            <Slider label="Road-game adjustment" min={0} max={6} step={0.2} value={params.homeAdjust}
              onChange={(v) => setParams((p) => ({ ...p, homeAdjust: v }))} format={(v) => `±${v.toFixed(1)}`} />
            <Slider label="Quality-win threshold" min={50} max={75} value={params.qwbThreshold}
              onChange={(v) => setParams((p) => ({ ...p, qwbThreshold: v }))} />
            <Slider label="Quality-win bonus cap" min={0} max={15} step={0.5} value={params.qwbCap}
              onChange={(v) => setParams((p) => ({ ...p, qwbCap: v }))} format={(v) => v.toFixed(1)} />
            <Slider label="Field size" min={16} max={40} step={4} value={fieldSize}
              onChange={setFieldSize} format={(v) => `${v} teams`} />
            <label className="flex items-center gap-2 self-end pb-1">
              <input
                type="checkbox"
                checked={params.dropBadResults}
                onChange={(e) => setParams((p) => ({ ...p, dropBadResults: e.target.checked }))}
                className="accent-s1"
              />
              <span className="text-xs text-ink-2">Drop results that lower the average</span>
            </label>
            <button
              type="button"
              onClick={() => { setParams(DEFAULT_PARAMS); setFieldSize(40); }}
              className="self-end text-2xs text-s1 hover:underline text-left pb-1.5"
            >
              Restore defaults
            </button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Field size" value={scenario.field.length} sub={`${scenario.autoBids.length} auto bids, ${scenario.atLarge.length} at-large`} />
        <StatTile label="Scenarios applied" value={pickCount} sub={pickCount ? 'games decided by you' : 'pick a game below'} />
        <StatTile label="Projected No. 1 seed" value={scenario.field[0]?.team.abbr ?? '—'} sub={scenario.field[0]?.team.name} />
        <StatTile
          label="Seeds changed"
          value={countSeedChanges(baselineSeed, scenario.field)}
          sub={pickCount ? 'vs. no-scenario baseline' : 'apply a scenario to see movement'}
        />
      </div>

      <div className="grid xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4">
        <Card
          title="What if?"
          subtitle="Click a team to give them the win. Click again to clear."
          right={
            <div className="flex gap-1">
              {Array.from(new Set(remaining.map((g) => g.week))).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeekFilter(w)}
                  className={`px-2 py-1 rounded text-2xs font-medium border transition-colors ${
                    w === weekFilter ? 'bg-s1 border-s1 text-white' : 'bg-raised border-grid text-ink-3 hover:text-ink-2'
                  }`}
                >
                  Wk {w}
                </button>
              ))}
            </div>
          }
          bodyClass="p-2"
        >
          <div className="max-h-[560px] overflow-y-auto space-y-1 pr-1">
            {weekGames.map((g) => (
              <MatchupPicker
                key={g.id}
                game={g}
                db={db}
                pick={picks[g.id]}
                npi={scenario.npi}
                onPick={(teamId) =>
                  setPicks((p) => {
                    const next = { ...p };
                    if (next[g.id] === teamId) delete next[g.id];
                    else next[g.id] = teamId;
                    return next;
                  })
                }
              />
            ))}
            {!weekGames.length && <Empty>Every game in this week is already decided.</Empty>}
          </div>
        </Card>

        <Card
          title={`Projected field of ${scenario.field.length}`}
          subtitle="Pool A automatic qualifiers plus at-large selections, seeded by NPI"
          bodyClass="p-0"
        >
          <DataTable
            dense
            maxHeight={560}
            rows={scenario.field}
            rowKey={(r) => r.teamId}
            initialSort="seed"
            initialDir="asc"
            columns={[
              { key: 'seed', label: 'Seed', align: 'right', width: 46, render: (r) => <span className="text-ink-3">{r.seed}</span> },
              {
                key: 'move', label: '', width: 40, sortable: false,
                render: (r) => <SeedDelta from={baselineSeed.get(r.teamId)} to={r.seed} />,
              },
              { key: 'name', label: 'Team', value: (r) => r.team.name, render: (r) => <TeamLink team={r.team} size={18} showConf /> },
              { key: 'record', label: 'Rec', align: 'right', width: 48, value: (r) => r.wins - r.losses, render: (r) => `${r.wins}-${r.losses}` },
              { key: 'npi', label: 'NPI', align: 'right', width: 56, render: (r) => fmt.n(r.npi, 2) },
              {
                key: 'bid', label: 'Bid', width: 60, align: 'center',
                render: (r) => <Pill tone={r.bid === 'A' ? 'good' : 'info'}>{r.bid === 'A' ? 'Auto' : 'At-lg'}</Pill>,
              },
            ]}
          />
        </Card>
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)] gap-4">
        <Card
          title="Bracket projection"
          subtitle={`First round pairs the bottom ${scenario.bracket.firstRound.length * 2} seeds; the top ${scenario.bracket.byes.length} are idle. Advancement shown by NPI order, not simulated.`}
        >
          <Bracket bracket={scenario.bracket} />
        </Card>

        <Card title="First team out" subtitle="Highest-rated teams that missed the field">
          <DataTable
            dense
            rows={scenario.bubble}
            rowKey={(r) => r.teamId}
            initialSort="npi"
            columns={[
              { key: 'missBy', label: '', width: 30, render: (r) => <span className="text-ink-3 text-2xs">{r.missBy}</span> },
              { key: 'name', label: 'Team', value: (r) => r.team.name, render: (r) => <TeamLink team={r.team} size={18} showConf /> },
              { key: 'record', label: 'Rec', align: 'right', width: 48, value: (r) => r.wins - r.losses, render: (r) => `${r.wins}-${r.losses}` },
              { key: 'npi', label: 'NPI', align: 'right', width: 56, render: (r) => fmt.n(r.npi, 2) },
            ]}
          />
        </Card>
      </div>

      <Card title="How selection works here">
        <div className="grid md:grid-cols-3 gap-5 text-xs text-ink-2 leading-relaxed">
          <div>
            <h3 className="text-ink font-medium mb-1.5">Pool A — automatic bids</h3>
            <p>
              Each conference sends its champion. The champion is the team with the best conference
              winning percentage, with NPI breaking ties. That is {db.conferences.length} bids in this
              dataset.
            </p>
          </div>
          <div>
            <h3 className="text-ink font-medium mb-1.5">Pool C — at-large</h3>
            <p>
              Remaining slots go to the highest NPI teams that did not win their league. Teams below
              .500 are excluded, which is why the field can come in under its nominal size.
            </p>
          </div>
          <div>
            <h3 className="text-ink font-medium mb-1.5">Why one pick moves many teams</h3>
            <p>
              NPI is solved iteratively: your rating is built from your opponents&apos; ratings, which are
              built from theirs. Flipping one result changes the résumé of everyone who played either
              team, and everyone who played <em>them</em>.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function buildProjection(db, results, params, fieldSize) {
  const npiMap = computeNpi(db.teams, results, params);
  const npi = new Map();
  for (const [id, rec] of npiMap) npi.set(id, { ...rec, sos: strengthOfSchedule(rec, npiMap) });

  // Conference records recomputed from this exact result set, hypotheticals included.
  const conf = new Map(db.teams.map((t) => [t.id, { teamId: t.id, confWins: 0, confLosses: 0 }]));
  for (const r of results) {
    if (!r.isConference) continue;
    const h = conf.get(r.homeId);
    const a = conf.get(r.awayId);
    if (!h || !a) continue;
    if (r.homePoints > r.awayPoints) {
      h.confWins += 1;
      a.confLosses += 1;
    } else if (r.awayPoints > r.homePoints) {
      a.confWins += 1;
      h.confLosses += 1;
    }
  }

  const sel = selectField(db.teams, npi, [...conf.values()], { fieldSize });
  const bracket = projectBracket(sel.field);
  return { ...sel, npi, bracket };
}

function countSeedChanges(baselineSeed, field) {
  let n = 0;
  for (const f of field) {
    const b = baselineSeed.get(f.teamId);
    if (b == null || b !== f.seed) n += 1;
  }
  return n;
}

function SeedDelta({ from, to }) {
  if (from == null) return <span className="text-good text-2xs" title="New to the field">IN</span>;
  const d = from - to;
  if (d === 0) return <span className="text-ink-3 text-2xs">—</span>;
  return (
    <span className={`text-2xs tnum ${d > 0 ? 'text-good' : 'text-critical'}`} title={`Was seed ${from}`}>
      {d > 0 ? '▲' : '▼'}{Math.abs(d)}
    </span>
  );
}

function PickSide({ team, selected, anyPick, npi, onPick }) {
  return (
    <button
      type="button"
      onClick={() => onPick(team.id)}
      className={`flex-1 flex items-center gap-2 px-2 py-1.5 rounded text-left transition-colors border min-w-0 ${
        selected
          ? 'bg-s1/15 border-s1/50'
          : anyPick
            ? 'bg-transparent border-transparent opacity-45 hover:opacity-80'
            : 'bg-transparent border-transparent hover:bg-raised'
      }`}
      aria-pressed={selected}
    >
      <TeamMark team={team} size={16} />
      <span className="text-2xs text-ink truncate flex-1">{team.name}</span>
      <span className="text-[10px] tnum text-ink-3">{fmt.n(npi.get(team.id)?.npi ?? 0, 1)}</span>
    </button>
  );
}

function MatchupPicker({ game, db, pick, onPick, npi }) {
  const home = db.teamById.get(game.homeId);
  const away = db.teamById.get(game.awayId);
  return (
    <div className={`flex items-center gap-1 rounded border ${pick ? 'border-grid bg-raised/40' : 'border-transparent'}`}>
      <PickSide team={away} selected={pick === away.id} anyPick={!!pick} npi={npi} onPick={onPick} />
      <span className="text-[10px] text-ink-3 shrink-0">at</span>
      <PickSide team={home} selected={pick === home.id} anyPick={!!pick} npi={npi} onPick={onPick} />
    </div>
  );
}

function Bracket({ bracket }) {
  const { byes, firstRound, rounds, champion } = bracket;
  return (
    <div className="space-y-4">
      {firstRound.length > 0 && (
        <div>
          <h3 className="text-2xs uppercase tracking-wide text-ink-3 mb-2">First round</h3>
          <div className="grid sm:grid-cols-2 gap-1.5">
            {firstRound.map((g) => (
              <BracketGame key={`${g.high.teamId}-${g.low.teamId}`} game={g} />
            ))}
          </div>
        </div>
      )}
      <div>
        <h3 className="text-2xs uppercase tracking-wide text-ink-3 mb-2">
          Byes to the second round ({byes.length})
        </h3>
        <div className="flex flex-wrap gap-1">
          {byes.map((b) => (
            <Link
              key={b.teamId}
              to={`/team/${b.teamId}`}
              className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-raised border border-grid hover:border-line"
            >
              <span className="text-[10px] tnum text-ink-3">{b.seed}</span>
              <TeamMark team={b.team} size={14} />
              <span className="text-2xs text-ink-2">{b.team.abbr}</span>
            </Link>
          ))}
        </div>
      </div>
      {rounds.slice(-3).map((r) => (
        <div key={r.name}>
          <h3 className="text-2xs uppercase tracking-wide text-ink-3 mb-2">{r.name}</h3>
          <div className="grid sm:grid-cols-2 gap-1.5">
            {r.games.map((g) => (
              <BracketGame key={`${r.name}-${g.high.teamId}-${g.low.teamId}`} game={g} showWinner />
            ))}
          </div>
        </div>
      ))}
      {champion && (
        <div className="flex items-center gap-2.5 p-3 rounded bg-s1/10 border border-s1/30">
          <TeamMark team={champion.team} size={26} />
          <div>
            <div className="text-2xs text-ink-3">Projected Stagg Bowl winner</div>
            <Link to={`/team/${champion.teamId}`} className="text-[13px] font-medium text-ink hover:text-s1">
              {champion.team.name}
            </Link>
          </div>
          <span className="ml-auto text-2xs tnum text-ink-3">No. {champion.seed} seed</span>
        </div>
      )}
    </div>
  );
}

function BracketSeed({ seed, highlight }) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <span className="text-[10px] tnum text-ink-3 w-5 text-right shrink-0">{seed.seed}</span>
      <TeamMark team={seed.team} size={14} />
      <span className={`text-2xs truncate flex-1 ${highlight ? 'text-ink font-medium' : 'text-ink-2'}`}>
        {seed.team.name}
      </span>
      <span className="text-[10px] tnum text-ink-3 shrink-0">{fmt.n(seed.npi, 1)}</span>
    </div>
  );
}

function BracketGame({ game, showWinner }) {
  const winner = game.winner ?? (game.high.npi >= game.low.npi ? game.high : game.low);
  return (
    <div className="p-1.5 rounded bg-raised border border-grid space-y-1">
      <BracketSeed seed={game.high} highlight={showWinner && game.high.teamId === winner.teamId} />
      <BracketSeed seed={game.low} highlight={showWinner && game.low.teamId === winner.teamId} />
    </div>
  );
}
