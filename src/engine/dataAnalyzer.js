import * as XLSX from 'xlsx';

export function analyzeFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (jsonData.length === 0) {
          resolve({ columns: [], rows: [], analysis: null, fileName: file.name });
          return;
        }

        const columns = Object.keys(jsonData[0]);
        const analysis = analyzeColumns(columns, jsonData);

        resolve({
          columns,
          rows: jsonData,
          analysis,
          fileName: file.name,
          sheetName,
          totalRows: jsonData.length,
        });
      } catch (err) {
        reject(new Error(`Failed to parse file: ${err.message}`));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

function analyzeColumns(columns, rows) {
  const columnMeta = {};

  for (const col of columns) {
    const values = rows.map(r => r[col]).filter(v => v !== '' && v !== null && v !== undefined);
    const type = detectColumnType(values);
    const stats = calculateStats(values, type);

    columnMeta[col] = {
      name: col,
      type,
      sampleValues: values.slice(0, 5),
      uniqueCount: new Set(values.map(String)).size,
      nullCount: rows.length - values.length,
      totalCount: rows.length,
      ...stats,
    };
  }

  const measures = [];
  const dimensions = [];
  const dateColumns = [];

  for (const [col, meta] of Object.entries(columnMeta)) {
    if (meta.type === 'number' || meta.type === 'currency') {
      measures.push(col);
    } else if (meta.type === 'date') {
      dateColumns.push(col);
      dimensions.push(col);
    } else {
      dimensions.push(col);
    }
  }

  const suggestedVisuals = suggestVisualizations(columnMeta, measures, dimensions, dateColumns, rows);

  return {
    columnMeta,
    measures,
    dimensions,
    dateColumns,
    suggestedVisuals,
    rowCount: rows.length,
    columnCount: columns.length,
  };
}

function detectColumnType(values) {
  if (values.length === 0) return 'text';

  let numCount = 0;
  let dateCount = 0;
  let currencyCount = 0;
  let percentCount = 0;

  for (const val of values.slice(0, Math.min(50, values.length))) {
    const str = String(val).trim();

    if (/^\$[\d,.]+$/.test(str) || /^[\d,.]+\s*(USD|EUR|GBP)$/i.test(str)) {
      currencyCount++;
      continue;
    }
    if (/^[\d,.]+%$/.test(str)) {
      percentCount++;
      continue;
    }
    if (!isNaN(val) && str !== '' && !isNaN(parseFloat(str))) {
      numCount++;
      continue;
    }
    if (isDateLike(str)) {
      dateCount++;
      continue;
    }
  }

  const total = values.length > 50 ? 50 : values.length;
  const threshold = 0.7;

  if (currencyCount / total > threshold) return 'currency';
  if (percentCount / total > threshold) return 'percent';
  if (numCount / total > threshold) return 'number';
  if (dateCount / total > threshold) return 'date';
  return 'text';
}

function isDateLike(str) {
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return true;
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(str)) return true;
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(str)) return true;
  if (/^\d{4}$/.test(str) && parseInt(str) >= 1900 && parseInt(str) <= 2100) return true;
  if (!isNaN(Date.parse(str)) && str.length > 5) return true;
  return false;
}

function calculateStats(values, type) {
  if (type === 'number' || type === 'currency' || type === 'percent') {
    const nums = values.map(v => {
      const s = String(v).replace(/[$,%\s]/g, '');
      return parseFloat(s);
    }).filter(n => !isNaN(n));

    if (nums.length === 0) return {};

    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = sum / nums.length;
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const sorted = [...nums].sort((a, b) => a - b);
    const median = sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];

    return { sum, avg, min, max, median, numericCount: nums.length };
  }

  if (type === 'text') {
    const freq = {};
    for (const v of values) {
      const s = String(v);
      freq[s] = (freq[s] || 0) + 1;
    }
    const topValues = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([value, count]) => ({ value, count }));
    return { topValues };
  }

  return {};
}

