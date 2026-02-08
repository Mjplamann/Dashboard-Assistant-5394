const CHART_PATTERNS = [
  { keywords: ['bar chart', 'bar graph', 'bars', 'horizontal bar'], type: 'barChart' },
  { keywords: ['column chart', 'column graph', 'columns', 'vertical bar'], type: 'clusteredColumnChart' },
  { keywords: ['line chart', 'line graph', 'trend line', 'trends', 'trend'], type: 'lineChart' },
  { keywords: ['area chart', 'area graph', 'filled line'], type: 'areaChart' },
  { keywords: ['pie chart', 'pie graph', 'pie'], type: 'pieChart' },
  { keywords: ['donut chart', 'donut', 'doughnut'], type: 'donutChart' },
  { keywords: ['card', 'big number', 'metric card', 'single value'], type: 'card' },
  { keywords: ['kpi', 'key performance', 'indicator'], type: 'kpi' },
  { keywords: ['table', 'data table', 'grid', 'list'], type: 'tableVisual' },
  { keywords: ['gauge', 'speedometer', 'meter'], type: 'gauge' },
  { keywords: ['treemap', 'tree map'], type: 'treemap' },
  { keywords: ['scatter', 'scatter plot', 'bubble chart'], type: 'scatterChart' },
  { keywords: ['waterfall', 'bridge chart'], type: 'waterfallChart' },
  { keywords: ['funnel', 'pipeline'], type: 'funnel' },
  { keywords: ['matrix', 'pivot table', 'cross tab'], type: 'matrix' },
  { keywords: ['slicer', 'filter control', 'dropdown'], type: 'slicer' },
  { keywords: ['map', 'geographic', 'geography'], type: 'map' },
  { keywords: ['stacked bar', 'stacked column'], type: 'stackedBarChart' },
  { keywords: ['combo chart', 'combination', 'dual axis'], type: 'comboChart' },
];

const DASHBOARD_TYPES = [
  {
    keywords: ['sales', 'revenue', 'selling', 'orders', 'commerce', 'retail'],
    type: 'sales',
    defaultMetrics: ['Revenue', 'Units Sold', 'Profit', 'Avg Order Value'],
    defaultDimensions: ['Month', 'Region', 'Product Category', 'Sales Rep'],
  },
  {
    keywords: ['financial', 'finance', 'accounting', 'budget', 'p&l', 'profit and loss', 'income'],
    type: 'finance',
    defaultMetrics: ['Revenue', 'Expenses', 'Net Income', 'Operating Margin'],
    defaultDimensions: ['Quarter', 'Department', 'Account', 'Year'],
  },
  {
    keywords: ['hr', 'human resources', 'employee', 'workforce', 'headcount', 'people', 'talent'],
    type: 'hr',
    defaultMetrics: ['Headcount', 'Turnover Rate', 'Avg Tenure', 'Open Positions'],
    defaultDimensions: ['Department', 'Location', 'Job Level', 'Month'],
  },
  {
    keywords: ['marketing', 'campaign', 'advertising', 'ads', 'social media', 'digital'],
    type: 'marketing',
    defaultMetrics: ['Impressions', 'Clicks', 'Conversions', 'CTR', 'CPA', 'ROAS'],
    defaultDimensions: ['Channel', 'Campaign', 'Month', 'Region'],
  },
  {
    keywords: ['operations', 'ops', 'manufacturing', 'supply chain', 'logistics', 'inventory'],
    type: 'operations',
    defaultMetrics: ['Throughput', 'Efficiency', 'Defect Rate', 'Lead Time'],
    defaultDimensions: ['Facility', 'Product Line', 'Shift', 'Week'],
  },
  {
    keywords: ['project', 'task', 'agile', 'sprint', 'milestone'],
    type: 'project',
    defaultMetrics: ['Tasks Completed', 'On-Time Rate', 'Budget Used', 'Velocity'],
    defaultDimensions: ['Sprint', 'Team', 'Priority', 'Status'],
  },
  {
    keywords: ['customer', 'support', 'service', 'tickets', 'satisfaction', 'nps'],
    type: 'customer',
    defaultMetrics: ['Tickets', 'Resolution Time', 'CSAT Score', 'NPS'],
    defaultDimensions: ['Agent', 'Category', 'Priority', 'Month'],
  },
];

