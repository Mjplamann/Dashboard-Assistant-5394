import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';

/**
 * Generate a Power BI Theme JSON file
 */
export function generateThemeJSON(theme) {
  return {
    name: theme.name || 'Custom Dashboard Theme',
    dataColors: theme.colors,
    background: theme.background,
    foreground: theme.foreground,
    tableAccent: theme.colors[0],
    visualStyles: {
      '*': {
        '*': {
          '*': [{
            fontFamily: "'Segoe UI', sans-serif",
          }],
          background: [{
            color: { solid: { color: theme.cardBackground } },
            transparency: 0,
          }],
          title: [{
            fontColor: { solid: { color: theme.foreground } },
            fontSize: 12,
            fontFamily: "'Segoe UI Semibold', sans-serif",
          }],
        },
      },
    },
  };
}

/**
 * Map our visual type to Power BI visual type ID
 */
function getPBIVisualType(type) {
  const mapping = {
    clusteredBar: 'clusteredBarChart',
    stackedBar: 'barChart',
    clusteredColumn: 'clusteredColumnChart',
    stackedColumn: 'columnChart',
    line: 'lineChart',
    area: 'areaChart',
    pie: 'pieChart',
    donut: 'donutChart',
    card: 'card',
    multiRowCard: 'multiRowCard',
    table: 'tableEx',
    gauge: 'gauge',
    treemap: 'treemap',
    kpi: 'kpi',
  };
  return mapping[type] || 'clusteredColumnChart';
}

/**
 * Generate Power BI Report Layout JSON
 * This matches the internal format used in .pbix/.pbit files
 */
export function generateReportLayout(visuals, pageSettings, datasets, theme) {
  const reportId = crypto.randomUUID ? crypto.randomUUID() : generateUUID();

  // Convert percentage-based positions to Power BI pixel positions
  // Power BI default page size: 1280 x 720
  const pageWidth = 1280;
  const pageHeight = 720;

  const pbiVisuals = visuals.map((v, index) => {
    const x = Math.round((v.position.x / 100) * pageWidth);
    const y = Math.round((v.position.y / 100) * pageHeight);
    const w = Math.round((v.position.w / 100) * pageWidth);
    const h = Math.round((v.position.h / 100) * pageHeight);

    const visualConfig = {
      visualType: getPBIVisualType(v.type),
      drillFilterOtherVisuals: true,
      hasDefaultSort: true,
      objects: {},
    };

    // Add data roles mapping
    if (v.fields) {
      visualConfig.prototypeQuery = buildPrototypeQuery(v, datasets);
    }

    return {
      x,
      y,
      z: 1000 + index,
      width: w,
      height: h,
      config: JSON.stringify(visualConfig),
      name: v.id,
      tabOrder: index * 1000,
    };
  });

  const layout = {
    id: 0,
    reportId,
    sections: [
      {
        id: 0,
        name: 'ReportSection',
        displayName: pageSettings?.title || 'Dashboard',
        filters: '[]',
        ordinal: 0,
        visualContainers: pbiVisuals,
        config: JSON.stringify({
          layouts: [{
            id: 0,
            position: {
              x: 0,
              y: 0,
              width: pageWidth,
              height: pageHeight,
            },
          }],
          name: 'ReportSection',
          displayName: pageSettings?.title || 'Dashboard',
        }),
        displayOption: 1,
        width: pageWidth,
        height: pageHeight,
      },
    ],
    config: JSON.stringify({
      version: '5.53',
      themeCollection: {
        baseTheme: {
          name: 'CY24SU06',
          version: '5.53',
          type: 2,
        },
      },
      activeSectionIndex: 0,
      defaultDrillFilterOtherVisuals: true,
    }),
    layoutOptimization: 0,
  };

  return layout;
}

function buildPrototypeQuery(visual, datasets) {
  const dataset = datasets.find((d) => d.id === visual.datasetId);
  if (!dataset) return null;

  const selects = [];
  const from = [{ Name: 't', Entity: dataset.name, Type: 0 }];

  // Add axis/category fields
  const axisFields = visual.fields.axis || visual.fields.category || [];
  axisFields.forEach((f) => {
    selects.push({
      Column: { Expression: { SourceRef: { Source: 't' } }, Property: f },
      Name: `${dataset.name}.${f}`,
    });
  });

  // Add value fields
  (visual.fields.values || []).forEach((f) => {
    selects.push({
      Aggregation: {
        Expression: { Column: { Expression: { SourceRef: { Source: 't' } }, Property: f } },
        Function: 0, // Sum
      },
      Name: `Sum(${dataset.name}.${f})`,
    });
  });

  // Add legend fields
  (visual.fields.legend || []).forEach((f) => {
    selects.push({
      Column: { Expression: { SourceRef: { Source: 't' } }, Property: f },
      Name: `${dataset.name}.${f}`,
    });
  });

  return {
    Version: 2,
    From: from,
    Select: selects,
  };
}

