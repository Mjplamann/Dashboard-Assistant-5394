import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { logoFor } from '../engine/logos.js';

/* ------------------------------------------------------------------ *
 * Surfaces
 * ------------------------------------------------------------------ */

export function Card({ title, subtitle, right, children, className = '', bodyClass = 'p-4' }) {
  return (
    <section className={`bg-surface border border-grid rounded-card ${className}`}>
      {(title || right) && (
        <header className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold tracking-tight text-ink">{title}</h2>}
            {subtitle && <p className="text-2xs text-ink-3 mt-0.5">{subtitle}</p>}
          </div>
          {right && <div className="shrink-0">{right}</div>}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function StatTile({ label, value, unit, sub, tone = 'default', rank }) {
  const toneClass =
    tone === 'good' ? 'text-good' : tone === 'bad' ? 'text-critical' : 'text-ink';
  return (
    <div className="bg-surface border border-grid rounded-card px-3.5 py-3">
      <div className="text-2xs uppercase tracking-wide text-ink-3 mb-1.5">{label}</div>
      <div className="flex items-baseline gap-1">
        <span className={`text-[22px] leading-none font-semibold tnum ${toneClass}`}>{value}</span>
        {unit && <span className="text-xs text-ink-3">{unit}</span>}
      </div>
      {(sub || rank != null) && (
        <div className="mt-1.5 text-2xs text-ink-3 flex items-center gap-1.5">
          {rank != null && <span className="text-ink-2 tnum">#{rank}</span>}
          {sub && <span>{sub}</span>}
        </div>
      )}
    </div>
  );
}

export function Pill({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-overlay text-ink-2 border-line',
    live: 'bg-critical/15 text-critical border-critical/40',
    good: 'bg-good/15 text-good border-good/40',
    info: 'bg-s1/15 text-s1 border-s1/40',
    warn: 'bg-warn/15 text-warn border-warn/40',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-2xs font-medium ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function LiveBadge() {
  return (
    <Pill tone="live">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-critical" />
      LIVE
    </Pill>
  );
}

/* ------------------------------------------------------------------ *
 * Team identity
 *
 * Team colors are decorative identity chips only — they are never used as a
 * data encoding in a chart. Charts use the validated series slots.
 * ------------------------------------------------------------------ */

/**
 * A team's real logo, served from the NCAA's own CDN.
 *
 * Falls back to a monogram chip whenever the mark is unavailable — an
 * unresolved slug, a CDN outage, or an offline viewer. A broken-image icon is
 * never shown. Marks are decorative here: the team's name or abbreviation is
 * always rendered as text beside them, so the image carries no unique
 * information and is hidden from assistive technology.
 *
 * Failures are remembered per slug for the session, so a missing logo is
 * requested once rather than on every row of a 110-row table.
 */
const failedLogos = new Set();

export function TeamMark({ team, size = 22 }) {
  const [failed, setFailed] = useState(() => (team ? failedLogos.has(team.id) : false));
  if (!team) return null;

  const logo = logoFor(team.id);
  const glyph = team.abbr.slice(0, 3);
  // Longer monograms need a smaller glyph to stay inside the chip.
  const scale = glyph.length >= 3 ? 0.34 : glyph.length === 2 ? 0.44 : 0.52;

  if (logo?.url && !failed) {
    return (
      <span
        className="inline-grid place-items-center rounded shrink-0 overflow-hidden bg-[#f4f5f7]"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <img
          src={logo.url}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => {
            failedLogos.add(team.id);
            setFailed(true);
          }}
          style={{ width: size * 0.84, height: size * 0.84, objectFit: 'contain' }}
        />
      </span>
    );
  }

  return (
    <span
      className="inline-grid place-items-center rounded shrink-0 font-bold text-plane overflow-hidden leading-none tracking-tight"
      style={{ width: size, height: size, background: team.color, fontSize: Math.max(7, size * scale) }}
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
}

export function TeamLink({ team, size = 22, showConf = false, className = '', truncate = true }) {
  if (!team) return <span className="text-ink-3">—</span>;
  return (
    <Link
      to={`/team/${team.id}`}
      className={`flex items-center gap-2 min-w-0 group ${className}`}
    >
      <TeamMark team={team} size={size} />
      <span className={`min-w-0 ${truncate ? 'truncate' : ''}`}>
        <span className="text-[13px] text-ink group-hover:text-s1 transition-colors">{team.name}</span>
        {showConf && <span className="ml-1.5 text-2xs text-ink-3">{team.conference}</span>}
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ *
 * Sortable table
 * ------------------------------------------------------------------ */

/**
 * @param {Array} columns [{ key, label, render?, align?, sortable?, value?, width?, title? }]
 */
export function DataTable({ columns, rows, initialSort, initialDir = 'desc', rowKey, dense = false, maxHeight, onRowClick }) {
  const [sort, setSort] = useState(initialSort ?? columns[0].key);
  const [dir, setDir] = useState(initialDir);

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort);
    if (!col) return rows;
    const val = col.value ?? ((r) => r[col.key]);
    return rows.slice().sort((a, b) => {
      const av = val(a);
      const bv = val(b);
      if (typeof av === 'string' || typeof bv === 'string') {
        return dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      }
      const an = Number.isFinite(av) ? av : -Infinity;
      const bn = Number.isFinite(bv) ? bv : -Infinity;
      return dir === 'asc' ? an - bn : bn - an;
    });
  }, [rows, sort, dir, columns]);

  const toggle = (key) => {
    const col = columns.find((c) => c.key === key);
    if (col?.sortable === false) return;
    if (key === sort) setDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSort(key);
      setDir('desc');
    }
  };

  const pad = dense ? 'px-2.5 py-1.5' : 'px-3 py-2';

  return (
    <div className="overflow-auto" style={maxHeight ? { maxHeight } : undefined}>
      <table className="w-full border-collapse">
        <thead className="sticky top-0 z-10">
          <tr className="bg-surface">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                title={c.title}
                onClick={() => toggle(c.key)}
                style={c.width ? { width: c.width } : undefined}
                className={`${pad} text-2xs font-medium uppercase tracking-wide text-ink-3 border-b border-grid whitespace-nowrap
                  ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'}
                  ${c.sortable === false ? '' : 'cursor-pointer hover:text-ink-2 select-none'}`}
              >
                {c.label}
                {sort === c.key && <span className="ml-1 text-s1">{dir === 'asc' ? '▲' : '▼'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => (
            <tr
              key={rowKey ? rowKey(r) : i}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              className={`border-b border-grid/60 hover:bg-raised/70 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`${pad} text-[13px] ${c.align === 'right' ? 'text-right tnum' : c.align === 'center' ? 'text-center tnum' : 'text-left'}`}
                >
                  {c.render ? c.render(r, i) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {sorted.length === 0 && (
        <div className="py-10 text-center text-xs text-ink-3">No rows match these filters.</div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Controls
 * ------------------------------------------------------------------ */

export function Segmented({ options, value, onChange, size = 'sm' }) {
  return (
    <div className="inline-flex bg-raised border border-grid rounded p-0.5 gap-0.5">
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={active}
            className={`${size === 'sm' ? 'px-2 py-1 text-2xs' : 'px-3 py-1.5 text-xs'} rounded font-medium transition-colors
              ${active ? 'bg-s1 text-white' : 'text-ink-3 hover:text-ink-2 hover:bg-overlay'}`}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Select({ value, onChange, options, label, className = '' }) {
  return (
    <label className={`inline-flex items-center gap-2 ${className}`}>
      {label && <span className="text-2xs uppercase tracking-wide text-ink-3">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-raised border border-grid rounded px-2 py-1.5 text-xs text-ink focus:outline-none focus:border-s1 min-w-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Slider({ value, onChange, min, max, step = 1, label, format }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-2xs uppercase tracking-wide text-ink-3">{label}</span>
        <span className="text-xs tnum text-ink-2">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-s1 h-1 bg-grid rounded-full appearance-none cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-s1"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Formatting
 * ------------------------------------------------------------------ */

export const fmt = {
  n: (v, d = 0) => (Number.isFinite(v) ? v.toFixed(d) : '—'),
  pct: (v, d = 1) => (Number.isFinite(v) ? `${(v * 100).toFixed(d)}%` : '—'),
  signed: (v, d = 2) => (Number.isFinite(v) ? `${v > 0 ? '+' : ''}${v.toFixed(d)}` : '—'),
  clock: (s) => {
    if (!Number.isFinite(s)) return '—';
    const t = Math.max(0, Math.round(s));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  },
  record: (w, l, t) => (t ? `${w}-${l}-${t}` : `${w}-${l}`),
  ordinalDown: (d) => ['', '1st', '2nd', '3rd', '4th'][d] ?? `${d}th`,
};

/** Blue for good, red for bad — the documented diverging pair, always with a number beside it. */
export function epaColor(v, invert = false) {
  const x = invert ? -v : v;
  if (x > 0.05) return 'var(--div-pos)';
  if (x < -0.05) return 'var(--div-neg)';
  return 'var(--text-secondary)';
}

/** A compact inline bar for table cells. Magnitude only — always paired with the number. */
export function MiniBar({ value, max, color = 'var(--series-1)', width = 46 }) {
  const w = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <span className="inline-block align-middle rounded-sm bg-grid" style={{ width, height: 5 }}>
      <span className="block h-full rounded-sm" style={{ width: `${w * 100}%`, background: color }} />
    </span>
  );
}

export function Empty({ children }) {
  return <div className="py-12 text-center text-xs text-ink-3">{children}</div>;
}

export function SectionTitle({ children, right }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-2.5">
      <h2 className="text-[13px] font-semibold tracking-tight text-ink">{children}</h2>
      {right}
    </div>
  );
}