const METRIC_KEYWORDS = {
  revenue: { name: 'Revenue', format: 'currency', agg: 'SUM' },
  sales: { name: 'Sales', format: 'currency', agg: 'SUM' },
  profit: { name: 'Profit', format: 'currency', agg: 'SUM' },
  margin: { name: 'Margin', format: 'percent', agg: 'AVG' },
  cost: { name: 'Cost', format: 'currency', agg: 'SUM' },
  expenses: { name: 'Expenses', format: 'currency', agg: 'SUM' },
  quantity: { name: 'Quantity', format: 'number', agg: 'SUM' },
  units: { name: 'Units Sold', format: 'number', agg: 'SUM' },
  count: { name: 'Count', format: 'number', agg: 'COUNT' },
  average: { name: 'Average', format: 'number', agg: 'AVG' },
  total: { name: 'Total', format: 'number', agg: 'SUM' },
  growth: { name: 'Growth', format: 'percent', agg: 'AVG' },
  rate: { name: 'Rate', format: 'percent', agg: 'AVG' },
  headcount: { name: 'Headcount', format: 'number', agg: 'SUM' },
  turnover: { name: 'Turnover Rate', format: 'percent', agg: 'AVG' },
  impressions: { name: 'Impressions', format: 'number', agg: 'SUM' },
  clicks: { name: 'Clicks', format: 'number', agg: 'SUM' },
  conversions: { name: 'Conversions', format: 'number', agg: 'SUM' },
  ctr: { name: 'CTR', format: 'percent', agg: 'AVG' },
  tickets: { name: 'Tickets', format: 'number', agg: 'COUNT' },
  satisfaction: { name: 'Satisfaction', format: 'percent', agg: 'AVG' },
  budget: { name: 'Budget', format: 'currency', agg: 'SUM' },
  roi: { name: 'ROI', format: 'percent', agg: 'AVG' },
  orders: { name: 'Orders', format: 'number', agg: 'COUNT' },
  customers: { name: 'Customers', format: 'number', agg: 'COUNT' },
  score: { name: 'Score', format: 'number', agg: 'AVG' },
  performance: { name: 'Performance', format: 'percent', agg: 'AVG' },
};

const DIMENSION_PATTERNS = [
  { keywords: ['by month', 'monthly', 'per month', 'each month'], dimension: 'Month', isTime: true },
  { keywords: ['by quarter', 'quarterly', 'per quarter', 'each quarter'], dimension: 'Quarter', isTime: true },
  { keywords: ['by year', 'yearly', 'annual', 'per year'], dimension: 'Year', isTime: true },
  { keywords: ['by week', 'weekly', 'per week'], dimension: 'Week', isTime: true },
  { keywords: ['by day', 'daily', 'per day'], dimension: 'Day', isTime: true },
  { keywords: ['over time', 'time series', 'timeline', 'time trend'], dimension: 'Date', isTime: true },
  { keywords: ['by region', 'regional', 'per region', 'by area', 'by geography'], dimension: 'Region', isTime: false },
  { keywords: ['by category', 'by product category', 'per category', 'by type'], dimension: 'Category', isTime: false },
  { keywords: ['by product', 'per product', 'by item'], dimension: 'Product', isTime: false },
  { keywords: ['by department', 'departmental', 'per department', 'by dept'], dimension: 'Department', isTime: false },
  { keywords: ['by channel', 'per channel', 'by source'], dimension: 'Channel', isTime: false },
  { keywords: ['by status', 'per status', 'by state'], dimension: 'Status', isTime: false },
  { keywords: ['by team', 'per team', 'by group'], dimension: 'Team', isTime: false },
  { keywords: ['by customer', 'per customer', 'by client'], dimension: 'Customer', isTime: false },
  { keywords: ['by location', 'per location', 'by city', 'by country', 'by state'], dimension: 'Location', isTime: false },
  { keywords: ['by agent', 'per agent', 'by rep', 'by representative'], dimension: 'Agent', isTime: false },
  { keywords: ['by campaign', 'per campaign'], dimension: 'Campaign', isTime: false },
  { keywords: ['by priority', 'per priority'], dimension: 'Priority', isTime: false },
];

