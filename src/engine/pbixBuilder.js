import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { generateDataModelSchema } from './daxGenerator';

function generateGuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function generateVisualId() {
  return Array.from({ length: 16 }, () => Math.random().toString(36).charAt(2)).join('');
}

export async function buildPBIX(dashboard) {
  const zip = new JSZip();
  const reportId = generateGuid();

  // [Content_Types].xml
  zip.file('[Content_Types].xml', buildContentTypes());

  // Version
  zip.file('Version', '2.0');

  // SecurityBindings (empty)
  zip.file('SecurityBindings', new Uint8Array(0));

  // Metadata
  zip.file('Metadata', JSON.stringify({
    version: '1.0',
    type: 2,
    id: reportId,
  }));

  // Settings
  zip.file('Settings', JSON.stringify({
    version: '1.0',
  }));

  // DataModelSchema
  const { tableName, columns, measures } = dashboard.dataModel;
  const dataModelSchema = generateDataModelSchema(tableName, columns, measures);
  zip.file('DataModelSchema', JSON.stringify(dataModelSchema, null, 2));

  // Report/Layout
  const layout = buildReportLayout(dashboard, reportId);
  zip.file('Report/Layout', JSON.stringify(layout));

  // Report/StaticResources/SharedResources/BaseThemes/CY24SU06.json
  const theme = buildThemeFile(dashboard.theme);
  zip.file('Report/StaticResources/SharedResources/BaseThemes/CY24SU06.json', JSON.stringify(theme));

  // DiagramLayout
  zip.file('DiagramLayout', JSON.stringify(buildDiagramLayout(tableName)));

  // Generate the file
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return blob;
}

export async function downloadPBIX(dashboard, filename) {
  const blob = await buildPBIX(dashboard);
  const name = filename || `${dashboard.pages[0]?.displayName || 'Dashboard'}.pbix`;
  saveAs(blob, name.endsWith('.pbix') ? name : `${name}.pbix`);
  return name;
}

function buildContentTypes() {
  return `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="xml" ContentType="application/xml" />
  <Override PartName="/Version" ContentType="text/plain" />
  <Override PartName="/Metadata" ContentType="application/json" />
  <Override PartName="/Settings" ContentType="application/json" />
  <Override PartName="/DataModelSchema" ContentType="application/json" />
  <Override PartName="/DiagramLayout" ContentType="application/json" />
  <Override PartName="/Report/Layout" ContentType="application/json" />
  <Override PartName="/SecurityBindings" ContentType="application/octet-stream" />
</Types>`;
}

