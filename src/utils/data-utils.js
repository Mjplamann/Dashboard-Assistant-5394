import * as XLSX from 'xlsx';
import { AGGREGATIONS } from './constants';

/**
 * Detect the type of a value
 */
function detectValueType(value) {
  if (value === null || value === undefined || value === '') return 'unknown';
  if (typeof value === 'number' || (!isNaN(Number(value)) && value !== '' && value !== true && value !== false)) return 'number';
  if (typeof value === 'boolean') return 'boolean';
  // Check for date patterns
  const dateStr = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr) || /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(dateStr)) {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return 'date';
  }
  return 'text';
}

/**
 * Detect column types from data rows
 */
export function detectColumnTypes(rows) {
  if (!rows || rows.length === 0) return {};
  const columns = Object.keys(rows[0]);
  const types = {};

  columns.forEach((col) => {
    const sampleSize = Math.min(rows.length, 20);
    const typeCounts = { number: 0, text: 0, date: 0, boolean: 0, unknown: 0 };

    for (let i = 0; i < sampleSize; i++) {
      const type = detectValueType(rows[i][col]);
      typeCounts[type]++;
    }

    // Determine dominant type (excluding unknowns)
    const known = sampleSize - typeCounts.unknown;
    if (known === 0) {
      types[col] = 'text';
    } else if (typeCounts.number / known > 0.7) {
      types[col] = 'number';
    } else if (typeCounts.date / known > 0.7) {
      types[col] = 'date';
    } else if (typeCounts.boolean / known > 0.7) {
      types[col] = 'boolean';
    } else {
      types[col] = 'text';
    }
  });

  return types;
}

/**
 * Parse CSV text into rows
 */
export function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return { columns: [], rows: [] };

  const headers = parseCSVLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === headers.length) {
      const row = {};
      headers.forEach((h, idx) => {
        row[h.trim()] = values[idx].trim();
      });
      rows.push(row);
    }
  }

  const types = detectColumnTypes(rows);
  const columns = headers.map((h) => ({
    name: h.trim(),
    type: types[h.trim()] || 'text',
  }));

  // Coerce values to detected types
  const coercedRows = rows.map((row) => coerceRow(row, types));

  return { columns, rows: coercedRows };
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

/**
 * Parse Excel file (ArrayBuffer) into rows
 */
export function parseExcel(buffer) {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  if (jsonData.length === 0) return { columns: [], rows: [] };

  const types = detectColumnTypes(jsonData);
  const columns = Object.keys(jsonData[0]).map((name) => ({
    name,
    type: types[name] || 'text',
  }));

  const rows = jsonData.map((row) => coerceRow(row, types));
  return { columns, rows };
}

/**
 * Parse JSON data into dataset format
 */
export function parseJSON(text) {
  const data = JSON.parse(text);
  const arr = Array.isArray(data) ? data : data.data || data.rows || data.records || [data];

  if (arr.length === 0) return { columns: [], rows: [] };

  const types = detectColumnTypes(arr);
  const columns = Object.keys(arr[0]).map((name) => ({
    name,
    type: types[name] || 'text',
  }));

  const rows = arr.map((row) => coerceRow(row, types));
  return { columns, rows };
}

/**
 * Coerce a row's values to their detected types
 */
function coerceRow(row, types) {
  const coerced = {};
  Object.entries(row).forEach(([key, value]) => {
    const type = types[key];
    if (type === 'number') {
      coerced[key] = value === '' || value === null ? 0 : Number(value);
    } else if (type === 'date') {
      coerced[key] = String(value);
    } else {
      coerced[key] = String(value);
    }
  });
  return coerced;
}

/**
 * Aggregate data based on visual configuration
 * Groups by axis/category fields and aggregates value fields
 */
export function aggregateData(rows, fields, aggregation = 'sum') {
  if (!rows || rows.length === 0) return [];
  if (!fields.axis?.length && !fields.legend?.length && !fields.category?.length) {
    // No grouping, just aggregate all values
    const result = {};
    (fields.values || []).forEach((f) => {
      const values = rows.map((r) => Number(r[f]) || 0);
      result[f] = AGGREGATIONS[aggregation]?.fn(values) || 0;
    });
    return [result];
  }

  const groupKey = fields.axis?.[0] || fields.category?.[0] || fields.legend?.[0];
  const legendKey = fields.legend?.[0];
  const groups = {};

  rows.forEach((row) => {
    const key = row[groupKey] ?? 'Unknown';
    if (!groups[key]) groups[key] = {};

    if (legendKey && legendKey !== groupKey) {
      const lk = row[legendKey] ?? 'Unknown';
      if (!groups[key][lk]) groups[key][lk] = [];
      groups[key][lk].push(row);
    } else {
      if (!groups[key].__all) groups[key].__all = [];
      groups[key].__all.push(row);
    }
  });

  const aggFn = AGGREGATIONS[aggregation]?.fn || AGGREGATIONS.sum.fn;
  const result = [];

  Object.entries(groups).forEach(([key, subGroups]) => {
    const entry = { [groupKey]: key };

    if (legendKey && legendKey !== groupKey) {
      Object.entries(subGroups).forEach(([lk, subRows]) => {
        (fields.values || []).forEach((f) => {
          const values = subRows.map((r) => Number(r[f]) || 0);
          const fieldKey = fields.values.length > 1 ? `${f}_${lk}` : lk;
          entry[fieldKey] = aggFn(values);
        });
      });
    } else {
      const allRows = subGroups.__all || [];
      (fields.values || []).forEach((f) => {
        const values = allRows.map((r) => Number(r[f]) || 0);
        entry[f] = aggFn(values);
      });
    }

    result.push(entry);
  });

  return result;
}

/**
 * Get unique values for a field
 */
export function getUniqueValues(rows, fieldName) {
  const values = new Set();
  rows.forEach((row) => {
    if (row[fieldName] !== undefined && row[fieldName] !== null) {
      values.add(row[fieldName]);
    }
  });
  return Array.from(values);
}

/**
 * Compute summary statistics for a numeric field
 */
export function fieldStats(rows, fieldName) {
  const values = rows.map((r) => Number(r[fieldName]) || 0);
  if (values.length === 0) return { sum: 0, avg: 0, min: 0, max: 0, count: 0 };
  return {
    sum: values.reduce((a, b) => a + b, 0),
    avg: values.reduce((a, b) => a + b, 0) / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    count: values.length,
  };
}

/**
 * Format a number for display (Power BI style)
 */
export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined) return '';
  const num = Number(value);
  if (isNaN(num)) return String(value);

  if (Math.abs(num) >= 1e9) return (num / 1e9).toFixed(1) + 'B';
  if (Math.abs(num) >= 1e6) return (num / 1e6).toFixed(1) + 'M';
  if (Math.abs(num) >= 1e3) return (num / 1e3).toFixed(1) + 'K';
  return num.toFixed(decimals);
}

/**
 * Format a number for display with full precision
 */
export function formatNumberFull(value) {
  if (value === null || value === undefined) return '';
  const num = Number(value);
  if (isNaN(num)) return String(value);
  return num.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
