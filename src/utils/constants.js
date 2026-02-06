// Power BI Default Theme Colors
export const POWERBI_COLORS = [
  '#118DFF', '#12239E', '#E66C37', '#6B007B',
  '#E044A7', '#744EC2', '#D9B300', '#D64550',
  '#01B8AA', '#FD625E', '#F2C80F', '#5F6B6D',
  '#8AD4EB', '#FE9666', '#A66999', '#3599B8',
];

export const POWERBI_THEMES = {
  default: {
    name: 'Default',
    colors: ['#118DFF', '#12239E', '#E66C37', '#6B007B', '#E044A7', '#744EC2', '#D9B300', '#D64550'],
    background: '#F2F2F2',
    cardBackground: '#FFFFFF',
    foreground: '#252423',
    secondaryText: '#605E5C',
  },
  city_park: {
    name: 'City Park',
    colors: ['#72B845', '#3B6E23', '#F0C75E', '#D9522B', '#5B9BD5', '#F28E2B', '#76B7B2', '#E15759'],
    background: '#F5F5F0',
    cardBackground: '#FFFFFF',
    foreground: '#333333',
    secondaryText: '#666666',
  },
  executive: {
    name: 'Executive',
    colors: ['#3B3689', '#7B68EE', '#4169E1', '#483D8B', '#6A5ACD', '#9370DB', '#8A2BE2', '#9932CC'],
    background: '#EEEEF1',
    cardBackground: '#FFFFFF',
    foreground: '#1E1E3F',
    secondaryText: '#555577',
  },
  innovation: {
    name: 'Innovation',
    colors: ['#00B7C3', '#0078D4', '#8764B8', '#00CC6A', '#FFB900', '#E74856', '#F7630C', '#FF8C00'],
    background: '#F0F4F8',
    cardBackground: '#FFFFFF',
    foreground: '#1B1B1F',
    secondaryText: '#4A4A5A',
  },
  sunset: {
    name: 'Sunset',
    colors: ['#D64550', '#E66C37', '#D9B300', '#744EC2', '#118DFF', '#E044A7', '#01B8AA', '#5F6B6D'],
    background: '#FAF3F0',
    cardBackground: '#FFFFFF',
    foreground: '#3D2C2C',
    secondaryText: '#8B7474',
  },
};

// Visual type definitions
export const VISUAL_TYPES = {
  clusteredBar: {
    name: 'Clustered Bar Chart',
    icon: 'BarChart3',
    category: 'bar',
    dataWells: {
      axis: { label: 'Axis', maxFields: 1, accepts: ['text', 'date'] },
      values: { label: 'Values', maxFields: 5, accepts: ['number'] },
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
    },
  },
  stackedBar: {
    name: 'Stacked Bar Chart',
    icon: 'BarChart3',
    category: 'bar',
    dataWells: {
      axis: { label: 'Axis', maxFields: 1, accepts: ['text', 'date'] },
      values: { label: 'Values', maxFields: 5, accepts: ['number'] },
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
    },
  },
  clusteredColumn: {
    name: 'Clustered Column Chart',
    icon: 'BarChart2',
    category: 'bar',
    dataWells: {
      axis: { label: 'Axis', maxFields: 1, accepts: ['text', 'date'] },
      values: { label: 'Values', maxFields: 5, accepts: ['number'] },
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
    },
  },
  stackedColumn: {
    name: 'Stacked Column Chart',
    icon: 'BarChart2',
    category: 'bar',
    dataWells: {
      axis: { label: 'Axis', maxFields: 1, accepts: ['text', 'date'] },
      values: { label: 'Values', maxFields: 5, accepts: ['number'] },
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
    },
  },
  line: {
    name: 'Line Chart',
    icon: 'LineChart',
    category: 'line',
    dataWells: {
      axis: { label: 'Axis', maxFields: 1, accepts: ['text', 'date'] },
      values: { label: 'Values', maxFields: 5, accepts: ['number'] },
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
    },
  },
  area: {
    name: 'Area Chart',
    icon: 'AreaChart',
    category: 'line',
    dataWells: {
      axis: { label: 'Axis', maxFields: 1, accepts: ['text', 'date'] },
      values: { label: 'Values', maxFields: 5, accepts: ['number'] },
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
    },
  },
  pie: {
    name: 'Pie Chart',
    icon: 'PieChart',
    category: 'pie',
    dataWells: {
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
      values: { label: 'Values', maxFields: 1, accepts: ['number'] },
    },
  },
  donut: {
    name: 'Donut Chart',
    icon: 'PieChart',
    category: 'pie',
    dataWells: {
      legend: { label: 'Legend', maxFields: 1, accepts: ['text'] },
      values: { label: 'Values', maxFields: 1, accepts: ['number'] },
    },
  },
  card: {
    name: 'Card',
    icon: 'CreditCard',
    category: 'kpi',
    dataWells: {
      values: { label: 'Fields', maxFields: 1, accepts: ['number', 'text'] },
    },
  },
  multiRowCard: {
    name: 'Multi-row Card',
    icon: 'LayoutList',
    category: 'kpi',
    dataWells: {
      values: { label: 'Fields', maxFields: 6, accepts: ['number', 'text', 'date'] },
    },
  },
  table: {
    name: 'Table',
    icon: 'Table',
    category: 'table',
    dataWells: {
      values: { label: 'Columns', maxFields: 10, accepts: ['number', 'text', 'date'] },
    },
  },
  gauge: {
    name: 'Gauge',
    icon: 'Gauge',
    category: 'kpi',
    dataWells: {
      values: { label: 'Value', maxFields: 1, accepts: ['number'] },
      target: { label: 'Target Value', maxFields: 1, accepts: ['number'] },
    },
  },
  treemap: {
    name: 'Treemap',
    icon: 'LayoutGrid',
    category: 'other',
    dataWells: {
      category: { label: 'Category', maxFields: 1, accepts: ['text'] },
      values: { label: 'Values', maxFields: 1, accepts: ['number'] },
    },
  },
  kpi: {
    name: 'KPI',
    icon: 'TrendingUp',
    category: 'kpi',
    dataWells: {
      values: { label: 'Indicator', maxFields: 1, accepts: ['number'] },
      target: { label: 'Target', maxFields: 1, accepts: ['number'] },
      axis: { label: 'Trend Axis', maxFields: 1, accepts: ['date'] },
    },
  },
};

