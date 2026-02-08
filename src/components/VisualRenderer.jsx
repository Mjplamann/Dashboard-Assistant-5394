import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  PieChart, Pie, Cell, Treemap,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, ScatterChart, Scatter, FunnelChart, Funnel, LabelList
} from 'recharts';

const DEFAULT_COLORS = ['#118DFF', '#12239E', '#E66C37', '#6B007B', '#E044A7', '#744EC2', '#D9B300', '#D64550'];

function formatValue(value, format) {
  if (value === null || value === undefined) return '—';
  if (format === 'currency') {
    if (Math.abs(value) >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toLocaleString()}`;
  }
  if (format === 'percent') {
    return `${(value * 100).toFixed(1)}%`;
  }
  if (typeof value === 'number') {
    if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toLocaleString();
  }
  return String(value);
}

function formatTooltipValue(value, format) {
  if (format === 'currency') return `$${Number(value).toLocaleString()}`;
  if (format === 'percent') return `${(value * 100).toFixed(1)}%`;
  return Number(value).toLocaleString();
}

const CustomTooltip = ({ active, payload, label, format }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="pbi-tooltip">
      <div className="pbi-tooltip-label">{label}</div>
      {payload.map((entry, i) => (
        <div key={i} className="pbi-tooltip-row">
          <span className="pbi-tooltip-dot" style={{ backgroundColor: entry.color || entry.fill }} />
          <span className="pbi-tooltip-name">{entry.name || entry.dataKey}</span>
          <span className="pbi-tooltip-value">{formatTooltipValue(entry.value, format)}</span>
        </div>
      ))}
    </div>
  );
};

export default function VisualRenderer({ visual, containerWidth, containerHeight }) {
  const { type, data, title, metrics, colors, dimensions } = visual;
  const palette = colors || DEFAULT_COLORS;
  const format = metrics?.[0]?.format || 'number';

  const chartHeight = containerHeight - 48;
  const chartWidth = containerWidth - 8;

  if (!data || data.length === 0) {
    return <div className="visual-empty">No data available</div>;
  }

  switch (type) {
    case 'clusteredColumnChart':
    case 'stackedBarChart':
      return renderColumnChart(data, metrics, palette, chartWidth, chartHeight, format, type === 'stackedBarChart');

    case 'barChart':
      return renderBarChart(data, metrics, palette, chartWidth, chartHeight, format);

    case 'lineChart':
      return renderLineChart(data, metrics, palette, chartWidth, chartHeight, format);

    case 'areaChart':
      return renderAreaChart(data, metrics, palette, chartWidth, chartHeight, format);

    case 'pieChart':
      return renderPieChart(data, metrics, palette, chartWidth, chartHeight, format, false);

    case 'donutChart':
      return renderPieChart(data, metrics, palette, chartWidth, chartHeight, format, true);

    case 'card':
    case 'kpi':
      return renderCard(data, metrics, format, palette);

    case 'gauge':
      return renderGauge(data, metrics, format, palette, chartWidth, chartHeight);

    case 'tableVisual':
    case 'matrix':
      return renderTable(data, metrics, dimensions, format);

    case 'treemap':
      return renderTreemap(data, metrics, palette, chartWidth, chartHeight, format);

    case 'comboChart':
      return renderComboChart(data, metrics, palette, chartWidth, chartHeight, format);

    case 'waterfallChart':
      return renderWaterfallChart(data, metrics, palette, chartWidth, chartHeight, format);

    case 'funnel':
      return renderFunnel(data, metrics, palette, chartWidth, chartHeight, format);

    case 'scatterChart':
      return renderScatterChart(data, metrics, palette, chartWidth, chartHeight, format);

    case 'slicer':
      return renderSlicer(data, dimensions);

    default:
      return renderColumnChart(data, metrics, palette, chartWidth, chartHeight, format, false);
  }
}

function renderColumnChart(data, metrics, palette, width, height, format, stacked) {
  const dataKeys = metrics?.map(m => m.name) || Object.keys(data[0] || {}).filter(k => k !== 'name');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#666' }} axisLine={{ stroke: '#D0D0D0' }} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#666' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v, format)} />
        <Tooltip content={<CustomTooltip format={format} />} />
        {dataKeys.length > 1 && <Legend wrapperStyle={{ fontSize: 10 }} />}
        {dataKeys.map((key, i) => (
          <Bar key={key} dataKey={key} fill={palette[i % palette.length]} stackId={stacked ? 'stack' : undefined} radius={stacked ? 0 : [3, 3, 0, 0]} maxBarSize={50} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

function renderBarChart(data, metrics, palette, width, height, format) {
  const dataKeys = metrics?.map(m => m.name) || Object.keys(data[0] || {}).filter(k => k !== 'name');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 60, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 10, fill: '#666' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v, format)} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#666' }} axisLine={{ stroke: '#D0D0D0' }} tickLine={false} width={55} />
        <Tooltip content={<CustomTooltip format={format} />} />
        {dataKeys.map((key, i) => (
          <Bar key={key} dataKey={key} fill={palette[i % palette.length]} radius={[0, 3, 3, 0]} maxBarSize={30} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

function renderLineChart(data, metrics, palette, width, height, format) {
  const dataKeys = metrics?.map(m => m.name) || Object.keys(data[0] || {}).filter(k => k !== 'name');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#666' }} axisLine={{ stroke: '#D0D0D0' }} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#666' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v, format)} />
        <Tooltip content={<CustomTooltip format={format} />} />
        {dataKeys.length > 1 && <Legend wrapperStyle={{ fontSize: 10 }} />}
        {dataKeys.map((key, i) => (
          <Line key={key} type="monotone" dataKey={key} stroke={palette[i % palette.length]} strokeWidth={2.5} dot={{ r: 3, fill: palette[i % palette.length] }} activeDot={{ r: 5 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

function renderAreaChart(data, metrics, palette, width, height, format) {
  const dataKeys = metrics?.map(m => m.name) || Object.keys(data[0] || {}).filter(k => k !== 'name');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#666' }} axisLine={{ stroke: '#D0D0D0' }} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#666' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v, format)} />
        <Tooltip content={<CustomTooltip format={format} />} />
        {dataKeys.map((key, i) => (
          <Area key={key} type="monotone" dataKey={key} stroke={palette[i % palette.length]} fill={palette[i % palette.length]} fillOpacity={0.15} strokeWidth={2} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function renderPieChart(data, metrics, palette, width, height, format, isDonut) {
  const dataKey = metrics?.[0]?.name || Object.keys(data[0] || {}).find(k => k !== 'name') || 'value';
  const minDim = Math.min(width, height);
  const outerR = minDim * 0.35;
  const innerR = isDonut ? outerR * 0.55 : 0;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey={dataKey}
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={innerR}
          outerRadius={outerR}
          paddingAngle={2}
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          labelLine={{ stroke: '#999', strokeWidth: 1 }}
          style={{ fontSize: 10 }}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={palette[i % palette.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => formatTooltipValue(v, format)} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function renderCard(data, metrics, format, palette) {
  const entry = data[0] || {};
  const value = entry.value ?? entry[metrics?.[0]?.name] ?? 0;
  const change = entry.change;
  const actualFormat = entry.format || format;

  return (
    <div className="pbi-card-visual">
      <div className="pbi-card-value" style={{ color: palette[0] }}>
        {formatValue(value, actualFormat)}
      </div>
      {change !== undefined && change !== null && (
        <div className={`pbi-card-change ${change >= 0 ? 'positive' : 'negative'}`}>
          <span>{change >= 0 ? '▲' : '▼'}</span>
          <span>{Math.abs(change * 100).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
}

function renderGauge(data, metrics, format, palette, width, height) {
  const entry = data[0] || {};
  const value = entry.value ?? 0;
  const target = entry.target ?? (format === 'percent' ? 1 : 100);
  const pct = format === 'percent' ? value : value / target;
  const clampedPct = Math.min(Math.max(pct, 0), 1);

  const cx = width / 2;
  const cy = height * 0.65;
  const radius = Math.min(width, height) * 0.35;
  const startAngle = Math.PI;
  const endAngle = 0;
  const sweepAngle = startAngle - endAngle;

  const bgPath = describeArc(cx, cy, radius, startAngle, endAngle);
  const valuePath = describeArc(cx, cy, radius, startAngle, startAngle - sweepAngle * clampedPct);

  return (
    <div className="pbi-gauge-visual">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <path d={bgPath} fill="none" stroke="#E8E8E8" strokeWidth={radius * 0.22} strokeLinecap="round" />
        <path d={valuePath} fill="none" stroke={palette[0]} strokeWidth={radius * 0.22} strokeLinecap="round" />
        <text x={cx} y={cy + 8} textAnchor="middle" fontSize={Math.max(18, radius * 0.35)} fontWeight="600" fill="#333">
          {formatValue(value, format)}
        </text>
        {target && (
          <text x={cx} y={cy + 26} textAnchor="middle" fontSize={10} fill="#999">
            Target: {formatValue(target, format)}
          </text>
        )}
      </svg>
    </div>
  );
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy - r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy - r * Math.sin(endAngle);
  const largeArc = Math.abs(startAngle - endAngle) > Math.PI ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

function renderTable(data, metrics, dimensions, format) {
  if (!data || data.length === 0) return <div className="visual-empty">No data</div>;

  const columns = Object.keys(data[0]);

  return (
    <div className="pbi-table-visual">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i} className={i % 2 === 0 ? 'even' : 'odd'}>
              {columns.map(col => {
                const val = row[col];
                const isNum = typeof val === 'number';
                const metricMeta = metrics?.find(m => m.name === col);
                return (
                  <td key={col} className={isNum ? 'numeric' : ''}>
                    {isNum ? formatValue(val, metricMeta?.format || format) : String(val)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderTreemap(data, metrics, palette, width, height, format) {
  const dataKey = metrics?.[0]?.name || 'value';
  const treemapData = data.map((d, i) => ({
    name: d.name,
    size: d[dataKey] || d.value || 0,
    fill: palette[i % palette.length],
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <Treemap
        data={treemapData}
        dataKey="size"
        nameKey="name"
        aspectRatio={4 / 3}
        stroke="#fff"
        content={({ x, y, width: w, height: h, name, fill }) => {
          if (w < 30 || h < 20) return null;
          return (
            <g>
              <rect x={x} y={y} width={w} height={h} fill={fill} stroke="#fff" strokeWidth={2} rx={2} />
              {w > 50 && h > 25 && (
                <text x={x + w / 2} y={y + h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={10} fill="#fff" fontWeight="500">
                  {name}
                </text>
              )}
            </g>
          );
        }}
      />
    </ResponsiveContainer>
  );
}

function renderComboChart(data, metrics, palette, width, height, format) {
  const metricKeys = metrics?.map(m => m.name) || Object.keys(data[0] || {}).filter(k => k !== 'name');
  const barKey = metricKeys[0];
  const lineKey = metricKeys[1] || metricKeys[0];

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#666' }} axisLine={{ stroke: '#D0D0D0' }} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#666' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v, format)} />
        <Tooltip content={<CustomTooltip format={format} />} />
        <Legend wrapperStyle={{ fontSize: 10 }} />
        <Bar dataKey={barKey} fill={palette[0]} radius={[3, 3, 0, 0]} maxBarSize={40} />
        {lineKey !== barKey && <Line type="monotone" dataKey={lineKey} stroke={palette[1]} strokeWidth={2.5} dot={{ r: 3 }} />}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function renderWaterfallChart(data, metrics, palette, width, height, format) {
  const dataKey = metrics?.[0]?.name || 'value';
  let cumulative = 0;
  const waterfallData = data.map((d, i) => {
    const val = d[dataKey] || d.value || 0;
    const start = cumulative;
    cumulative += val;
    return {
      name: d.name,
      value: [start, cumulative],
      rawValue: val,
      isPositive: val >= 0,
    };
  });

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={waterfallData} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#666' }} axisLine={{ stroke: '#D0D0D0' }} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: '#666' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v, format)} />
        <Tooltip formatter={(v) => formatTooltipValue(Array.isArray(v) ? v[1] - v[0] : v, format)} />
        <Bar dataKey="value" maxBarSize={40}>
          {waterfallData.map((d, i) => (
            <Cell key={i} fill={d.isPositive ? palette[0] : '#D64550'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function renderFunnel(data, metrics, palette, width, height, format) {
  const dataKey = metrics?.[0]?.name || 'value';
  const maxVal = Math.max(...data.map(d => d[dataKey] || d.value || 0));

  return (
    <div className="pbi-funnel-visual" style={{ height }}>
      {data.map((d, i) => {
        const val = d[dataKey] || d.value || 0;
        const widthPct = (val / maxVal) * 100;
        return (
          <div key={i} className="funnel-stage" style={{ width: `${widthPct}%`, backgroundColor: palette[i % palette.length] }}>
            <span className="funnel-label">{d.name}</span>
            <span className="funnel-value">{formatValue(val, format)}</span>
          </div>
        );
      })}
    </div>
  );
}

function renderScatterChart(data, metrics, palette, width, height, format) {
  const keys = metrics?.map(m => m.name) || Object.keys(data[0] || {}).filter(k => k !== 'name');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" />
        <XAxis type="number" dataKey={keys[0]} tick={{ fontSize: 10, fill: '#666' }} name={keys[0]} />
        <YAxis type="number" dataKey={keys[1] || keys[0]} tick={{ fontSize: 10, fill: '#666' }} name={keys[1] || keys[0]} />
        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
        <Scatter data={data} fill={palette[0]} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

function renderSlicer(data, dimensions) {
  const dimName = dimensions?.[0]?.name || 'Filter';
  return (
    <div className="pbi-slicer-visual">
      <div className="slicer-title">{dimName}</div>
      <div className="slicer-items">
        <label className="slicer-item">
          <input type="checkbox" defaultChecked />
          <span>Select all</span>
        </label>
        {data.slice(0, 10).map((d, i) => (
          <label key={i} className="slicer-item">
            <input type="checkbox" defaultChecked />
            <span>{d.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
