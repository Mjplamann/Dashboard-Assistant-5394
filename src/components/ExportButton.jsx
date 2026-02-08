import { useState } from 'react';
import { Download, FileDown, ChevronDown } from 'lucide-react';
import { downloadPBIX, downloadPBIT } from '../engine/pbixBuilder';

export default function ExportButton({ dashboard }) {
  const [isExporting, setIsExporting] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [exportResult, setExportResult] = useState(null);

  if (!dashboard) return null;

  const handleExport = async (format) => {
    setIsExporting(true);
    setShowMenu(false);
    try {
      let filename;
      if (format === 'pbix') {
        filename = await downloadPBIX(dashboard);
      } else {
        filename = await downloadPBIT(dashboard);
      }
      setExportResult({ success: true, filename });
      setTimeout(() => setExportResult(null), 3000);
    } catch (err) {
      setExportResult({ success: false, error: err.message });
      setTimeout(() => setExportResult(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="export-button-wrapper">
      <div className="export-btn-group">
        <button
          className="export-btn-main"
          onClick={() => handleExport('pbix')}
          disabled={isExporting}
        >
          {isExporting ? (
            <span className="spinner-sm" />
          ) : (
            <Download size={15} />
          )}
          <span>{isExporting ? 'Exporting...' : 'Export PBIX'}</span>
        </button>
        <button
          className="export-btn-dropdown"
          onClick={() => setShowMenu(!showMenu)}
          disabled={isExporting}
        >
          <ChevronDown size={14} />
        </button>
      </div>

      {showMenu && (
        <div className="export-menu">
          <button onClick={() => handleExport('pbix')}>
            <FileDown size={14} />
            <div>
              <span className="export-menu-title">Power BI File (.pbix)</span>
              <span className="export-menu-desc">Full report file for Power BI Desktop</span>
            </div>
          </button>
          <button onClick={() => handleExport('pbit')}>
            <FileDown size={14} />
            <div>
              <span className="export-menu-title">Power BI Template (.pbit)</span>
              <span className="export-menu-desc">Reusable template format</span>
            </div>
          </button>
        </div>
      )}

      {exportResult && (
        <div className={`export-toast ${exportResult.success ? 'success' : 'error'}`}>
          {exportResult.success
            ? `Downloaded ${exportResult.filename}`
            : `Export failed: ${exportResult.error}`
          }
        </div>
      )}
    </div>
  );
}
