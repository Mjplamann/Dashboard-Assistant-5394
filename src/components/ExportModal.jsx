import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { generatePBIT, exportExcel, exportTheme, exportLayoutJSON } from '../utils/powerbi-export';
import { POWERBI_FONT, POWERBI_THEMES } from '../utils/constants';
import { X, FileDown, FileSpreadsheet, Palette, FileJson, Check, Info } from 'lucide-react';

export default function ExportModal() {
  const { state, actions, getTheme } = useDashboard();
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(new Set());
  const theme = getTheme();

  if (!state.showExport) return null;

  const handleClose = () => {
    actions.setShowExport(false);
    setExported(new Set());
  };

  const handleExport = async (type) => {
    setExporting(true);
    try {
      const themeObj = POWERBI_THEMES[state.pageSettings.theme] || POWERBI_THEMES.default;
      switch (type) {
        case 'pbit':
          await generatePBIT(state.visuals, state.pageSettings, state.datasets, themeObj);
          break;
        case 'excel':
          exportExcel(state.datasets, state.pageSettings);
          break;
        case 'theme':
          exportTheme(themeObj, state.pageSettings);
          break;
        case 'layout':
          exportLayoutJSON(state.visuals, state.pageSettings, state.datasets, themeObj);
          break;
      }
      setExported((prev) => new Set([...prev, type]));
    } catch (err) {
      console.error('Export error:', err);
    }
    setExporting(false);
  };

  const hasVisuals = state.visuals.length > 0;
  const hasData = state.datasets.length > 0;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      fontFamily: POWERBI_FONT,
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 6,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        width: 560,
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '1px solid #E6E6E6',
        }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#333333' }}>
            Export to Power BI
          </h2>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex' }}>
            <X size={18} color="#666666" />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: 20 }}>
          {/* Info banner */}
          <div style={{
            display: 'flex',
            gap: 10,
            padding: '12px 14px',
            backgroundColor: '#F0F7FF',
            borderRadius: 4,
            border: '1px solid #CCE0FF',
            marginBottom: 20,
            fontSize: 12,
            color: '#333333',
            lineHeight: 1.5,
          }}>
            <Info size={16} color="#118DFF" style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              Export your dashboard for use in Power BI Desktop. The <strong>.pbit template</strong> preserves your layout and visual configuration.
              Import the <strong>Excel data</strong> file as your data source.
            </div>
          </div>

          {/* Export options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <ExportOption
              icon={<FileDown size={20} color="#118DFF" />}
              title="Power BI Template (.pbit)"
              description="Full dashboard template with visual layout, types, and field mappings. Open in Power BI Desktop and connect your data."
              recommended
              disabled={!hasVisuals || exporting}
              done={exported.has('pbit')}
              onClick={() => handleExport('pbit')}
            />

            <ExportOption
              icon={<FileSpreadsheet size={20} color="#107C10" />}
              title="Excel Data File (.xlsx)"
              description="Structured Excel file with your data, ready to use as a Power BI data source. Connect via Get Data > Excel."
              disabled={!hasData || exporting}
              done={exported.has('excel')}
              onClick={() => handleExport('excel')}
            />

            <ExportOption
              icon={<Palette size={20} color="#6B007B" />}
              title="Power BI Theme (.json)"
              description="Theme file with your dashboard colors and styling. Import via View > Themes > Browse for Themes in Power BI Desktop."
              disabled={exporting}
              done={exported.has('theme')}
              onClick={() => handleExport('theme')}
            />

            <ExportOption
              icon={<FileJson size={20} color="#E66C37" />}
              title="Report Layout (.json)"
              description="Complete report definition JSON. Use with Power BI REST API for programmatic report creation."
              disabled={!hasVisuals || exporting}
              done={exported.has('layout')}
              onClick={() => handleExport('layout')}
            />
          </div>

          {/* Quick-start guide */}
          <div style={{
            marginTop: 20,
            padding: '14px',
            backgroundColor: '#FAFAFA',
            borderRadius: 4,
            border: '1px solid #E6E6E6',
          }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#333333', marginBottom: 8 }}>
              Quick Start Guide
            </div>
            <ol style={{ margin: 0, paddingLeft: 20, fontSize: 11, color: '#555555', lineHeight: 1.8 }}>
              <li>Export the <strong>Power BI Template</strong> and <strong>Excel Data</strong> files</li>
              <li>Open the .pbit file in Power BI Desktop</li>
              <li>When prompted, connect to the exported Excel file via <strong>Get Data</strong></li>
              <li>Optionally import the <strong>Theme</strong> file for matching colors</li>
              <li>Adjust field mappings in each visual as needed</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '12px 20px',
          borderTop: '1px solid #E6E6E6',
          backgroundColor: '#FAFAFA',
        }}>
          <button onClick={handleClose} style={{
            padding: '7px 24px',
            border: '1px solid #DDDDDD',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
            fontFamily: POWERBI_FONT,
            backgroundColor: '#FFFFFF',
            color: '#555555',
          }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function ExportOption({ icon, title, description, recommended, disabled, done, onClick }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '14px 16px',
        border: `1px solid ${recommended ? '#118DFF' : '#E6E6E6'}`,
        borderRadius: 4,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        backgroundColor: done ? '#F0FFF0' : '#FFFFFF',
        transition: 'all 0.15s',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        if (!disabled) e.currentTarget.style.backgroundColor = done ? '#F0FFF0' : '#F8F8FF';
      }}
      onMouseLeave={(e) => {
        if (!disabled) e.currentTarget.style.backgroundColor = done ? '#F0FFF0' : '#FFFFFF';
      }}
    >
      {recommended && (
        <div style={{
          position: 'absolute',
          top: -8,
          right: 12,
          backgroundColor: '#118DFF',
          color: '#FFFFFF',
          fontSize: 9,
          fontWeight: 600,
          padding: '2px 8px',
          borderRadius: 3,
          letterSpacing: 0.5,
        }}>
          RECOMMENDED
        </div>
      )}
      <div style={{ flexShrink: 0 }}>
        {done ? <Check size={20} color="#107C10" /> : icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#333333' }}>{title}</div>
        <div style={{ fontSize: 11, color: '#777777', marginTop: 2, lineHeight: 1.4 }}>{description}</div>
      </div>
      {!done && (
        <button
          disabled={disabled}
          style={{
            padding: '5px 14px',
            border: `1px solid ${recommended ? '#118DFF' : '#DDDDDD'}`,
            borderRadius: 3,
            backgroundColor: recommended ? '#118DFF' : '#FFFFFF',
            color: recommended ? '#FFFFFF' : '#555555',
            fontSize: 11,
            fontWeight: 600,
            cursor: disabled ? 'not-allowed' : 'pointer',
            fontFamily: POWERBI_FONT,
            flexShrink: 0,
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!disabled) onClick();
          }}
        >
          Export
        </button>
      )}
    </div>
  );
}
