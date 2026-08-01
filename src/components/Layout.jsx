import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Activity, BarChart3, Home, Trophy, Users, ArrowLeftRight, Search, Radio, BookOpen, X,
} from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { TeamMark, LiveBadge, fmt } from './ui.jsx';
import SeasonControl from './SeasonControl.jsx';

const NAV = [
  { to: '/', label: 'Overview', icon: Home, end: true },
  { to: '/live', label: 'Live', icon: Radio },
  { to: '/conferences', label: 'Conferences', icon: BarChart3 },
  { to: '/stats', label: 'Stat Explorer', icon: Activity },
  { to: '/playoffs', label: 'Playoff Sandbox', icon: Trophy },
  { to: '/portal', label: 'Transfer Portal', icon: ArrowLeftRight },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/methodology', label: 'Methodology', icon: BookOpen },
];

export default function Layout({ children }) {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-full flex bg-plane">
      <aside className="hidden md:flex w-[186px] shrink-0 flex-col border-r border-grid bg-surface/40 sticky top-0 h-screen">
        <Link to="/" className="flex items-center gap-2.5 px-4 h-14 border-b border-grid">
          <div className="h-7 w-7 rounded bg-s1 grid place-items-center text-sm font-bold">D3</div>
          <div>
            <div className="text-[13px] font-semibold leading-tight tracking-tight">Gridiron D3</div>
            <div className="text-[10px] text-ink-3 leading-tight">Football Analytics</div>
          </div>
        </Link>

        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-1.5 rounded text-[13px] transition-colors ${
                  isActive ? 'bg-s1/15 text-s1 font-medium' : 'text-ink-2 hover:text-ink hover:bg-raised'
                }`
              }
            >
              <n.icon size={15} strokeWidth={1.8} />
              {n.label}
            </NavLink>
          ))}
        </nav>

        <SeasonControl />

        <div className="p-3 border-t border-grid">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded bg-raised border border-grid text-2xs text-ink-3 hover:border-line transition-colors"
          >
            <Search size={13} />
            Search
            <kbd className="ml-auto text-[10px] px-1 py-0.5 rounded bg-overlay border border-line">⌘K</kbd>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar onSearch={() => setSearchOpen(true)} />
        <main className="flex-1 min-w-0">{children}</main>
        <Footer />
      </div>

      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Top bar with the live score ticker
 * ------------------------------------------------------------------ */

function TopBar({ onSearch }) {
  const { W, now } = useData();
  const db = W.getDb();

  const ticker = useMemo(() => {
    const week = W.gamesByWeek(W.currentWeek());
    return week
      .map((g) => {
        const st = W.liveState(g, now);
        return { g, st };
      })
      .sort((a, b) => {
        const rank = (s) => (s.status === 'live' ? 0 : s.status === 'final' ? 1 : 2);
        return rank(a.st) - rank(b.st);
      })
      .slice(0, 14);
  }, [W, now]);

  const liveCount = ticker.filter((t) => t.st.status === 'live').length;

  return (
    <header className="h-14 shrink-0 border-b border-grid bg-surface/60 backdrop-blur sticky top-0 z-30 flex items-center">
      <div className="md:hidden flex items-center gap-2 px-3">
        <div className="h-6 w-6 rounded bg-s1 grid place-items-center text-2xs font-bold">D3</div>
      </div>

      {/*
        Real school names sit next to entirely generated results, so the
        disclosure has to be visible on every page — not only on Methodology.
        Anyone who opens a link to this site should learn what the data is
        without having to go looking for it.
      */}
      <Link
        to="/methodology"
        title="Scores, players and statistics on this site are generated, not real results. Click for details."
        className="flex items-center gap-1.5 px-3 shrink-0 border-r border-grid h-full hover:bg-raised transition-colors"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-warn shrink-0" />
        <span className="text-2xs font-medium text-warn whitespace-nowrap">Simulated data</span>
      </Link>

      <div className="hidden sm:flex items-center gap-2.5 px-3 shrink-0 border-r border-grid h-full">
        {liveCount > 0 && <LiveBadge />}
        <SeasonControl compact />
      </div>

      <div className="flex-1 min-w-0 overflow-x-auto">
        <div className="flex items-stretch h-14">
          {ticker.map(({ g, st }) => (
            <TickerGame key={g.id} game={g} state={st} db={db} now={now} W={W} />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onSearch}
        className="md:hidden px-3 text-ink-3 hover:text-ink"
        aria-label="Search"
      >
        <Search size={16} />
      </button>
    </header>
  );
}

function TickerGame({ game, state, db, now, W }) {
  const home = db.teamById.get(game.homeId);
  const away = db.teamById.get(game.awayId);
  const view = state.status === 'scheduled' ? null : W.liveGameView(game.id, now);
  const score = view?.parsed?.finalScore;

  return (
    <Link
      to={`/game/${game.id}`}
      className="flex flex-col justify-center gap-0.5 px-3 border-r border-grid hover:bg-raised transition-colors shrink-0 min-w-[124px]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-2xs text-ink-2 font-medium">{away.abbr}</span>
        <span className="text-2xs tnum text-ink">{score ? score.away : '—'}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-2xs text-ink-2 font-medium">{home.abbr}</span>
        <span className="text-2xs tnum text-ink">{score ? score.home : '—'}</span>
      </div>
      <div className="text-[9px] uppercase tracking-wide">
        {state.status === 'live' ? (
          <span className="text-critical flex items-center gap-1">
            <span className="live-dot h-1 w-1 rounded-full bg-critical inline-block" />
            {liveClockLabel(view)}
          </span>
        ) : state.status === 'final' ? (
          <span className="text-ink-3">Final</span>
        ) : state.startsInMin > 0 && state.startsInMin < 10080 ? (
          <span className="text-ink-3">in {fmt.n(state.startsInMin)}m</span>
        ) : (
          <span className="text-ink-3">Wk {game.week}</span>
        )}
      </div>
    </Link>
  );
}

function liveClockLabel(view) {
  const plays = view?.parsed?.plays;
  if (!plays?.length) return 'Pregame';
  const last = plays[plays.length - 1];
  const q = last.quarter > 4 ? `OT${last.quarter - 4}` : `Q${last.quarter}`;
  return `${q} ${fmt.clock(last.quarterClock)}`;
}

/* ------------------------------------------------------------------ *
 * Search palette
 * ------------------------------------------------------------------ */

function SearchPalette({ onClose }) {
  const { W } = useData();
  const db = W.getDb();
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return { teams: [], players: [] };
    const teams = db.teams
      .filter((t) => t.name.toLowerCase().includes(term) || t.abbr.toLowerCase().includes(term) || t.conference.toLowerCase().includes(term))
      .slice(0, 6);
    const players = db.players
      .filter((p) => p.name.toLowerCase().includes(term))
      .slice(0, 8);
    return { teams, players };
  }, [q, db]);

  const go = (to) => {
    nav(to);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-plane/80 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-surface border border-line rounded-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 h-12 border-b border-grid">
          <Search size={15} className="text-ink-3 shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search teams, players, conferences…"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
          />
          <button type="button" onClick={onClose} className="text-ink-3 hover:text-ink" aria-label="Close search">
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-1.5">
          {q.trim().length < 2 && (
            <p className="px-2.5 py-6 text-center text-xs text-ink-3">
              Type at least two characters.
            </p>
          )}
          {results.teams.length > 0 && (
            <>
              <div className="px-2.5 pt-2 pb-1 text-2xs uppercase tracking-wide text-ink-3">Teams</div>
              {results.teams.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(`/team/${t.id}`)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded hover:bg-raised text-left"
                >
                  <TeamMark team={t} size={20} />
                  <span className="text-[13px] text-ink flex-1 truncate">{t.name}</span>
                  <span className="text-2xs text-ink-3">{t.conference}</span>
                </button>
              ))}
            </>
          )}
          {results.players.length > 0 && (
            <>
              <div className="px-2.5 pt-2 pb-1 text-2xs uppercase tracking-wide text-ink-3">Players</div>
              {results.players.map((p) => {
                const team = db.teamById.get(p.teamId);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => go(`/player/${p.id}`)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded hover:bg-raised text-left"
                  >
                    <TeamMark team={team} size={20} />
                    <span className="text-[13px] text-ink flex-1 truncate">{p.name}</span>
                    <span className="text-2xs text-ink-3">
                      {p.pos} · {team.abbr} · {p.class}
                    </span>
                  </button>
                );
              })}
            </>
          )}
          {q.trim().length >= 2 && !results.teams.length && !results.players.length && (
            <p className="px-2.5 py-6 text-center text-xs text-ink-3">No matches.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Footer() {
  const { W, buildMs } = useData();
  const db = W.getDb();
  return (
    <footer className="border-t border-grid px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink-3">
      <span>
        {db.teams.length} teams · {db.players.length.toLocaleString()} players · {db.games.length} games
      </span>
      <span>Warehouse built in {fmt.n(buildMs)} ms</span>
      <Link to="/methodology" className="text-s1 hover:underline ml-auto">
        Data sources &amp; model methodology
      </Link>
    </footer>
  );
}