function buildReportLayout(dashboard, reportId) {
  const page = dashboard.pages[0];
  const sectionId = generateGuid();
  const themeColors = dashboard.theme.colors;

  const visualContainers = [];

  // KPI cards
  if (page.kpis && page.kpis.length > 0) {
    const kpiCount = page.kpis.length;
    const kpiWidth = (page.width - 16 * 2 - (kpiCount - 1) * 12) / kpiCount;
    const kpiHeight = 100;

    page.kpis.forEach((kpi, i) => {
      const visualId = generateVisualId();
      const x = 16 + i * (kpiWidth + 12);
      const config = {
        name: visualId,
        layouts: [{
          id: 0,
          position: { x: Math.round(x), y: 16, z: i, width: Math.round(kpiWidth), height: kpiHeight },
        }],
        singleVisual: {
          visualType: 'card',
          projections: {
            Values: [{ queryRef: `${dashboard.dataModel.tableName}.${kpi.title}` }],
          },
          prototypeQuery: buildPrototypeQuery(dashboard.dataModel.tableName, [], [kpi.title]),
          objects: {
            labels: [{ properties: { fontSize: { expr: { Literal: { Value: '28L' } } } } }],
            categoryLabels: [{ properties: { show: { expr: { Literal: { Value: 'true' } } } } }],
          },
          vcObjects: {
            title: [{
              properties: {
                show: { expr: { Literal: { Value: 'true' } } },
                text: { expr: { Literal: { Value: `'${kpi.title}'` } } },
                fontSize: { expr: { Literal: { Value: '10L' } } },
              },
            }],
            background: [{
              properties: {
                show: { expr: { Literal: { Value: 'true' } } },
                color: { solid: { color: { expr: { Literal: { Value: "'#FFFFFF'" } } } } },
              },
            }],
            border: [{
              properties: {
                show: { expr: { Literal: { Value: 'true' } } },
                color: { solid: { color: { expr: { Literal: { Value: "'#E0E0E0'" } } } } },
              },
            }],
          },
        },
      };

      visualContainers.push({
        x: Math.round(x),
        y: 16,
        z: i,
        width: Math.round(kpiWidth),
        height: kpiHeight,
        config: JSON.stringify(config),
        filters: '[]',
        tabOrder: i * 1000,
      });
    });
  }

  // Chart visuals
  if (page.visuals) {
    page.visuals.forEach((visual, i) => {
      const visualId = generateVisualId();
      const pbiVisualType = mapVisualType(visual.type);
      const metrics = visual.metrics || [];
      const dims = visual.dimensions || [];

      const projections = buildProjections(pbiVisualType, dims, metrics, dashboard.dataModel.tableName);
      const protoQuery = buildPrototypeQuery(
        dashboard.dataModel.tableName,
        dims.map(d => d.name),
        metrics.map(m => m.name)
      );

      const config = {
        name: visualId,
        layouts: [{
          id: 0,
          position: {
            x: Math.round(visual.x),
            y: Math.round(visual.y),
            z: 10 + i,
            width: Math.round(visual.width),
            height: Math.round(visual.height),
          },
        }],
        singleVisual: {
          visualType: pbiVisualType,
          projections,
          prototypeQuery: protoQuery,
          objects: buildVisualObjects(pbiVisualType, themeColors),
          vcObjects: {
            title: [{
              properties: {
                show: { expr: { Literal: { Value: 'true' } } },
                text: { expr: { Literal: { Value: `'${visual.title || ''}'` } } },
                fontSize: { expr: { Literal: { Value: '12L' } } },
                fontColor: { solid: { color: { expr: { Literal: { Value: "'#333333'" } } } } },
              },
            }],
            background: [{
              properties: {
                show: { expr: { Literal: { Value: 'true' } } },
                color: { solid: { color: { expr: { Literal: { Value: "'#FFFFFF'" } } } } },
              },
            }],
            visualHeader: [{
              properties: {
                show: { expr: { Literal: { Value: 'true' } } },
              },
            }],
          },
        },
      };

      visualContainers.push({
        x: Math.round(visual.x),
        y: Math.round(visual.y),
        z: 10 + i,
        width: Math.round(visual.width),
        height: Math.round(visual.height),
        config: JSON.stringify(config),
        filters: '[]',
        tabOrder: (page.kpis?.length || 0) * 1000 + (i + 1) * 1000,
      });
    });
  }

  const reportConfig = {
    version: '5.50',
    themeCollection: {
      baseTheme: {
        name: 'CY24SU06',
        reportVersionAtImport: '5.50',
        type: 2,
      },
    },
    activeSectionIndex: 0,
    defaultDrillFilterOtherVisuals: true,
    slowDataSourceSettings: { isCrossHighlightingDisabled: false, isSlicerSelectionsButtonEnabled: false },
  };

  const sectionConfig = {
    name: sectionId,
    layouts: [{
      id: 0,
      position: { x: 0, y: 0, width: page.width, height: page.height },
    }],
  };

  return {
    id: 0,
    resourcePackages: [{
      resourcePackage: {
        name: 'SharedResources',
        type: 2,
        items: [{
          type: 202,
          path: 'BaseThemes/CY24SU06.json',
        }],
        disabled: false,
      },
    }],
    sections: [{
      name: sectionId,
      displayName: page.displayName || 'Page 1',
      filters: '[]',
      ordinal: 0,
      visualContainers,
      config: JSON.stringify(sectionConfig),
      displayOption: 1,
      width: page.width,
      height: page.height,
    }],
    config: JSON.stringify(reportConfig),
    layoutOptimization: 0,
  };
}

function mapVisualType(type) {
  const map = {
    barChart: 'barChart',
    clusteredColumnChart: 'clusteredColumnChart',
    lineChart: 'lineChart',
    areaChart: 'areaChart',
    pieChart: 'pieChart',
    donutChart: 'donutChart',
    card: 'card',
    kpi: 'card',
    tableVisual: 'tableEx',
    gauge: 'gauge',
    treemap: 'treemap',
    scatterChart: 'scatterChart',
    waterfallChart: 'waterfallChart',
    funnel: 'funnel',
    matrix: 'pivotTable',
    slicer: 'slicer',
    stackedBarChart: 'hundredPercentStackedBarChart',
    comboChart: 'lineClusteredColumnComboChart',
    map: 'map',
  };
  return map[type] || 'clusteredColumnChart';
}

