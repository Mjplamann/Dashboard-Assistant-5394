const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
const REGIONS = ['North', 'South', 'East', 'West', 'Central'];
const CATEGORIES = ['Electronics', 'Clothing', 'Food & Beverage', 'Home & Garden', 'Sports'];
const DEPARTMENTS = ['Engineering', 'Sales', 'Marketing', 'Finance', 'HR', 'Operations'];
const CHANNELS = ['Email', 'Social Media', 'Search', 'Display', 'Direct'];
const AGENTS = ['Alice Johnson', 'Bob Smith', 'Carol Davis', 'David Wilson', 'Eva Brown'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const STATUSES = ['Completed', 'In Progress', 'To Do', 'Blocked'];
const FACILITIES = ['Plant A', 'Plant B', 'Plant C', 'Plant D'];
const PRODUCT_LINES = ['Standard', 'Premium', 'Economy', 'Custom'];
const CAMPAIGNS = ['Spring Sale', 'Summer Promo', 'Back to School', 'Holiday Campaign', 'Year End'];
const SALES_REPS = ['James Miller', 'Sarah Garcia', 'Mike Chen', 'Lisa Park', 'Tom Brown', 'Amy White'];
const LOCATIONS = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia'];
const JOB_LEVELS = ['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Director'];

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min, max, decimals = 1) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function generateTimeSeries(dimension, count) {
  if (dimension === 'Month' || dimension === 'Date') return MONTHS.slice(0, count || 12);
  if (dimension === 'Quarter') return QUARTERS;
  if (dimension === 'Week') return Array.from({ length: count || 12 }, (_, i) => `Week ${i + 1}`);
  if (dimension === 'Year') return ['2021', '2022', '2023', '2024', '2025'];
  if (dimension === 'Sprint') return Array.from({ length: count || 8 }, (_, i) => `Sprint ${i + 1}`);
  return MONTHS;
}

function getDimensionValues(dimension) {
  const map = {
    Region: REGIONS,
    'Product Category': CATEGORIES,
    Category: CATEGORIES,
    Department: DEPARTMENTS,
    Channel: CHANNELS,
    Agent: AGENTS,
    Priority: PRIORITIES,
    Status: STATUSES,
    Facility: FACILITIES,
    'Product Line': PRODUCT_LINES,
    Campaign: CAMPAIGNS,
    'Sales Rep': SALES_REPS,
    Location: LOCATIONS,
    'Job Level': JOB_LEVELS,
    Team: ['Alpha', 'Beta', 'Gamma', 'Delta'],
    Stage: ['Awareness', 'Interest', 'Consideration', 'Intent', 'Purchase'],
  };
  return map[dimension] || ['Category A', 'Category B', 'Category C', 'Category D', 'Category E'];
}

function generateMetricValue(metricName, format) {
  const lower = (metricName || '').toLowerCase();

  if (format === 'percent' || lower.includes('rate') || lower.includes('margin') || lower.includes('ctr') || lower.includes('efficiency') || lower.includes('satisfaction')) {
    return randFloat(0.1, 0.95, 2);
  }

  if (format === 'currency' || lower.includes('revenue') || lower.includes('sales') || lower.includes('profit') || lower.includes('cost') || lower.includes('expense') || lower.includes('income') || lower.includes('budget') || lower.includes('spend')) {
    return rand(10000, 500000);
  }

  if (lower.includes('count') || lower.includes('headcount') || lower.includes('tickets') || lower.includes('orders') || lower.includes('units') || lower.includes('customers') || lower.includes('tasks') || lower.includes('impressions')) {
    return rand(50, 5000);
  }

  if (lower.includes('clicks')) return rand(100, 10000);
  if (lower.includes('conversions')) return rand(10, 500);
  if (lower.includes('score') || lower.includes('nps')) return rand(1, 100);
  if (lower.includes('time') || lower.includes('tenure')) return randFloat(1, 48, 1);
  if (lower.includes('velocity')) return rand(10, 80);
  if (lower.includes('throughput')) return rand(100, 5000);
  if (lower.includes('roas') || lower.includes('roi')) return randFloat(1, 10, 1);
  if (lower.includes('lead time')) return randFloat(1, 30, 1);

  return rand(100, 10000);
}

export function generateSampleData(visual) {
  const { type, metrics, dimensions } = visual;

  if (!metrics || metrics.length === 0) return [];

  const primaryMetric = metrics[0];
  const primaryDim = dimensions && dimensions.length > 0 ? dimensions[0] : null;

  // For gauge/card types, return single value
  if (type === 'card' || type === 'kpi') {
    return [{ name: primaryMetric.name, value: generateMetricValue(primaryMetric.name, primaryMetric.format) }];
  }

  if (type === 'gauge') {
    const val = primaryMetric.format === 'percent' ? randFloat(0.3, 0.9, 2) : rand(50, 95);
    return [{ name: primaryMetric.name, value: val, target: primaryMetric.format === 'percent' ? 0.85 : 90 }];
  }

  if (type === 'funnel') {
    const stages = primaryDim ? getDimensionValues(primaryDim.name) : ['Leads', 'Qualified', 'Proposal', 'Negotiation', 'Closed'];
    let current = rand(5000, 10000);
    return stages.map(stage => {
      const val = current;
      current = Math.max(Math.floor(current * randFloat(0.5, 0.85, 2)), 10);
      return { name: stage, value: val };
    });
  }

  // For charts with dimensions
  if (primaryDim) {
    const isTime = primaryDim.isTime;
    const dimValues = isTime
      ? generateTimeSeries(primaryDim.name)
      : getDimensionValues(primaryDim.name);

    return dimValues.map(dimVal => {
      const row = { name: dimVal };
      for (const metric of metrics) {
        row[metric.name] = generateMetricValue(metric.name, metric.format);
      }
      return row;
    });
  }

  // Fallback
  return Array.from({ length: 6 }, (_, i) => {
    const row = { name: `Item ${i + 1}` };
    for (const metric of metrics) {
      row[metric.name] = generateMetricValue(metric.name, metric.format);
    }
    return row;
  });
}

