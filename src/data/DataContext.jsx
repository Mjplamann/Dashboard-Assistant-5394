import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as W from './warehouse.js';

const Ctx = createContext(null);

/**
 * Builds the warehouse once, then ticks a shared clock so every live view
 * updates from a single timer rather than each component polling.
 */
export function DataProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [buildMs, setBuildMs] = useState(0);
  const [season, setSeasonRaw] = useState(() => W.seasonState());
  const [advancing, setAdvancing] = useState(false);

  useEffect(() => {
    // Yield a frame so the loading state paints before the build blocks.
    const id = setTimeout(() => {
      const t0 = performance.now();
      W.getDb();
      W.teamSeasonStats();
      W.playerSeasonStats();
      W.standings();
      setBuildMs(performance.now() - t0);
      setSeasonRaw(W.seasonState());
      setReady(true);
    }, 40);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, [ready]);

  /**
   * Moving the season re-ingests play-by-play for the affected weeks, which is
   * hundreds of milliseconds of work. Yield a frame first so the button's
   * pending state paints instead of the UI locking up mid-click.
   */
  const setSeason = useMemo(
    () => (partial) => {
      setAdvancing(true);
      setTimeout(() => {
        setSeasonRaw(W.setSeasonProgress(partial));
        setAdvancing(false);
      }, 20);
    },
    []
  );

  const value = useMemo(
    () => ({ ready, now, buildMs, W, season, setSeason, advancing }),
    [ready, now, buildMs, season, setSeason, advancing]
  );

  if (!ready) return <Boot />;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used inside DataProvider');
  return v;
}

const STEPS = [
  'Fetching play-by-play feeds',
  'Parsing SID play logs',
  'Normalizing players and teams',
  'Computing EPA and success rates',
  'Solving NPI ratings',
];

function Boot() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 260);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="h-full flex items-center justify-center bg-plane">
      <div className="w-full max-w-sm px-6">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="h-7 w-7 rounded bg-s1 grid place-items-center text-sm font-bold">D3</div>
          <div className="text-[15px] font-semibold tracking-tight">Gridiron D3</div>
        </div>
        <div className="h-0.5 w-full bg-grid rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-s1 transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <ul className="space-y-1.5">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={`text-xs flex items-center gap-2 ${i <= step ? 'text-ink-2' : 'text-ink-3/40'}`}
            >
              <span className={`h-1 w-1 rounded-full ${i < step ? 'bg-good' : i === step ? 'bg-s1' : 'bg-line'}`} />
              {s}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