const STYLE_KEYWORDS = {
  dark: { theme: 'dark', background: '#1B1B2F', cardBg: '#2D2D44', textColor: '#E0E0E0' },
  light: { theme: 'light', background: '#F2F2F2', cardBg: '#FFFFFF', textColor: '#333333' },
  modern: { theme: 'modern', background: '#F8F9FA', cardBg: '#FFFFFF', textColor: '#212529' },
  corporate: { theme: 'corporate', background: '#F0F2F5', cardBg: '#FFFFFF', textColor: '#1A1A2E' },
  colorful: { theme: 'colorful', background: '#FFF8F0', cardBg: '#FFFFFF', textColor: '#2D3436' },
  minimal: { theme: 'minimal', background: '#FFFFFF', cardBg: '#FFFFFF', textColor: '#333333' },
};

function tokenize(text) {
  return text.toLowerCase().replace(/[^\w\s&-]/g, ' ').split(/\s+/).filter(Boolean);
}

function findMatches(text, patterns) {
  const lower = text.toLowerCase();
  const matches = [];
  for (const pattern of patterns) {
    for (const kw of pattern.keywords) {
      if (lower.includes(kw)) {
        matches.push({ ...pattern, matchedKeyword: kw });
        break;
      }
    }
  }
  return matches;
}