// Aggregation types
export const AGGREGATIONS = {
  sum: { label: 'Sum', fn: (values) => values.reduce((a, b) => a + b, 0) },
  average: { label: 'Average', fn: (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0 },
  count: { label: 'Count', fn: (values) => values.length },
  min: { label: 'Min', fn: (values) => Math.min(...values) },
  max: { label: 'Max', fn: (values) => Math.max(...values) },
  distinctCount: { label: 'Distinct Count', fn: (values) => new Set(values).size },
};

// Default visual dimensions (percentage of canvas)
export const DEFAULT_VISUAL_SIZE = {
  w: 33,
  h: 45,
};

// Canvas grid snap interval (percentage)
export const GRID_SNAP = 1;

// Power BI Font Stack
export const POWERBI_FONT = "'Segoe UI', 'wf_segoe-ui_normal', 'Helvetica Neue', Helvetica, Arial, sans-serif";

// Sample dataset for demo
export const SAMPLE_DATASET = {
  id: 'sample-sales',
  name: 'Sales Data',
  columns: [
    { name: 'Region', type: 'text' },
    { name: 'Product', type: 'text' },
    { name: 'Category', type: 'text' },
    { name: 'Revenue', type: 'number' },
    { name: 'Units', type: 'number' },
    { name: 'Profit', type: 'number' },
    { name: 'Date', type: 'date' },
    { name: 'Quarter', type: 'text' },
  ],
  rows: [
    { Region: 'North', Product: 'Widget A', Category: 'Electronics', Revenue: 45000, Units: 150, Profit: 12000, Date: '2024-01-15', Quarter: 'Q1' },
    { Region: 'South', Product: 'Widget B', Category: 'Hardware', Revenue: 38000, Units: 120, Profit: 9500, Date: '2024-01-20', Quarter: 'Q1' },
    { Region: 'East', Product: 'Widget A', Category: 'Electronics', Revenue: 52000, Units: 180, Profit: 14000, Date: '2024-02-10', Quarter: 'Q1' },
    { Region: 'West', Product: 'Widget C', Category: 'Software', Revenue: 41000, Units: 130, Profit: 11000, Date: '2024-02-15', Quarter: 'Q1' },
    { Region: 'North', Product: 'Widget B', Category: 'Hardware', Revenue: 47000, Units: 160, Profit: 12500, Date: '2024-03-05', Quarter: 'Q1' },
    { Region: 'South', Product: 'Widget A', Category: 'Electronics', Revenue: 35000, Units: 110, Profit: 9000, Date: '2024-04-20', Quarter: 'Q2' },
    { Region: 'East', Product: 'Widget C', Category: 'Software', Revenue: 55000, Units: 190, Profit: 15000, Date: '2024-05-10', Quarter: 'Q2' },
    { Region: 'West', Product: 'Widget B', Category: 'Hardware', Revenue: 43000, Units: 140, Profit: 11500, Date: '2024-06-05', Quarter: 'Q2' },
    { Region: 'North', Product: 'Widget C', Category: 'Software', Revenue: 49000, Units: 170, Profit: 13000, Date: '2024-07-15', Quarter: 'Q3' },
    { Region: 'South', Product: 'Widget C', Category: 'Software', Revenue: 37000, Units: 115, Profit: 9800, Date: '2024-08-20', Quarter: 'Q3' },
    { Region: 'East', Product: 'Widget B', Category: 'Hardware', Revenue: 58000, Units: 200, Profit: 16000, Date: '2024-09-10', Quarter: 'Q3' },
    { Region: 'West', Product: 'Widget A', Category: 'Electronics', Revenue: 44000, Units: 145, Profit: 12000, Date: '2024-10-05', Quarter: 'Q4' },
    { Region: 'North', Product: 'Widget A', Category: 'Electronics', Revenue: 51000, Units: 175, Profit: 14000, Date: '2024-11-15', Quarter: 'Q4' },
    { Region: 'South', Product: 'Widget B', Category: 'Hardware', Revenue: 39000, Units: 125, Profit: 10000, Date: '2024-11-20', Quarter: 'Q4' },
    { Region: 'East', Product: 'Widget A', Category: 'Electronics', Revenue: 56000, Units: 195, Profit: 15500, Date: '2024-12-10', Quarter: 'Q4' },
    { Region: 'West', Product: 'Widget C', Category: 'Software', Revenue: 42000, Units: 135, Profit: 11200, Date: '2024-12-25', Quarter: 'Q4' },
  ],
};
