import { parsePrompt } from './nlpParser';
import { generateDaxMeasures } from './daxGenerator';
import { generateSampleData, generateKPIValue, computeDataFromRows } from './sampleData';

const PBI_COLORS = ['#118DFF', '#12239E', '#E66C37', '#6B007B', '#E044A7', '#744EC2', '#D9B300', '#D64550'];
const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;
const PADDING = 16;
const KPI_HEIGHT = 100;
const KPI_GAP = 12;

export function generateDashboard(prompt, uploadedData, referenceImage, selectedTemplate) {
  const parsed = parsePrompt(prompt || '');

  // Override with template if selected
  if (selectedTemplate && !parsed.dashboardType) {
    const templateParsed = parsePrompt(`${selectedTemplate} dashboard`);
    if (templateParsed.visuals.length > 0) {
      parsed.visuals = templateParsed.visuals;
      parsed.kpis = templateParsed.kpis;
      parsed.dashboardType = templateParsed.dashboardType;
    }
  }

  // If data is uploaded, merge data-driven suggestions
  let dataVisuals = [];
  let dataKpis = [];
  let dataColumns = [];
  if (uploadedData?.analysis) {
    const { suggestedVisuals, measures, dimensions, columnMeta } = uploadedData.analysis;
    dataVisuals = suggestedVisuals.visuals || [];
    dataKpis = suggestedVisuals.kpis || [];
    dataColumns = Object.values(columnMeta).map(c => ({
      name: c.name,
      type: c.type,
    }));

    // If no NLP visuals, use data-driven
    if (parsed.visuals.length === 0) {
      parsed.visuals = dataVisuals;
    }
    if (parsed.kpis.length === 0) {
      parsed.kpis = dataKpis;
    }
  }

  // Fallback: if still no visuals, create a default sales dashboard
  if (parsed.visuals.length === 0) {
    const fallback = parsePrompt('sales dashboard');
    parsed.visuals = fallback.visuals;
    parsed.kpis = fallback.kpis;
    parsed.dashboardType = fallback.dashboardType || 'sales';
  }

  // Extract image colors if reference provided
  let themeColors = PBI_COLORS;
  if (referenceImage?.colors && referenceImage.colors.length > 0) {
    themeColors = referenceImage.colors.slice(0, 8);
    while (themeColors.length < 8) themeColors.push(PBI_COLORS[themeColors.length]);
  }

  // Build layout
  const kpiCards = buildKPICards(parsed.kpis, uploadedData);
  const visualLayouts = buildVisualLayout(parsed.visuals, kpiCards.length > 0);

  // Generate data for each visual
  const visualsWithData = visualLayouts.map((v, i) => ({
    ...v,
    id: `visual_${i}`,
    data: uploadedData?.rows
      ? computeDataFromRows(uploadedData.rows, v)
      : generateSampleData(v),
    colors: themeColors,
  }));

  const kpiCardsWithData = kpiCards.map((k, i) => ({
    ...k,
    id: `kpi_${i}`,
    data: uploadedData?.rows
      ? computeKPIFromData(uploadedData.rows, k)
      : generateKPIValue(k),
    colors: themeColors,
  }));

  // Build data model
  const tableName = uploadedData?.fileName
    ? uploadedData.fileName.replace(/\.(csv|xlsx|xls)$/i, '').replace(/[^a-zA-Z0-9_]/g, '_')
    : parsed.dashboardType ? `${parsed.dashboardType}_data` : 'Data';

  const columns = dataColumns.length > 0
    ? dataColumns
    : inferColumnsFromVisuals(parsed.visuals, parsed.kpis);

  const dataModel = {
    tables: [{
      name: tableName,
      columns,
    }],
    visuals: parsed.visuals,
    kpis: parsed.kpis,
  };

  const daxMeasures = generateDaxMeasures(dataModel);

  // Determine title
  const dashboardTitle = buildDashboardTitle(parsed, uploadedData);

  return {
    pages: [{
      name: 'Page 1',
      displayName: dashboardTitle,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      visuals: visualsWithData,
      kpis: kpiCardsWithData,
    }],
    dataModel: {
      tableName,
      columns,
      measures: daxMeasures,
    },
    theme: {
      colors: themeColors,
      background: parsed.style?.background || '#F2F2F2',
      cardBackground: parsed.style?.cardBg || '#FFFFFF',
      textColor: parsed.style?.textColor || '#333333',
      fontFamily: "'Segoe UI', 'wf_segoe-ui_normal', helvetica, arial, sans-serif",
    },
    metadata: {
      dashboardType: parsed.dashboardType,
      prompt: prompt || '',
      hasData: !!uploadedData,
      generatedAt: new Date().toISOString(),
    },
  };
}

function buildKPICards(kpis, uploadedData) {
  if (!kpis || kpis.length === 0) return [];
  return kpis.slice(0, 4).map(kpi => ({
    type: 'card',
    title: kpi.name,
    metrics: [kpi],
    dimensions: [],
    format: kpi.format || 'number',
  }));
}