function extractVisualRequests(text) {
  const visuals = [];
  const lower = text.toLowerCase();
  const sentences = text.split(/[.,;!\n]+/).map(s => s.trim()).filter(Boolean);

  for (const sentence of sentences) {
    const sentenceLower = sentence.toLowerCase();
    const chartMatches = findMatches(sentenceLower, CHART_PATTERNS);
    const dimMatches = findMatches(sentenceLower, DIMENSION_PATTERNS);

    const metrics = [];
    for (const [key, meta] of Object.entries(METRIC_KEYWORDS)) {
      if (sentenceLower.includes(key)) {
        metrics.push({ ...meta, key });
      }
    }

    if (chartMatches.length > 0) {
      for (const chart of chartMatches) {
        visuals.push({
          type: chart.type,
          metrics: metrics.length > 0 ? metrics : [{ name: 'Value', format: 'number', agg: 'SUM', key: 'value' }],
          dimensions: dimMatches.length > 0 ? dimMatches.map(d => ({ name: d.dimension, isTime: d.isTime })) : [],
          title: buildTitle(chart.type, metrics, dimMatches),
        });
      }
    } else if (metrics.length > 0 && dimMatches.length > 0) {
      const isTimeDim = dimMatches.some(d => d.isTime);
      const suggestedType = isTimeDim ? 'lineChart' : 'clusteredColumnChart';
      visuals.push({
        type: suggestedType,
        metrics,
        dimensions: dimMatches.map(d => ({ name: d.dimension, isTime: d.isTime })),
        title: buildTitle(suggestedType, metrics, dimMatches),
      });
    }
  }

  // Deduplicate
  const seen = new Set();
  return visuals.filter(v => {
    const key = `${v.type}-${v.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildTitle(chartType, metrics, dimensions) {
  const metricNames = metrics.map(m => m.name).slice(0, 2).join(' & ');
  const dimNames = dimensions.map(d => d.name || d.dimension).slice(0, 1).join(', ');

  if (metricNames && dimNames) return `${metricNames} by ${dimNames}`;
  if (metricNames) return metricNames;
  return chartType.replace(/([A-Z])/g, ' $1').trim();
}

function extractKPIRequests(text) {
  const lower = text.toLowerCase();
  const kpis = [];

  const kpiTriggers = ['total', 'overall', 'show me the', 'display', 'average', 'sum of', 'count of'];
  for (const trigger of kpiTriggers) {
    if (lower.includes(trigger)) {
      for (const [key, meta] of Object.entries(METRIC_KEYWORDS)) {
        if (lower.includes(key)) {
          kpis.push({ ...meta, key });
        }
      }
    }
  }

  return [...new Map(kpis.map(k => [k.key, k])).values()];
}

export function parsePrompt(text) {
  if (!text || text.trim().length === 0) {
    return { dashboardType: null, visuals: [], kpis: [], style: STYLE_KEYWORDS.light, rawText: '' };
  }

  const lower = text.toLowerCase();

  // Detect dashboard type
  const dashboardMatches = findMatches(lower, DASHBOARD_TYPES);
  const dashboardType = dashboardMatches.length > 0 ? dashboardMatches[0] : null;

  // Extract explicit visual requests
  let visuals = extractVisualRequests(text);

  // Extract KPI/card requests
  let kpis = extractKPIRequests(text);

  // Detect style
  let style = STYLE_KEYWORDS.light;
  for (const [key, val] of Object.entries(STYLE_KEYWORDS)) {
    if (lower.includes(key)) {
      style = val;
      break;
    }
  }

  // If we have a dashboard type but no explicit visuals, use defaults
  if (dashboardType && visuals.length === 0) {
    const dt = dashboardType;
    const defaultVisuals = getDefaultVisualsForType(dt.type, dt.defaultMetrics, dt.defaultDimensions);
    visuals = defaultVisuals.visuals;
    if (kpis.length === 0) {
      kpis = defaultVisuals.kpis;
    }
  }

  // If still no visuals and no dashboard type, try to infer from metrics/dimensions alone
  if (visuals.length === 0 && !dashboardType) {
    const metrics = [];
    const dims = [];
    for (const [key, meta] of Object.entries(METRIC_KEYWORDS)) {
      if (lower.includes(key)) metrics.push({ ...meta, key });
    }
    const dimMatches = findMatches(lower, DIMENSION_PATTERNS);
    for (const d of dimMatches) dims.push({ name: d.dimension, isTime: d.isTime });

    if (metrics.length > 0) {
      if (dims.some(d => d.isTime)) {
        visuals.push({
          type: 'lineChart',
          metrics: metrics.slice(0, 2),
          dimensions: dims.filter(d => d.isTime).slice(0, 1),
          title: buildTitle('lineChart', metrics, dims),
        });
      }
      if (dims.some(d => !d.isTime)) {
        visuals.push({
          type: 'clusteredColumnChart',
          metrics: metrics.slice(0, 2),
          dimensions: dims.filter(d => !d.isTime).slice(0, 1),
          title: buildTitle('clusteredColumnChart', metrics, dims.filter(d => !d.isTime)),
        });
      }
      kpis = metrics.slice(0, 4).map(m => ({ ...m }));
    }
  }

  return {
    dashboardType: dashboardType ? dashboardType.type : null,
    visuals,
    kpis,
    style,
    rawText: text,
    defaultMetrics: dashboardType?.defaultMetrics || [],
    defaultDimensions: dashboardType?.defaultDimensions || [],
  };
}

function getDefaultVisualsForType(type, metrics, dimensions) {
  const configs = {
    sales: {
      visuals: [
        { type: 'lineChart', metrics: [{ name: 'Revenue', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Month', isTime: true }], title: 'Revenue Trend' },
        { type: 'clusteredColumnChart', metrics: [{ name: 'Units Sold', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Product Category', isTime: false }], title: 'Units by Product Category' },
        { type: 'pieChart', metrics: [{ name: 'Revenue', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Region', isTime: false }], title: 'Revenue by Region' },
        { type: 'barChart', metrics: [{ name: 'Revenue', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Sales Rep', isTime: false }], title: 'Top Sales Reps' },
        { type: 'tableVisual', metrics: [{ name: 'Revenue', format: 'currency', agg: 'SUM' }, { name: 'Units Sold', format: 'number', agg: 'SUM' }, { name: 'Profit', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Product Category', isTime: false }], title: 'Sales Detail' },
      ],
      kpis: [
        { name: 'Total Revenue', format: 'currency', agg: 'SUM' },
        { name: 'Units Sold', format: 'number', agg: 'SUM' },
        { name: 'Profit', format: 'currency', agg: 'SUM' },
        { name: 'Avg Order Value', format: 'currency', agg: 'AVG' },
      ],
    },
    finance: {
      visuals: [
        { type: 'comboChart', metrics: [{ name: 'Revenue', format: 'currency', agg: 'SUM' }, { name: 'Expenses', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Quarter', isTime: true }], title: 'Revenue vs Expenses' },
        { type: 'waterfallChart', metrics: [{ name: 'Net Income', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Department', isTime: false }], title: 'Net Income Waterfall' },
        { type: 'pieChart', metrics: [{ name: 'Expenses', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Department', isTime: false }], title: 'Expense Breakdown' },
        { type: 'lineChart', metrics: [{ name: 'Operating Margin', format: 'percent', agg: 'AVG' }], dimensions: [{ name: 'Quarter', isTime: true }], title: 'Operating Margin Trend' },
        { type: 'tableVisual', metrics: [{ name: 'Revenue', format: 'currency', agg: 'SUM' }, { name: 'Expenses', format: 'currency', agg: 'SUM' }, { name: 'Net Income', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Department', isTime: false }], title: 'Financial Summary' },
      ],
      kpis: [
        { name: 'Revenue', format: 'currency', agg: 'SUM' },
        { name: 'Net Income', format: 'currency', agg: 'SUM' },
        { name: 'Operating Margin', format: 'percent', agg: 'AVG' },
        { name: 'Expenses', format: 'currency', agg: 'SUM' },
      ],
    },
    hr: {
      visuals: [
        { type: 'clusteredColumnChart', metrics: [{ name: 'Headcount', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Department', isTime: false }], title: 'Headcount by Department' },
        { type: 'lineChart', metrics: [{ name: 'Turnover Rate', format: 'percent', agg: 'AVG' }], dimensions: [{ name: 'Month', isTime: true }], title: 'Turnover Rate Trend' },
        { type: 'pieChart', metrics: [{ name: 'Headcount', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Location', isTime: false }], title: 'Headcount by Location' },
        { type: 'barChart', metrics: [{ name: 'Avg Tenure', format: 'number', agg: 'AVG' }], dimensions: [{ name: 'Department', isTime: false }], title: 'Avg Tenure by Department' },
        { type: 'gauge', metrics: [{ name: 'Satisfaction', format: 'percent', agg: 'AVG' }], dimensions: [], title: 'Employee Satisfaction' },
      ],
      kpis: [
        { name: 'Headcount', format: 'number', agg: 'SUM' },
        { name: 'Turnover Rate', format: 'percent', agg: 'AVG' },
        { name: 'Open Positions', format: 'number', agg: 'SUM' },
        { name: 'Avg Tenure', format: 'number', agg: 'AVG' },
      ],
    },
    marketing: {
      visuals: [
        { type: 'lineChart', metrics: [{ name: 'Impressions', format: 'number', agg: 'SUM' }, { name: 'Clicks', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Month', isTime: true }], title: 'Traffic Trend' },
        { type: 'clusteredColumnChart', metrics: [{ name: 'Conversions', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Channel', isTime: false }], title: 'Conversions by Channel' },
        { type: 'donutChart', metrics: [{ name: 'Spend', format: 'currency', agg: 'SUM' }], dimensions: [{ name: 'Channel', isTime: false }], title: 'Spend Distribution' },
        { type: 'barChart', metrics: [{ name: 'ROI', format: 'percent', agg: 'AVG' }], dimensions: [{ name: 'Campaign', isTime: false }], title: 'Campaign ROI' },
        { type: 'funnel', metrics: [{ name: 'Count', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Stage', isTime: false }], title: 'Conversion Funnel' },
      ],
      kpis: [
        { name: 'Impressions', format: 'number', agg: 'SUM' },
        { name: 'Clicks', format: 'number', agg: 'SUM' },
        { name: 'CTR', format: 'percent', agg: 'AVG' },
        { name: 'ROAS', format: 'number', agg: 'AVG' },
      ],
    },
    operations: {
      visuals: [
        { type: 'lineChart', metrics: [{ name: 'Throughput', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Week', isTime: true }], title: 'Throughput Trend' },
        { type: 'clusteredColumnChart', metrics: [{ name: 'Efficiency', format: 'percent', agg: 'AVG' }], dimensions: [{ name: 'Facility', isTime: false }], title: 'Efficiency by Facility' },
        { type: 'gauge', metrics: [{ name: 'Defect Rate', format: 'percent', agg: 'AVG' }], dimensions: [], title: 'Defect Rate' },
        { type: 'barChart', metrics: [{ name: 'Lead Time', format: 'number', agg: 'AVG' }], dimensions: [{ name: 'Product Line', isTime: false }], title: 'Lead Time by Product Line' },
        { type: 'tableVisual', metrics: [{ name: 'Throughput', format: 'number', agg: 'SUM' }, { name: 'Efficiency', format: 'percent', agg: 'AVG' }, { name: 'Defect Rate', format: 'percent', agg: 'AVG' }], dimensions: [{ name: 'Facility', isTime: false }], title: 'Operations Summary' },
      ],
      kpis: [
        { name: 'Throughput', format: 'number', agg: 'SUM' },
        { name: 'Efficiency', format: 'percent', agg: 'AVG' },
        { name: 'Defect Rate', format: 'percent', agg: 'AVG' },
        { name: 'Lead Time', format: 'number', agg: 'AVG' },
      ],
    },
    project: {
      visuals: [
        { type: 'clusteredColumnChart', metrics: [{ name: 'Tasks Completed', format: 'number', agg: 'SUM' }], dimensions: [{ name: 'Sprint', isTime: true }], title: 'Tasks per Sprint' },
        { type: 'pieChart', metrics: [{ name: 'Tasks', format: 'number', agg: 'COUNT' }], dimensions: [{ name: 'Status', isTime: false }], title: 'Task Status Distribution' },
        { type: 'barChart', metrics: [{ name: 'Velocity', format: 'number', agg: 'AVG' }], dimensions: [{ name: 'Team', isTime: false }], title: 'Team Velocity' },
        { type: 'gauge', metrics: [{ name: 'On-Time Rate', format: 'percent', agg: 'AVG' }], dimensions: [], title: 'On-Time Delivery Rate' },
      ],
      kpis: [
        { name: 'Tasks Completed', format: 'number', agg: 'SUM' },
        { name: 'On-Time Rate', format: 'percent', agg: 'AVG' },
        { name: 'Budget Used', format: 'percent', agg: 'AVG' },
        { name: 'Velocity', format: 'number', agg: 'AVG' },
      ],
    },
    customer: {
      visuals: [
        { type: 'lineChart', metrics: [{ name: 'Tickets', format: 'number', agg: 'COUNT' }], dimensions: [{ name: 'Month', isTime: true }], title: 'Ticket Volume Trend' },
        { type: 'clusteredColumnChart', metrics: [{ name: 'Resolution Time', format: 'number', agg: 'AVG' }], dimensions: [{ name: 'Category', isTime: false }], title: 'Resolution Time by Category' },
        { type: 'gauge', metrics: [{ name: 'CSAT Score', format: 'percent', agg: 'AVG' }], dimensions: [], title: 'Customer Satisfaction' },
        { type: 'barChart', metrics: [{ name: 'Tickets', format: 'number', agg: 'COUNT' }], dimensions: [{ name: 'Agent', isTime: false }], title: 'Tickets by Agent' },
        { type: 'pieChart', metrics: [{ name: 'Tickets', format: 'number', agg: 'COUNT' }], dimensions: [{ name: 'Priority', isTime: false }], title: 'Tickets by Priority' },
      ],
      kpis: [
        { name: 'Total Tickets', format: 'number', agg: 'COUNT' },
        { name: 'Avg Resolution Time', format: 'number', agg: 'AVG' },
        { name: 'CSAT Score', format: 'percent', agg: 'AVG' },
        { name: 'NPS', format: 'number', agg: 'AVG' },
      ],
    },
  };

  return configs[type] || configs.sales;
}

export default { parsePrompt };
