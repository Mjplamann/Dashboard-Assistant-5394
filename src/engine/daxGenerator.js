export function generateDaxMeasures(dataModel) {
  const measures = [];
  const { tables, visuals, kpis } = dataModel;

  if (!tables || tables.length === 0) return measures;

  const mainTable = tables[0];
  const tableName = mainTable.name;

  // Generate measures for KPIs
  if (kpis) {
    for (const kpi of kpis) {
      const col = findMatchingColumn(mainTable.columns, kpi.name);
      if (col) {
        const measure = createMeasure(tableName, kpi.name, col.name, kpi.agg || 'SUM', kpi.format);
        if (measure) measures.push(measure);
      }
    }
  }

  // Generate measures for visuals
  if (visuals) {
    for (const visual of visuals) {
      if (visual.metrics) {
        for (const metric of visual.metrics) {
          const col = findMatchingColumn(mainTable.columns, metric.name);
          if (col) {
            const measure = createMeasure(tableName, metric.name, col.name, metric.agg || 'SUM', metric.format);
            if (measure && !measures.find(m => m.name === measure.name)) {
              measures.push(measure);
            }
          }
        }
      }
    }
  }

  // Generate common calculated measures
  const hasRevenue = measures.find(m => m.name.toLowerCase().includes('revenue') || m.name.toLowerCase().includes('sales'));
  const hasCost = measures.find(m => m.name.toLowerCase().includes('cost') || m.name.toLowerCase().includes('expense'));

  if (hasRevenue && hasCost) {
    measures.push({
      name: 'Gross Profit',
      tableName,
      expression: `[${hasRevenue.name}] - [${hasCost.name}]`,
      formatString: '$#,##0',
      description: 'Calculated as Revenue minus Cost/Expenses',
    });

    measures.push({
      name: 'Profit Margin %',
      tableName,
      expression: `DIVIDE([Gross Profit], [${hasRevenue.name}], 0)`,
      formatString: '0.0%',
      description: 'Gross Profit as a percentage of Revenue',
    });
  }

  // YoY Growth if there's a date column and a revenue measure
  const dateCol = mainTable.columns.find(c => c.type === 'date');
  if (dateCol && hasRevenue) {
    measures.push({
      name: `${hasRevenue.name} YoY Growth`,
      tableName,
      expression: `VAR CurrentValue = [${hasRevenue.name}]\nVAR PriorYearValue = CALCULATE([${hasRevenue.name}], SAMEPERIODLASTYEAR('${tableName}'[${dateCol.name}]))\nRETURN DIVIDE(CurrentValue - PriorYearValue, PriorYearValue, 0)`,
      formatString: '0.0%',
      description: 'Year-over-year growth rate',
    });
  }

  // Running total
  if (dateCol && hasRevenue) {
    measures.push({
      name: `${hasRevenue.name} Running Total`,
      tableName,
      expression: `CALCULATE([${hasRevenue.name}], FILTER(ALL('${tableName}'[${dateCol.name}]), '${tableName}'[${dateCol.name}] <= MAX('${tableName}'[${dateCol.name}])))`,
      formatString: '$#,##0',
      description: 'Cumulative running total',
    });
  }

  // Count distinct
  const textCols = mainTable.columns.filter(c => c.type === 'text');
  for (const col of textCols.slice(0, 2)) {
    const name = `Distinct ${col.name} Count`;
    if (!measures.find(m => m.name === name)) {
      measures.push({
        name,
        tableName,
        expression: `DISTINCTCOUNT('${tableName}'[${col.name}])`,
        formatString: '#,##0',
        description: `Count of distinct values in ${col.name}`,
      });
    }
  }

  return measures;
}

function findMatchingColumn(columns, metricName) {
  if (!columns) return null;
  const lower = metricName.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Exact match
  let match = columns.find(c => c.name.toLowerCase().replace(/[^a-z0-9]/g, '') === lower);
  if (match) return match;

  // Partial match
  match = columns.find(c => c.name.toLowerCase().includes(lower) || lower.includes(c.name.toLowerCase().replace(/[^a-z0-9]/g, '')));
  if (match) return match;

  // Word match
  const words = metricName.toLowerCase().split(/\s+/);
  match = columns.find(c => {
    const colLower = c.name.toLowerCase();
    return words.some(w => w.length > 2 && colLower.includes(w));
  });

  return match;
}

