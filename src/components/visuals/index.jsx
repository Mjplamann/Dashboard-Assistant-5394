import React, { useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, ResponsiveContainer, XAxis, YAxis,
  Tooltip, Legend, CartesianGrid, Treemap as RTreemap,
} from 'recharts';
import { aggregateData, formatNumber, formatNumberFull, fieldStats } from '../../utils/data-utils';
import { POWERBI_FONT } from '../../utils/constants';

// Shared Power BI tooltip style
const pbiTooltipStyle = {
  backgroundColor: '#333333',
  border: 'none',
  borderRadius: '4px',
  color: '#FFFFFF',
  fontSize: '11px',
  fontFamily: POWERBI_FONT,
  padding: '8px 12px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
};

const pbiAxisStyle = {
  fontSize: 11,
  fontFamily: POWERBI_FONT,
  fill: '#666666',
};

const pbiLegendStyle = {
  fontSize: 11,
  fontFamily: POWERBI_FONT,
};

// Custom tooltip component matching Power BI
function PBITooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={pbiTooltipStyle}>
      <div style={{ marginBottom: 4, fontWeight: 600, color: '#CCCCCC' }}>{label}</div>
      {payload.map((entry, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: entry.color, display: 'inline-block' }} />
          <span>{entry.name}: </span>
          <span style={{ fontWeight: 600 }}>{formatNumberFull(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

// ========== BAR / COLUMN CHART ==========
export function PowerBIBarChart({ data, fields, formatting, colors, type = 'clusteredBar' }) {
  const chartData = useMemo(() => aggregateData(data, fields, formatting?.aggregation), [data, fields, formatting?.aggregation]);
  const axisKey = fields.axis?.[0] || fields.category?.[0] || '';
  const valueKeys = fields.values || [];
  const legendKey = fields.legend?.[0];
  const isHorizontal = type === 'clusteredBar' || type === 'stackedBar';
  const isStacked = type === 'stackedBar' || type === 'stackedColumn';

  // Determine bar keys
  let barKeys = valueKeys;
  if (legendKey && legendKey !== axisKey) {
    // Get unique legend values from the data
    const legendValues = new Set();
    chartData.forEach((row) => {
      Object.keys(row).forEach((k) => {
        if (k !== axisKey) legendValues.add(k);
      });
    });
    barKeys = Array.from(legendValues);
  }

  if (!chartData.length || !axisKey) {
    return <EmptyVisual message="Add an Axis and Value field" />;
  }

  const Chart = isHorizontal ? BarChart : BarChart;
  const layout = isHorizontal ? 'vertical' : 'horizontal';

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} layout={layout} margin={{ top: 5, right: 20, bottom: 5, left: isHorizontal ? 60 : 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E6E6E6" horizontal={!isHorizontal} vertical={isHorizontal} />
        {isHorizontal ? (
          <>
            <XAxis type="number" tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} tickFormatter={formatNumber} />
            <YAxis type="category" dataKey={axisKey} tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} width={80} />
          </>
        ) : (
          <>
            <XAxis dataKey={axisKey} tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} />
            <YAxis tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} tickFormatter={formatNumber} />
          </>
        )}
        <Tooltip content={<PBITooltip />} />
        {formatting?.showLegend && barKeys.length > 1 && (
          <Legend wrapperStyle={pbiLegendStyle} iconType="square" iconSize={10} />
        )}
        {barKeys.map((key, i) => (
          <Bar
            key={key}
            dataKey={key}
            fill={colors[i % colors.length]}
            stackId={isStacked ? 'stack' : undefined}
            radius={[0, 0, 0, 0]}
            maxBarSize={50}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

// ========== LINE CHART ==========
export function PowerBILineChart({ data, fields, formatting, colors }) {
  const chartData = useMemo(() => aggregateData(data, fields, formatting?.aggregation), [data, fields, formatting?.aggregation]);
  const axisKey = fields.axis?.[0] || '';
  const valueKeys = fields.values || [];

  let lineKeys = valueKeys;
  if (fields.legend?.[0] && fields.legend[0] !== axisKey) {
    const legendValues = new Set();
    chartData.forEach((row) => {
      Object.keys(row).forEach((k) => {
        if (k !== axisKey) legendValues.add(k);
      });
    });
    lineKeys = Array.from(legendValues);
  }

  if (!chartData.length || !axisKey) {
    return <EmptyVisual message="Add an Axis and Value field" />;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 20 }}>
        {formatting?.showGridlines && <CartesianGrid strokeDasharray="3 3" stroke="#E6E6E6" />}
        <XAxis dataKey={axisKey} tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} />
        <YAxis tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} tickFormatter={formatNumber} />
        <Tooltip content={<PBITooltip />} />
        {formatting?.showLegend && lineKeys.length > 1 && (
          <Legend wrapperStyle={pbiLegendStyle} iconType="plainline" />
        )}
        {lineKeys.map((key, i) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={colors[i % colors.length]}
            strokeWidth={2}
            dot={{ r: 3, fill: colors[i % colors.length], strokeWidth: 0 }}
            activeDot={{ r: 5, fill: colors[i % colors.length], strokeWidth: 2, stroke: '#FFFFFF' }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

// ========== AREA CHART ==========
export function PowerBIAreaChart({ data, fields, formatting, colors }) {
  const chartData = useMemo(() => aggregateData(data, fields, formatting?.aggregation), [data, fields, formatting?.aggregation]);
  const axisKey = fields.axis?.[0] || '';
  const valueKeys = fields.values || [];

  let areaKeys = valueKeys;
  if (fields.legend?.[0] && fields.legend[0] !== axisKey) {
    const legendValues = new Set();
    chartData.forEach((row) => {
      Object.keys(row).forEach((k) => {
        if (k !== axisKey) legendValues.add(k);
      });
    });
    areaKeys = Array.from(legendValues);
  }

  if (!chartData.length || !axisKey) {
    return <EmptyVisual message="Add an Axis and Value field" />;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 20 }}>
        {formatting?.showGridlines && <CartesianGrid strokeDasharray="3 3" stroke="#E6E6E6" />}
        <XAxis dataKey={axisKey} tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} />
        <YAxis tick={pbiAxisStyle} axisLine={{ stroke: '#CCCCCC' }} tickLine={false} tickFormatter={formatNumber} />
        <Tooltip content={<PBITooltip />} />
        {formatting?.showLegend && areaKeys.length > 1 && (
          <Legend wrapperStyle={pbiLegendStyle} />
        )}
        {areaKeys.map((key, i) => (
          <Area
            key={key}
            type="monotone"
            dataKey={key}
            fill={colors[i % colors.length]}
            fillOpacity={0.3}
            stroke={colors[i % colors.length]}
            strokeWidth={2}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ========== PIE / DONUT CHART ==========
export function PowerBIPieChart({ data, fields, formatting, colors, isDonut = false }) {
  const chartData = useMemo(() => {
    const groupField = fields.legend?.[0] || fields.category?.[0] || '';
    const valueField = fields.values?.[0] || '';
    if (!groupField || !valueField) return [];

    const groups = {};
    data.forEach((row) => {
      const key = row[groupField] ?? 'Unknown';
      if (!groups[key]) groups[key] = 0;
      groups[key] += Number(row[valueField]) || 0;
    });

    return Object.entries(groups).map(([name, value]) => ({ name, value }));
  }, [data, fields]);

  if (!chartData.length) {
    return <EmptyVisual message="Add a Legend and Value field" />;
  }

  const innerRadius = isDonut ? '55%' : 0;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={chartData}
          innerRadius={innerRadius}
          outerRadius="80%"
          paddingAngle={isDonut ? 2 : 0}
          dataKey="value"
          nameKey="name"
          label={formatting?.showLabels ? ({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)` : false}
          labelLine={formatting?.showLabels}
          style={{ fontSize: 11, fontFamily: POWERBI_FONT }}
        >
          {chartData.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} stroke="none" />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) => formatNumberFull(value)}
          contentStyle={pbiTooltipStyle}
          itemStyle={{ color: '#FFFFFF' }}
        />
        {formatting?.showLegend && (
          <Legend wrapperStyle={pbiLegendStyle} iconType="square" iconSize={10} />
        )}
      </PieChart>
    </ResponsiveContainer>
  );
}

// ========== CARD (KPI Single Value) ==========
export function PowerBICard({ data, fields, formatting, colors }) {
  const valueField = fields.values?.[0] || '';
  if (!valueField || !data.length) {
    return <EmptyVisual message="Add a Value field" />;
  }

  const values = data.map((r) => Number(r[valueField]) || 0);
  const aggFn = formatting?.aggregation || 'sum';
  const result = aggFn === 'sum' ? values.reduce((a, b) => a + b, 0)
    : aggFn === 'average' ? values.reduce((a, b) => a + b, 0) / values.length
    : aggFn === 'count' ? values.length
    : aggFn === 'min' ? Math.min(...values)
    : aggFn === 'max' ? Math.max(...values)
    : values.reduce((a, b) => a + b, 0);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      fontFamily: POWERBI_FONT,
      padding: '12px',
    }}>
      <div style={{
        fontSize: 'clamp(20px, 4vw, 40px)',
        fontWeight: 700,
        color: colors[0],
        lineHeight: 1.2,
      }}>
        {formatNumberFull(result)}
      </div>
      <div style={{
        fontSize: 12,
        color: '#666666',
        marginTop: 4,
        textTransform: 'capitalize',
      }}>
        {valueField}
      </div>
    </div>
  );
}

// ========== MULTI-ROW CARD ==========
export function PowerBIMultiRowCard({ data, fields, formatting, colors }) {
  const valueFields = fields.values || [];
  if (!valueFields.length || !data.length) {
    return <EmptyVisual message="Add fields to display" />;
  }

  const stats = valueFields.map((f) => {
    const values = data.map((r) => Number(r[f]) || 0);
    const isNumeric = values.some((v) => v !== 0) || data.some((r) => typeof r[f] === 'number');
    return {
      name: f,
      value: isNumeric ? formatNumberFull(values.reduce((a, b) => a + b, 0)) : data[0]?.[f] || '',
    };
  });

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${Math.min(valueFields.length, 3)}, 1fr)`,
      gap: '16px',
      padding: '16px',
      height: '100%',
      alignContent: 'center',
      fontFamily: POWERBI_FONT,
    }}>
      {stats.map((s, i) => (
        <div key={i} style={{
          textAlign: 'center',
          borderLeft: i > 0 ? '1px solid #E6E6E6' : 'none',
          paddingLeft: i > 0 ? 16 : 0,
        }}>
          <div style={{ fontSize: 'clamp(16px, 2.5vw, 28px)', fontWeight: 700, color: colors[i % colors.length] }}>
            {s.value}
          </div>
          <div style={{ fontSize: 11, color: '#666666', marginTop: 2 }}>{s.name}</div>
        </div>
      ))}
    </div>
  );
}

// ========== TABLE ==========
export function PowerBITable({ data, fields, formatting, colors }) {
  const columns = fields.values || [];
  if (!columns.length || !data.length) {
    return <EmptyVisual message="Add Column fields" />;
  }

  const displayRows = data.slice(0, 50); // Limit to 50 rows for performance

  return (
    <div style={{
      overflow: 'auto',
      height: '100%',
      fontFamily: POWERBI_FONT,
      fontSize: 12,
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i} style={{
                position: 'sticky',
                top: 0,
                backgroundColor: '#F2F2F2',
                padding: '8px 12px',
                textAlign: 'left',
                fontWeight: 600,
                color: '#333333',
                borderBottom: '2px solid #CCCCCC',
                whiteSpace: 'nowrap',
              }}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, ri) => (
            <tr key={ri} style={{ backgroundColor: ri % 2 === 0 ? '#FFFFFF' : '#F7F7F7' }}>
              {columns.map((col, ci) => (
                <td key={ci} style={{
                  padding: '6px 12px',
                  borderBottom: '1px solid #E6E6E6',
                  color: '#333333',
                  whiteSpace: 'nowrap',
                }}>
                  {typeof row[col] === 'number' ? formatNumberFull(row[col]) : String(row[col] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ========== GAUGE ==========
export function PowerBIGauge({ data, fields, formatting, colors }) {
  const valueField = fields.values?.[0] || '';
  const targetField = fields.target?.[0] || '';
  if (!valueField || !data.length) {
    return <EmptyVisual message="Add a Value field" />;
  }

  const values = data.map((r) => Number(r[valueField]) || 0);
  const value = values.reduce((a, b) => a + b, 0);
  const target = targetField
    ? data.map((r) => Number(r[targetField]) || 0).reduce((a, b) => a + b, 0)
    : value * 1.2;
  const max = Math.max(value, target) * 1.2;
  const percentage = Math.min((value / max) * 100, 100);

  // SVG gauge
  const startAngle = -135;
  const endAngle = 135;
  const range = endAngle - startAngle;
  const valueAngle = startAngle + (percentage / 100) * range;
  const targetAngle = startAngle + (Math.min(target / max, 1) * 100 / 100) * range;
  const cx = 100, cy = 100, r = 70;

  function polarToCartesian(angle) {
    const rad = (angle * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(start, end) {
    const s = polarToCartesian(start);
    const e = polarToCartesian(end);
    const largeArc = end - start > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      fontFamily: POWERBI_FONT,
    }}>
      <svg viewBox="0 0 200 150" style={{ width: '80%', maxHeight: '70%' }}>
        {/* Background arc */}
        <path d={describeArc(startAngle, endAngle)} fill="none" stroke="#E6E6E6" strokeWidth="16" strokeLinecap="round" />
        {/* Value arc */}
        <path d={describeArc(startAngle, valueAngle)} fill="none" stroke={colors[0]} strokeWidth="16" strokeLinecap="round" />
        {/* Target marker */}
        {targetField && (() => {
          const tp = polarToCartesian(targetAngle);
          return <line x1={tp.x} y1={tp.y - 10} x2={tp.x} y2={tp.y + 10} stroke="#333333" strokeWidth="3" />;
        })()}
        {/* Center value */}
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize="24" fontWeight="700" fill="#333333" fontFamily={POWERBI_FONT}>
          {formatNumber(value)}
        </text>
        {/* Min/Max labels */}
        <text x="15" y="140" textAnchor="middle" fontSize="10" fill="#999999" fontFamily={POWERBI_FONT}>0</text>
        <text x="185" y="140" textAnchor="middle" fontSize="10" fill="#999999" fontFamily={POWERBI_FONT}>{formatNumber(max)}</text>
      </svg>
      {targetField && (
        <div style={{ fontSize: 11, color: '#666666', marginTop: -4 }}>
          Target: {formatNumberFull(target)}
        </div>
      )}
    </div>
  );
}

// ========== KPI ==========
export function PowerBIKPI({ data, fields, formatting, colors }) {
  const valueField = fields.values?.[0] || '';
  const targetField = fields.target?.[0] || '';
  if (!valueField || !data.length) {
    return <EmptyVisual message="Add an Indicator field" />;
  }

  const values = data.map((r) => Number(r[valueField]) || 0);
  const value = values.reduce((a, b) => a + b, 0);
  const target = targetField
    ? data.map((r) => Number(r[targetField]) || 0).reduce((a, b) => a + b, 0)
    : null;
  const status = target ? (value >= target ? 'good' : 'bad') : 'neutral';
  const statusColor = status === 'good' ? '#107C10' : status === 'bad' ? '#D13438' : '#666666';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      fontFamily: POWERBI_FONT,
      padding: '12px',
    }}>
      <div style={{ fontSize: 'clamp(24px, 4vw, 44px)', fontWeight: 700, color: statusColor }}>
        {formatNumberFull(value)}
      </div>
      {target !== null && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, fontSize: 12, color: statusColor }}>
          <span style={{ fontSize: 16 }}>{status === 'good' ? '▲' : '▼'}</span>
          <span>{((value / target - 1) * 100).toFixed(1)}% vs target</span>
        </div>
      )}
      <div style={{ fontSize: 11, color: '#999999', marginTop: 4 }}>{valueField}</div>
    </div>
  );
}

// ========== TREEMAP ==========
export function PowerBITreemap({ data, fields, formatting, colors }) {
  const categoryField = fields.category?.[0] || fields.legend?.[0] || '';
  const valueField = fields.values?.[0] || '';
  if (!categoryField || !valueField || !data.length) {
    return <EmptyVisual message="Add a Category and Value field" />;
  }

  const groups = {};
  data.forEach((row) => {
    const key = row[categoryField] ?? 'Unknown';
    if (!groups[key]) groups[key] = 0;
    groups[key] += Number(row[valueField]) || 0;
  });

  const treeData = Object.entries(groups).map(([name, size]) => ({ name, size }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RTreemap
        data={treeData}
        dataKey="size"
        nameKey="name"
        aspectRatio={4 / 3}
        stroke="#FFFFFF"
        strokeWidth={2}
        content={({ x, y, width, height, name, index }) => (
          <g>
            <rect x={x} y={y} width={width} height={height} fill={colors[index % colors.length]} stroke="#FFFFFF" strokeWidth={2} />
            {width > 40 && height > 20 && (
              <text x={x + width / 2} y={y + height / 2} textAnchor="middle" dominantBaseline="middle"
                fontSize={11} fill="#FFFFFF" fontFamily={POWERBI_FONT} fontWeight={600}>
                {name}
              </text>
            )}
          </g>
        )}
      />
    </ResponsiveContainer>
  );
}

// ========== EMPTY STATE ==========
function EmptyVisual({ message }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: '#999999',
      fontFamily: POWERBI_FONT,
      fontSize: 13,
      padding: 20,
      textAlign: 'center',
    }}>
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#CCCCCC" strokeWidth="1.5">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
      <div style={{ marginTop: 8 }}>{message}</div>
    </div>
  );
}

// ========== VISUAL RENDERER (Main Entry Point) ==========
export default function VisualRenderer({ visual, data, colors }) {
  const { type, fields, formatting } = visual;
  const props = { data, fields, formatting, colors };

  switch (type) {
    case 'clusteredBar':
    case 'stackedBar':
    case 'clusteredColumn':
    case 'stackedColumn':
      return <PowerBIBarChart {...props} type={type} />;
    case 'line':
      return <PowerBILineChart {...props} />;
    case 'area':
      return <PowerBIAreaChart {...props} />;
    case 'pie':
      return <PowerBIPieChart {...props} />;
    case 'donut':
      return <PowerBIPieChart {...props} isDonut />;
    case 'card':
      return <PowerBICard {...props} />;
    case 'multiRowCard':
      return <PowerBIMultiRowCard {...props} />;
    case 'table':
      return <PowerBITable {...props} />;
    case 'gauge':
      return <PowerBIGauge {...props} />;
    case 'kpi':
      return <PowerBIKPI {...props} />;
    case 'treemap':
      return <PowerBITreemap {...props} />;
    default:
      return <EmptyVisual message={`Unsupported visual type: ${type}`} />;
  }
}
