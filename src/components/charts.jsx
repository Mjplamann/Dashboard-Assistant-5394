import { useMemo } from 'react';
import {
  ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid,
  Tooltip, ReferenceLine, BarChart, Bar, Cell, LineChart, Line, AreaChart, Area,
} from 'recharts';

/**
 * Shared chart chrome.
 *
 * Grid and axes are recessive, marks are thin, every plot carries a hover layer,
 * and series colors come from the validated categorical slots — never from a
 * team's identity color.
 */

const AXIS = { stroke: 'var(--baseline)', tick: { fill: 'var(--text-muted)', fontSize: 10 }, tickLine: false };
const GRID = { stroke: 'var(--gridline)', strokeDasharray: '0' };

export function ChartTooltip({ active, payload, label, rows, title }) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload ?? {};
  const lines = rows ? rows(p) : payload.map((s) => [s.name, s.value]);
  return (
    <div className="bg-overlay border border-line rounded-md px-2.5 py-2 shadow-xl pointer-events-none">
      <div className="text-2xs font-semibold text-ink mb-1">{title ? title(p) : label}</div>
      <table className="text-2xs">
        <tbody>
          {lines.map(([k, v], i) => (
            <tr key={i}>
              <td className="pr-3 text-ink-3 whitespace-nowrap">{k}</td>
              <td className="text-ink tnum text-right whitespace-nowrap">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Quadrant scatter — the conference efficiency view
 * ------------------------------------------------------------------ */

/**
 * A single series of teams positioned by two efficiency measures, with a
 * mean-crossing quadrant grid. Identity comes from direct labels, not color.
 */
/**
 * Dot + direct label drawn as one mark. Recharts' LabelList does not compose
 * with per-point <Cell> children inside a Scatter, so the label is drawn in the
 * shape itself — which also lets the label track the highlight state.
 */
function TeamDot(props) {
  const { cx, cy, payload, highlightId } = props;
  if (cx == null || cy == null) return null;
  const isHighlight = highlightId && payload.id === highlightId;
  const r = isHighlight ? 6 : 4.5;
  return (
    <g>
      <circle
        cx={cx} cy={cy} r={r}
        fill={isHighlight ? 'var(--series-2)' : 'var(--series-1)'}
        stroke="var(--surface-1)" strokeWidth={2}
      />
      {payload.abbr ? (
        <text
          x={cx + r + 4} y={cy + 3.2}
          fill={isHighlight ? 'var(--text-primary)' : 'var(--text-secondary)'}
          fontSize={9.5} fontWeight={500} style={{ pointerEvents: 'none' }}
        >
          {payload.abbr}
        </text>
      ) : null}
    </g>
  );
}

export function QuadrantScatter({
  data, xKey, yKey, xLabel, yLabel, quadrantLabels, highlightId, onSelect, height = 380, invertY = false,
}) {
  const xs = data.map((d) => d[xKey]);
  const ys = data.map((d) => d[yKey]);
  const xMean = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const yMean = ys.reduce((a, b) => a + b, 0) / Math.max(1, ys.length);
  const padX = (Math.max(...xs) - Math.min(...xs)) * 0.18 || 0.1;
  const padY = (Math.max(...ys) - Math.min(...ys)) * 0.18 || 0.1;

  return (
    <div>
      <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 16, right: 34, bottom: 32, left: 10 }}>
          <CartesianGrid {...GRID} />
          <XAxis
            type="number" dataKey={xKey} domain={[Math.min(...xs) - padX, Math.max(...xs) + padX]}
            {...AXIS} tickFormatter={(v) => v.toFixed(2)}
            label={{ value: xLabel, position: 'insideBottom', offset: -16, fill: 'var(--text-muted)', fontSize: 10 }}
          />
          <YAxis
            type="number" dataKey={yKey} domain={[Math.min(...ys) - padY, Math.max(...ys) + padY]}
            reversed={invertY}
            {...AXIS} tickFormatter={(v) => v.toFixed(2)} width={64}
            label={{ value: yLabel, angle: -90, position: 'insideLeft', offset: -2, fill: 'var(--text-muted)', fontSize: 10, style: { textAnchor: 'middle' } }}
          />
          <ZAxis range={[70, 70]} />
          <ReferenceLine x={xMean} stroke="var(--baseline)" strokeDasharray="3 3" />
          <ReferenceLine y={yMean} stroke="var(--baseline)" strokeDasharray="3 3" />
          <Tooltip
            cursor={{ stroke: 'var(--baseline)', strokeDasharray: '3 3' }}
            content={
              <ChartTooltip
                title={(p) => p.name}
                rows={(p) => [
                  ['Record', p.record],
                  [xLabel, p[xKey]?.toFixed(3)],
                  [yLabel, p[yKey]?.toFixed(3)],
                ]}
              />
            }
          />
          <Scatter
            data={data}
            onClick={(d) => onSelect?.(d)}
            isAnimationActive={false}
            shape={<TeamDot highlightId={highlightId} />}
            cursor="pointer"
          />
        </ScatterChart>
      </ResponsiveContainer>
      </div>
      {quadrantLabels && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2 px-1">
          {quadrantLabels.map((q) => (
            <div
              key={q.text}
              className={`text-2xs text-ink-3 leading-snug ${q.align === 'right' ? 'text-right' : ''} ${q.span ? 'col-span-2' : ''}`}
            >
              {q.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Diverging bar — per-game EPA, third-down splits, etc.
 * ------------------------------------------------------------------ */

export function DivergingBars({ data, xKey, yKey, height = 200, tooltipRows, tooltipTitle, format = (v) => v.toFixed(2), yLabel }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 6, bottom: 4, left: 0 }} barCategoryGap="22%">
          <CartesianGrid {...GRID} vertical={false} />
          <XAxis dataKey={xKey} {...AXIS} interval={0} />
          <YAxis {...AXIS} width={yLabel ? 62 : 40} tickFormatter={format}
            label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', offset: 12, fill: 'var(--text-muted)', fontSize: 10, style: { textAnchor: 'middle' } } : undefined} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            content={<ChartTooltip title={tooltipTitle} rows={tooltipRows} />} />
          <ReferenceLine y={0} stroke="var(--baseline)" />
          <Bar dataKey={yKey} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={i} fill={d[yKey] >= 0 ? 'var(--div-pos)' : 'var(--div-neg)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series magnitude bars. */
export function MagnitudeBars({ data, xKey, yKey, height = 200, color = 'var(--series-1)', tooltipRows, tooltipTitle, format = (v) => v, yLabel }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 6, bottom: 4, left: 0 }} barCategoryGap="22%">
          <CartesianGrid {...GRID} vertical={false} />
          <XAxis dataKey={xKey} {...AXIS} interval={0} />
          <YAxis {...AXIS} width={yLabel ? 62 : 40} tickFormatter={format}
            label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', offset: 12, fill: 'var(--text-muted)', fontSize: 10, style: { textAnchor: 'middle' } } : undefined} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            content={<ChartTooltip title={tooltipTitle} rows={tooltipRows} />} />
          <Bar dataKey={yKey} radius={[4, 4, 0, 0]} fill={color} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Trend line
 * ------------------------------------------------------------------ */

export function TrendLine({ data, xKey, yKey, height = 190, color = 'var(--series-1)', format = (v) => v, tooltipRows, tooltipTitle, yLabel, domain }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid {...GRID} vertical={false} />
          <XAxis dataKey={xKey} {...AXIS} interval={0} />
          <YAxis {...AXIS} width={yLabel ? 62 : 42} tickFormatter={format} domain={domain}
            label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', offset: 12, fill: 'var(--text-muted)', fontSize: 10, style: { textAnchor: 'middle' } } : undefined} />
          <Tooltip cursor={{ stroke: 'var(--baseline)', strokeDasharray: '3 3' }}
            content={<ChartTooltip title={tooltipTitle} rows={tooltipRows} />} />
          <Line
            type="monotone" dataKey={yKey} stroke={color} strokeWidth={2}
            dot={{ r: 3, fill: color, stroke: 'var(--surface-1)', strokeWidth: 2 }}
            activeDot={{ r: 5, stroke: 'var(--surface-1)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Win probability
 * ------------------------------------------------------------------ */

/**
 * One series: the home team's win probability. The away side is its complement,
 * so plotting both would be redundant ink. The title names the team.
 */
export function WinProbChart({ series, homeTeam, awayTeam, height = 220 }) {
  const data = useMemo(
    () => series.map((s, i) => ({ ...s, x: i, pct: s.homeWp * 100 })),
    [series]
  );
  if (!data.length) return <div className="h-[220px] grid place-items-center text-xs text-ink-3">Waiting for the opening kickoff.</div>;

  const quarterMarks = [];
  let lastQ = null;
  data.forEach((d, i) => {
    if (d.quarter !== lastQ) {
      quarterMarks.push({ x: i, q: d.quarter });
      lastQ = d.quarter;
    }
  });

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 4, left: 0 }}>
          <defs>
            <linearGradient id="wpFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid {...GRID} vertical={false} />
          <XAxis
            dataKey="x" {...AXIS}
            ticks={quarterMarks.map((q) => q.x)}
            tickFormatter={(x) => {
              const q = quarterMarks.find((m) => m.x === x);
              return q ? (q.q > 4 ? `OT${q.q - 4}` : `Q${q.q}`) : '';
            }}
          />
          <YAxis {...AXIS} width={38} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} />
          <Tooltip
            cursor={{ stroke: 'var(--baseline)', strokeDasharray: '3 3' }}
            content={
              <ChartTooltip
                title={(p) => `${p.quarter > 4 ? `OT${p.quarter - 4}` : `Q${p.quarter}`} · ${Math.floor(p.clock / 60)}:${String(p.clock % 60).padStart(2, '0')}`}
                rows={(p) => [
                  [`${homeTeam.abbr} win prob.`, `${p.pct.toFixed(1)}%`],
                  ['Score', `${awayTeam.abbr} ${p.awayScore} — ${homeTeam.abbr} ${p.homeScore}`],
                  ['Play', p.text?.length > 54 ? `${p.text.slice(0, 54)}…` : p.text],
                ]}
              />
            }
          />
          <ReferenceLine y={50} stroke="var(--baseline)" strokeDasharray="3 3" />
          {quarterMarks.slice(1).map((q) => (
            <ReferenceLine key={q.x} x={q.x} stroke="var(--gridline)" />
          ))}
          <Area
            type="monotone" dataKey="pct" stroke="var(--series-1)" strokeWidth={2}
            fill="url(#wpFill)" dot={false} isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Drive chart — a purpose-built field visualization
 * ------------------------------------------------------------------ */

const DRIVE_RESULTS = [
  { match: /TOUCHDOWN/, label: 'Touchdown', color: 'var(--series-3)' },
  { match: /FIELD GOAL/, label: 'Field goal', color: 'var(--series-1)' },
  { match: /INTERCEPTION|FUMBLE/, label: 'Turnover', color: 'var(--div-neg)' },
  { match: /MISSED FG|DOWNS/, label: 'Missed / downs', color: 'var(--series-4)' },
  { match: /SAFETY/, label: 'Safety', color: 'var(--series-5)' },
  { match: /PUNT/, label: 'Punt', color: 'var(--text-muted)' },
  { match: /END OF HALF|END OF REGULATION/, label: 'Clock expired', color: 'var(--series-4)' },
  { match: /IN PROGRESS/, label: 'In progress', color: 'var(--series-1)' },
];

export function driveColor(result) {
  const hit = DRIVE_RESULTS.find((r) => r.match.test(result ?? ''));
  return hit ? hit.color : 'var(--text-muted)';
}

export function driveLabel(result) {
  const hit = DRIVE_RESULTS.find((r) => r.match.test(result ?? ''));
  return hit ? hit.label : 'Other';
}

/**
 * Each drive is a horizontal run across the field from where it started to
 * where it ended. Result is carried by color AND by a text label per row, so
 * color is never the only channel.
 */
export function DriveChart({ drives, homeTeam, awayTeam, homeId }) {
  const rows = drives.filter((d) => d.playIndexes.length > 0);
  if (!rows.length) return <div className="py-8 text-center text-xs text-ink-3">No drives yet.</div>;

  const used = new Set(rows.map((d) => driveLabel(d.result)));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
        {DRIVE_RESULTS.filter((r) => used.has(r.label)).map((r) => (
          <span key={r.label} className="flex items-center gap-1.5 text-2xs text-ink-3">
            <span className="h-2 w-2 rounded-sm" style={{ background: r.color }} />
            {r.label}
          </span>
        ))}
      </div>

      <div className="relative">
        {/* Field reference: own goal line on the left, opponent's on the right. */}
        <div className="flex justify-between text-2xs text-ink-3 mb-1 pl-[104px] pr-[176px]">
          <span>Own goal</span>
          <span>Midfield</span>
          <span>Opp. goal</span>
        </div>
        <div className="space-y-1">
          {rows.map((d) => {
            const isHome = d.offenseId === homeId;
            const team = isHome ? homeTeam : awayTeam;
            const startPct = 100 - d.startYtg;
            const endYtg = d.startYtg - (d.yards ?? 0);
            const endPct = Math.max(0, Math.min(100, 100 - endYtg));
            const left = Math.min(startPct, endPct);
            const width = Math.max(1.2, Math.abs(endPct - startPct));
            return (
              <div key={d.index} className="flex items-center gap-2 group">
                <span className="w-12 shrink-0 text-2xs text-ink-3 tnum text-right">
                  {d.quarter > 4 ? `OT${d.quarter - 4}` : `Q${d.quarter}`}
                </span>
                <span className="w-10 shrink-0 text-2xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {team.abbr}
                </span>
                <div className="relative flex-1 h-4 bg-raised rounded-sm overflow-hidden">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-grid" />
                  <div
                    className="absolute inset-y-[3px] rounded-sm transition-all"
                    style={{ left: `${left}%`, width: `${width}%`, background: driveColor(d.result) }}
                    title={`${team.name}: ${d.playCount} plays, ${d.yards} yards — ${d.result}`}
                  />
                </div>
                <span className="w-24 shrink-0 text-2xs text-ink-3 truncate" title={d.result}>
                  {driveLabel(d.result)}
                </span>
                <span className="w-16 shrink-0 text-2xs text-ink-3 tnum text-right">
                  {d.playCount} pl · {d.yards} yd
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