function createMeasure(tableName, displayName, columnName, agg, format) {
  let expression;
  let formatString;

  switch (agg) {
    case 'SUM':
      expression = `SUM('${tableName}'[${columnName}])`;
      break;
    case 'AVG':
      expression = `AVERAGE('${tableName}'[${columnName}])`;
      break;
    case 'COUNT':
      expression = `COUNT('${tableName}'[${columnName}])`;
      break;
    case 'DISTINCTCOUNT':
      expression = `DISTINCTCOUNT('${tableName}'[${columnName}])`;
      break;
    case 'MIN':
      expression = `MIN('${tableName}'[${columnName}])`;
      break;
    case 'MAX':
      expression = `MAX('${tableName}'[${columnName}])`;
      break;
    default:
      expression = `SUM('${tableName}'[${columnName}])`;
  }

  switch (format) {
    case 'currency':
      formatString = '$#,##0';
      break;
    case 'percent':
      formatString = '0.0%';
      break;
    case 'number':
      formatString = '#,##0';
      break;
    default:
      formatString = '#,##0';
  }

  const name = `Total ${displayName}`;
  return {
    name: displayName.startsWith('Total ') || displayName.startsWith('Avg ') ? displayName : name,
    tableName,
    expression,
    formatString,
    description: `${agg} of ${columnName}`,
    sourceColumn: columnName,
    aggregation: agg,
  };
}

export function formatDaxForDisplay(measures) {
  return measures.map(m => {
    return {
      ...m,
      displayExpression: `${m.name} = \n    ${m.expression}`,
      fullDefinition: [
        `// ${m.description || ''}`,
        `${m.name} = `,
        `    ${m.expression}`,
        '',
      ].join('\n'),
    };
  });
}

export function generateDataModelSchema(tableName, columns, measures) {
  return {
    name: 'Model',
    compatibilityLevel: 1567,
    model: {
      culture: 'en-US',
      dataAccessOptions: { legacyRedirects: true, returnErrorValuesAsNull: true },
      defaultPowerBIDataSourceVersion: 'powerBI_V3',
      tables: [
        {
          name: tableName,
          columns: columns.map((col, i) => ({
            name: col.name,
            dataType: mapToTOMDataType(col.type),
            sourceColumn: col.name,
            summarizeBy: col.type === 'number' || col.type === 'currency' ? 'sum' : 'none',
            annotations: [
              { name: 'SummarizationSetBy', value: 'Automatic' },
            ],
          })),
          measures: measures.map(m => ({
            name: m.name,
            expression: m.expression,
            formatString: m.formatString,
            annotations: [
              { name: 'PBI_FormatHint', value: JSON.stringify({ currencyCulture: 'en-US' }) },
            ],
          })),
          partitions: [
            {
              name: tableName,
              mode: 'import',
              source: {
                type: 'calculated',
                expression: `// Data imported from file\n// Table: ${tableName}`,
              },
            },
          ],
          annotations: [
            { name: 'PBI_NavigationStepName', value: 'Navigation' },
            { name: 'PBI_ResultType', value: 'Table' },
          ],
        },
        {
          name: 'DateTableTemplate',
          isHidden: true,
          isPrivate: true,
          columns: [
            { name: 'Date', dataType: 'dateTime', isHidden: true, sourceColumn: 'Date' },
            { name: 'Year', dataType: 'int64', isHidden: true, sourceColumn: 'Year' },
            { name: 'MonthNo', dataType: 'int64', isHidden: true, sourceColumn: 'MonthNo' },
            { name: 'Month', dataType: 'string', isHidden: true, sourceColumn: 'Month' },
            { name: 'QuarterNo', dataType: 'int64', isHidden: true, sourceColumn: 'QuarterNo' },
            { name: 'Quarter', dataType: 'string', isHidden: true, sourceColumn: 'Quarter' },
            { name: 'Day', dataType: 'int64', isHidden: true, sourceColumn: 'Day' },
          ],
          partitions: [{ name: 'DateTableTemplate', mode: 'import', source: { type: 'calculated', expression: 'Calendar(Date(2015,1,1), Date(2025,12,31))' } }],
          annotations: [
            { name: '__PBI_TemplateDateTable', value: 'true' },
            { name: 'DefaultItem', value: 'DateHierarchy' },
          ],
        },
      ],
      annotations: [
        { name: '__PBI_TimeIntelligenceEnabled', value: 'true' },
        { name: 'PBIDesktopVersion', value: '2.125.0.0' },
        { name: 'PBI_QueryOrder', value: `["${tableName}"]` },
      ],
    },
  };
}

function mapToTOMDataType(type) {
  switch (type) {
    case 'number': return 'double';
    case 'currency': return 'decimal';
    case 'percent': return 'double';
    case 'date': return 'dateTime';
    case 'text': return 'string';
    default: return 'string';
  }
}