function buildProjections(visualType, dims, metrics, tableName) {
  const projections = {};

  switch (visualType) {
    case 'card':
      projections.Values = metrics.map(m => ({ queryRef: `${tableName}.${m.name}` }));
      break;
    case 'gauge':
      if (metrics.length > 0) projections.Value = [{ queryRef: `${tableName}.${metrics[0].name}` }];
      if (metrics.length > 1) projections.TargetValue = [{ queryRef: `${tableName}.${metrics[1].name}` }];
      break;
    case 'tableEx':
    case 'pivotTable':
      projections.Values = [
        ...dims.map(d => ({ queryRef: `${tableName}.${d.name}` })),
        ...metrics.map(m => ({ queryRef: `${tableName}.${m.name}` })),
      ];
      break;
    case 'slicer':
      if (dims.length > 0) projections.Values = [{ queryRef: `${tableName}.${dims[0].name}` }];
      break;
    case 'funnel':
      if (dims.length > 0) projections.Category = dims.map(d => ({ queryRef: `${tableName}.${d.name}` }));
      if (metrics.length > 0) projections.Y = metrics.map(m => ({ queryRef: `${tableName}.${m.name}` }));
      break;
    case 'lineClusteredColumnComboChart':
      if (dims.length > 0) projections.Category = dims.map(d => ({ queryRef: `${tableName}.${d.name}` }));
      if (metrics.length > 0) projections.Y = [{ queryRef: `${tableName}.${metrics[0].name}` }];
      if (metrics.length > 1) projections.Y2 = [{ queryRef: `${tableName}.${metrics[1].name}` }];
      break;
    default:
      if (dims.length > 0) projections.Category = dims.map(d => ({ queryRef: `${tableName}.${d.name}` }));
      if (metrics.length > 0) projections.Y = metrics.map(m => ({ queryRef: `${tableName}.${m.name}` }));
      break;
  }

  return projections;
}

function buildPrototypeQuery(tableName, dimensions, measures) {
  const alias = tableName.charAt(0).toLowerCase();
  const from = [{ Name: alias, Entity: tableName, Type: 0 }];
  const select = [];

  for (const dim of dimensions) {
    select.push({
      Column: {
        Expression: { SourceRef: { Source: alias } },
        Property: dim,
      },
      Name: `${tableName}.${dim}`,
    });
  }

  for (const measure of measures) {
    select.push({
      Measure: {
        Expression: { SourceRef: { Source: alias } },
        Property: measure,
      },
      Name: `${tableName}.${measure}`,
    });
  }

  return {
    Version: 2,
    From: from,
    Select: select,
  };
}

function buildVisualObjects(visualType, colors) {
  const objects = {};

  if (['clusteredColumnChart', 'barChart', 'lineChart', 'areaChart', 'lineClusteredColumnComboChart'].includes(visualType)) {
    objects.categoryAxis = [{
      properties: {
        show: { expr: { Literal: { Value: 'true' } } },
      },
    }];
    objects.valueAxis = [{
      properties: {
        show: { expr: { Literal: { Value: 'true' } } },
      },
    }];
  }

  if (['pieChart', 'donutChart'].includes(visualType)) {
    objects.legend = [{
      properties: {
        show: { expr: { Literal: { Value: 'true' } } },
        position: { expr: { Literal: { Value: "'Right'" } } },
      },
    }];
  }

  return objects;
}

function buildThemeFile(theme) {
  return {
    name: 'Custom Theme',
    dataColors: theme.colors,
    background: theme.background,
    foreground: theme.textColor,
    tableAccent: theme.colors[0],
    visualStyles: {
      '*': {
        '*': {
          '*': [{
            fontSize: 10,
            fontFamily: theme.fontFamily,
            color: { value: theme.textColor },
          }],
          title: [{
            fontSize: 12,
            fontFamily: theme.fontFamily,
            color: { value: theme.textColor },
          }],
        },
      },
    },
  };
}

function buildDiagramLayout(tableName) {
  return {
    version: '1.0',
    pages: [{
      name: 'Main',
      ordinal: 0,
      nodes: [{
        name: tableName,
        nodeIndex: 0,
        location: { x: 100, y: 100 },
        size: { width: 200, height: 300 },
      }],
    }],
    scrollPosition: { x: 0, y: 0 },
    zoom: 100,
  };
}

export async function downloadPBIT(dashboard, filename) {
  // PBIT is structurally the same as PBIX but is recognized as a template
  const blob = await buildPBIX(dashboard);
  const name = filename || `${dashboard.pages[0]?.displayName || 'Dashboard'}.pbit`;
  saveAs(blob, name.endsWith('.pbit') ? name : `${name}.pbit`);
  return name;
}