/**
 * Generate the Data Model Schema
 */
function generateDataModelSchema(datasets) {
  const tables = datasets.map((ds) => ({
    name: ds.name,
    columns: ds.columns.map((col) => ({
      name: col.name,
      dataType: col.type === 'number' ? 'double' : col.type === 'date' ? 'dateTime' : 'string',
      sourceColumn: col.name,
      summarizeBy: col.type === 'number' ? 'sum' : 'none',
    })),
    partitions: [{
      name: ds.name,
      mode: 'import',
      source: { type: 'calculated' },
    }],
  }));

  return {
    name: 'Model',
    compatibilityLevel: 1567,
    model: {
      culture: 'en-US',
      dataAccessOptions: { legacyRedirects: true, returnErrorValuesAsNull: true },
      defaultPowerBIDataSourceVersion: '2.0',
      tables,
    },
  };
}

/**
 * Generate a .pbit (Power BI Template) file
 */
export async function generatePBIT(visuals, pageSettings, datasets, theme) {
  const zip = new JSZip();

  // [Content_Types].xml
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
</Types>`);

  // Version
  zip.file('Version', '2.133.984.0');

  // Metadata
  zip.file('Metadata', JSON.stringify({
    createdFrom: 'PowerBI Dashboard Builder',
    version: '1.0',
  }));

  // Settings
  zip.file('Settings', JSON.stringify({
    Version: 4,
    ReportSettings: {
      DefaultFilterPaneVisibility: 1,
    },
  }));

  // Report/Layout - The main report definition
  const layout = generateReportLayout(visuals, pageSettings, datasets, theme);
  zip.file('Report/Layout', JSON.stringify(layout));

  // DataModelSchema
  const schema = generateDataModelSchema(datasets);
  zip.file('DataModelSchema', JSON.stringify(schema));

  // DiagramLayout
  zip.file('DiagramLayout', JSON.stringify({
    version: '1.0',
    pages: [{ ordinal: 0, allShapes: [] }],
  }));

  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${pageSettings?.title || 'Dashboard'}.pbit`);
}

/**
 * Export data as structured Excel file
 */
export function exportExcel(datasets, pageSettings) {
  const workbook = XLSX.utils.book_new();

  datasets.forEach((ds) => {
    const worksheet = XLSX.utils.json_to_sheet(ds.rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, ds.name.substring(0, 31));
  });

  // Add a metadata sheet with dashboard configuration
  const metaRows = [
    { Key: 'Dashboard Title', Value: pageSettings?.title || 'Dashboard' },
    { Key: 'Created By', Value: 'Power BI Dashboard Builder' },
    { Key: 'Created Date', Value: new Date().toISOString() },
    { Key: 'Datasets', Value: datasets.map((d) => d.name).join(', ') },
  ];
  const metaSheet = XLSX.utils.json_to_sheet(metaRows);
  XLSX.utils.book_append_sheet(workbook, metaSheet, '_Metadata');

  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, `${pageSettings?.title || 'Dashboard'}_data.xlsx`);
}

/**
 * Export Power BI Theme JSON file
 */
export function exportTheme(theme, pageSettings) {
  const themeJSON = generateThemeJSON(theme);
  const blob = new Blob([JSON.stringify(themeJSON, null, 2)], { type: 'application/json' });
  saveAs(blob, `${pageSettings?.title || 'Dashboard'}_theme.json`);
}

/**
 * Export the full report layout JSON (for reference / API import)
 */
export function exportLayoutJSON(visuals, pageSettings, datasets, theme) {
  const layout = generateReportLayout(visuals, pageSettings, datasets, theme);

  const exportData = {
    _generator: 'Power BI Dashboard Builder',
    _version: '1.0',
    _instructions: [
      'This JSON represents the Power BI report layout.',
      'It can be used with the Power BI REST API to create reports programmatically.',
      'See: https://learn.microsoft.com/en-us/rest/api/power-bi/',
    ],
    theme: generateThemeJSON(theme),
    layout,
    dataModel: generateDataModelSchema(datasets),
    visuals: visuals.map((v) => ({
      id: v.id,
      type: v.type,
      pbiType: getPBIVisualType(v.type),
      title: v.title,
      fields: v.fields,
      position: v.position,
      formatting: v.formatting,
    })),
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  saveAs(blob, `${pageSettings?.title || 'Dashboard'}_layout.json`);
}

/**
 * Simple UUID generator fallback
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