function suggestVisualizations(columnMeta, measures, dimensions, dateColumns, rows) {
  const suggestions = [];

  // Time series: numeric measure over date dimension
  if (dateColumns.length > 0 && measures.length > 0) {
    suggestions.push({
      type: 'lineChart',
      metrics: measures.slice(0, 2).map(m => ({
        name: m,
        format: columnMeta[m].type === 'currency' ? 'currency' : columnMeta[m].type === 'percent' ? 'percent' : 'number',
        agg: 'SUM',
      })),
      dimensions: [{ name: dateColumns[0], isTime: true }],
      title: `${measures[0]} over ${dateColumns[0]}`,
      confidence: 0.9,
    });
  }

  // Categorical breakdown: numeric measure by text dimension
  const textDims = dimensions.filter(d => columnMeta[d].type === 'text');
  if (textDims.length > 0 && measures.length > 0) {
    const bestDim = textDims.reduce((best, d) => {
      const uniq = columnMeta[d].uniqueCount;
      return (uniq >= 2 && uniq <= 15 && (!best || uniq > columnMeta[best].uniqueCount)) ? d : best;
    }, null) || textDims[0];

    if (bestDim) {
      suggestions.push({
        type: 'clusteredColumnChart',
        metrics: [{ name: measures[0], format: columnMeta[measures[0]].type === 'currency' ? 'currency' : 'number', agg: 'SUM' }],
        dimensions: [{ name: bestDim, isTime: false }],
        title: `${measures[0]} by ${bestDim}`,
        confidence: 0.85,
      });

      if (columnMeta[bestDim].uniqueCount <= 8) {
        suggestions.push({
          type: 'pieChart',
          metrics: [{ name: measures[0], format: columnMeta[measures[0]].type === 'currency' ? 'currency' : 'number', agg: 'SUM' }],
          dimensions: [{ name: bestDim, isTime: false }],
          title: `${measures[0]} Distribution by ${bestDim}`,
          confidence: 0.75,
        });
      }
    }

    // Second categorical dimension
    const secondDim = textDims.find(d => d !== bestDim && columnMeta[d].uniqueCount >= 2 && columnMeta[d].uniqueCount <= 20);
    if (secondDim && measures.length > 0) {
      suggestions.push({
        type: 'barChart',
        metrics: [{ name: measures[0], format: columnMeta[measures[0]].type === 'currency' ? 'currency' : 'number', agg: 'SUM' }],
        dimensions: [{ name: secondDim, isTime: false }],
        title: `${measures[0]} by ${secondDim}`,
        confidence: 0.7,
      });
    }
  }

  // Multiple measures → table
  if (measures.length >= 2) {
    suggestions.push({
      type: 'tableVisual',
      metrics: measures.slice(0, 5).map(m => ({
        name: m,
        format: columnMeta[m].type === 'currency' ? 'currency' : columnMeta[m].type === 'percent' ? 'percent' : 'number',
        agg: 'SUM',
      })),
      dimensions: textDims.length > 0 ? [{ name: textDims[0], isTime: false }] : [],
      title: 'Data Summary',
      confidence: 0.6,
    });
  }

  // KPI cards for top measures
  const kpis = measures.slice(0, 4).map(m => ({
    name: m,
    format: columnMeta[m].type === 'currency' ? 'currency' : columnMeta[m].type === 'percent' ? 'percent' : 'number',
    agg: columnMeta[m].type === 'percent' ? 'AVG' : 'SUM',
    value: columnMeta[m].type === 'percent' ? columnMeta[m].avg : columnMeta[m].sum,
  }));

  return { visuals: suggestions, kpis };
}

export function aggregateData(rows, dimension, metric, aggType = 'SUM') {
  const groups = {};

  for (const row of rows) {
    const dimVal = String(row[dimension] || 'Unknown');
    const metricVal = parseFloat(String(row[metric] || '0').replace(/[$,%\s]/g, ''));

    if (!groups[dimVal]) {
      groups[dimVal] = { values: [], count: 0 };
    }
    if (!isNaN(metricVal)) {
      groups[dimVal].values.push(metricVal);
      groups[dimVal].count++;
    }
  }

  const result = [];
  for (const [dim, data] of Object.entries(groups)) {
    let value;
    switch (aggType) {
      case 'SUM':
        value = data.values.reduce((a, b) => a + b, 0);
        break;
      case 'AVG':
        value = data.values.length > 0 ? data.values.reduce((a, b) => a + b, 0) / data.values.length : 0;
        break;
      case 'COUNT':
        value = data.count;
        break;
      case 'MIN':
        value = Math.min(...data.values);
        break;
      case 'MAX':
        value = Math.max(...data.values);
        break;
      default:
        value = data.values.reduce((a, b) => a + b, 0);
    }
    result.push({ name: dim, value: Math.round(value * 100) / 100 });
  }

  return result.sort((a, b) => b.value - a.value);
}

export function getColumnValues(rows, column) {
  return [...new Set(rows.map(r => String(r[column] || '')).filter(Boolean))];
}