export function generateKPIValue(kpi) {
  const value = generateMetricValue(kpi.name, kpi.format);
  const change = randFloat(-0.15, 0.25, 2);
  return {
    name: kpi.name,
    value,
    change,
    format: kpi.format || 'number',
    previousValue: kpi.format === 'percent' ? value - change : Math.round(value * (1 - change)),
  };
}

export function generateTableData(visual, rowCount = 10) {
  const { metrics, dimensions } = visual;
  const primaryDim = dimensions && dimensions.length > 0 ? dimensions[0] : null;
  const dimValues = primaryDim ? getDimensionValues(primaryDim.name) : ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'];

  const rows = [];
  for (let i = 0; i < Math.min(rowCount, dimValues.length); i++) {
    const row = {};
    if (primaryDim) {
      row[primaryDim.name] = dimValues[i];
    }
    for (const metric of (metrics || [])) {
      row[metric.name] = generateMetricValue(metric.name, metric.format);
    }
    rows.push(row);
  }
  return rows;
}

export function computeDataFromRows(rows, visual) {
  if (!rows || rows.length === 0) return generateSampleData(visual);

  const { metrics, dimensions, type } = visual;
  const primaryMetric = metrics?.[0];
  const primaryDim = dimensions?.[0];

  if (!primaryMetric) return [];

  const metricCol = findColumn(Object.keys(rows[0]), primaryMetric.name);
  const dimCol = primaryDim ? findColumn(Object.keys(rows[0]), primaryDim.name) : null;

  if (type === 'card' || type === 'kpi') {
    if (metricCol) {
      const values = rows.map(r => parseFloat(String(r[metricCol] || 0).replace(/[$,%\s]/g, ''))).filter(v => !isNaN(v));
      const agg = primaryMetric.agg === 'AVG'
        ? values.reduce((a, b) => a + b, 0) / values.length
        : values.reduce((a, b) => a + b, 0);
      return [{ name: primaryMetric.name, value: Math.round(agg * 100) / 100 }];
    }
    return generateSampleData(visual);
  }

  if (type === 'gauge') {
    if (metricCol) {
      const values = rows.map(r => parseFloat(String(r[metricCol] || 0).replace(/[$,%\s]/g, ''))).filter(v => !isNaN(v));
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      return [{ name: primaryMetric.name, value: Math.round(avg * 100) / 100, target: Math.round(avg * 1.1 * 100) / 100 }];
    }
    return generateSampleData(visual);
  }

  if (dimCol && metricCol) {
    const groups = {};
    for (const row of rows) {
      const dim = String(row[dimCol] || 'Unknown');
      const val = parseFloat(String(row[metricCol] || 0).replace(/[$,%\s]/g, ''));
      if (!groups[dim]) groups[dim] = { sum: 0, count: 0, values: [] };
      if (!isNaN(val)) {
        groups[dim].sum += val;
        groups[dim].count++;
        groups[dim].values.push(val);
      }
    }

    const result = Object.entries(groups).map(([dim, data]) => {
      const entry = { name: dim };
      for (const metric of metrics) {
        const mc = findColumn(Object.keys(rows[0]), metric.name);
        if (mc && mc !== dimCol) {
          const vals = rows.filter(r => String(r[dimCol]) === dim).map(r => parseFloat(String(r[mc] || 0).replace(/[$,%\s]/g, ''))).filter(v => !isNaN(v));
          entry[metric.name] = metric.agg === 'AVG'
            ? Math.round((vals.reduce((a, b) => a + b, 0) / (vals.length || 1)) * 100) / 100
            : Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100;
        } else {
          entry[metric.name] = metric.agg === 'AVG'
            ? Math.round((data.sum / (data.count || 1)) * 100) / 100
            : Math.round(data.sum * 100) / 100;
        }
      }
      return entry;
    });

    return result.sort((a, b) => (b[metrics[0].name] || 0) - (a[metrics[0].name] || 0)).slice(0, 20);
  }

  return generateSampleData(visual);
}

function findColumn(columns, name) {
  const lower = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  let match = columns.find(c => c.toLowerCase().replace(/[^a-z0-9]/g, '') === lower);
  if (match) return match;

  match = columns.find(c => {
    const cl = c.toLowerCase();
    return cl.includes(lower) || lower.includes(cl.replace(/[^a-z0-9]/g, ''));
  });
  if (match) return match;

  const words = name.toLowerCase().split(/\s+/);
  match = columns.find(c => {
    const cl = c.toLowerCase();
    return words.some(w => w.length > 2 && cl.includes(w));
  });
  return match;
}