function buildVisualLayout(visuals, hasKpis) {
  if (!visuals || visuals.length === 0) return [];

  const topOffset = hasKpis ? KPI_HEIGHT + PADDING * 2 : PADDING;
  const availableHeight = CANVAS_HEIGHT - topOffset - PADDING;
  const availableWidth = CANVAS_WIDTH - PADDING * 2;

  const count = visuals.length;
  const layouts = [];

  if (count === 1) {
    layouts.push({
      ...visuals[0],
      x: PADDING,
      y: topOffset,
      width: availableWidth,
      height: availableHeight,
    });
  } else if (count === 2) {
    const halfW = (availableWidth - PADDING) / 2;
    layouts.push({
      ...visuals[0],
      x: PADDING,
      y: topOffset,
      width: halfW,
      height: availableHeight,
    });
    layouts.push({
      ...visuals[1],
      x: PADDING + halfW + PADDING,
      y: topOffset,
      width: halfW,
      height: availableHeight,
    });
  } else if (count === 3) {
    const halfW = (availableWidth - PADDING) / 2;
    const halfH = (availableHeight - PADDING) / 2;
    // Top row: 2 visuals
    layouts.push({
      ...visuals[0],
      x: PADDING,
      y: topOffset,
      width: halfW,
      height: halfH,
    });
    layouts.push({
      ...visuals[1],
      x: PADDING + halfW + PADDING,
      y: topOffset,
      width: halfW,
      height: halfH,
    });
    // Bottom row: 1 full width
    layouts.push({
      ...visuals[2],
      x: PADDING,
      y: topOffset + halfH + PADDING,
      width: availableWidth,
      height: halfH,
    });
  } else if (count === 4) {
    const halfW = (availableWidth - PADDING) / 2;
    const halfH = (availableHeight - PADDING) / 2;
    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      layouts.push({
        ...visuals[i],
        x: PADDING + col * (halfW + PADDING),
        y: topOffset + row * (halfH + PADDING),
        width: halfW,
        height: halfH,
      });
    }
  } else {
    // 5+ visuals: 2-3 per row
    const cols = count <= 6 ? 3 : 3;
    const rows = Math.ceil(count / cols);
    const cellW = (availableWidth - (cols - 1) * PADDING) / cols;
    const cellH = (availableHeight - (rows - 1) * PADDING) / rows;

    for (let i = 0; i < count && i < 9; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      layouts.push({
        ...visuals[i],
        x: PADDING + col * (cellW + PADDING),
        y: topOffset + row * (cellH + PADDING),
        width: cellW,
        height: cellH,
      });
    }
  }

  return layouts;
}

function computeKPIFromData(rows, kpi) {
  const metricName = kpi.metrics?.[0]?.name || kpi.title;
  const columns = Object.keys(rows[0] || {});
  const col = findBestColumn(columns, metricName);

  if (!col) return generateKPIValue(kpi);

  const values = rows.map(r => parseFloat(String(r[col] || 0).replace(/[$,%\s]/g, ''))).filter(v => !isNaN(v));
  if (values.length === 0) return generateKPIValue(kpi);

  const agg = kpi.metrics?.[0]?.agg || 'SUM';
  let value;
  switch (agg) {
    case 'AVG':
      value = values.reduce((a, b) => a + b, 0) / values.length;
      break;
    case 'COUNT':
      value = values.length;
      break;
    case 'MIN':
      value = Math.min(...values);
      break;
    case 'MAX':
      value = Math.max(...values);
      break;
    default:
      value = values.reduce((a, b) => a + b, 0);
  }

  const half = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, half);
  const secondHalf = values.slice(half);
  const firstSum = firstHalf.reduce((a, b) => a + b, 0);
  const secondSum = secondHalf.reduce((a, b) => a + b, 0);
  const change = firstSum > 0 ? (secondSum - firstSum) / firstSum : 0;

  return {
    name: metricName,
    value: Math.round(value * 100) / 100,
    change: Math.round(change * 100) / 100,
    format: kpi.format || kpi.metrics?.[0]?.format || 'number',
  };
}

function findBestColumn(columns, name) {
  const lower = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  let match = columns.find(c => c.toLowerCase().replace(/[^a-z0-9]/g, '') === lower);
  if (match) return match;

  match = columns.find(c => c.toLowerCase().includes(lower) || lower.includes(c.toLowerCase().replace(/[^a-z0-9]/g, '')));
  if (match) return match;

  const words = name.toLowerCase().split(/\s+/);
  match = columns.find(c => words.some(w => w.length > 2 && c.toLowerCase().includes(w)));
  return match;
}

function inferColumnsFromVisuals(visuals, kpis) {
  const cols = new Map();

  for (const visual of visuals) {
    for (const metric of (visual.metrics || [])) {
      if (!cols.has(metric.name)) {
        cols.set(metric.name, {
          name: metric.name,
          type: metric.format === 'currency' ? 'currency' : metric.format === 'percent' ? 'percent' : 'number',
        });
      }
    }
    for (const dim of (visual.dimensions || [])) {
      if (!cols.has(dim.name)) {
        cols.set(dim.name, {
          name: dim.name,
          type: dim.isTime ? 'date' : 'text',
        });
      }
    }
  }

  for (const kpi of (kpis || [])) {
    if (!cols.has(kpi.name)) {
      cols.set(kpi.name, {
        name: kpi.name,
        type: kpi.format === 'currency' ? 'currency' : kpi.format === 'percent' ? 'percent' : 'number',
      });
    }
  }

  return Array.from(cols.values());
}

function buildDashboardTitle(parsed, uploadedData) {
  if (parsed.dashboardType) {
    const typeMap = {
      sales: 'Sales Dashboard',
      finance: 'Financial Dashboard',
      hr: 'HR Analytics Dashboard',
      marketing: 'Marketing Dashboard',
      operations: 'Operations Dashboard',
      project: 'Project Dashboard',
      customer: 'Customer Service Dashboard',
    };
    return typeMap[parsed.dashboardType] || 'Dashboard';
  }

  if (uploadedData?.fileName) {
    return uploadedData.fileName.replace(/\.(csv|xlsx|xls)$/i, '') + ' Dashboard';
  }

  return 'Dashboard';
}
