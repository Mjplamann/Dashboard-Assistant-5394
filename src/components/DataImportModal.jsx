import React, { useState, useRef } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { parseCSV, parseExcel, parseJSON } from '../utils/data-utils';
import { POWERBI_FONT } from '../utils/constants';
import { Upload, FileSpreadsheet, FileJson, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';

export default function DataImportModal() {
  const { state, actions } = useDashboard();
  const [step, setStep] = useState('upload'); // upload, preview, done
  const [parsedData, setParsedData] = useState(null);
  const [datasetName, setDatasetName] = useState('');
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  if (!state.showDataImport) return null;

  const handleClose = () => {
    actions.setShowDataImport(false);
    setParsedData(null);
    setStep('upload');
    setError('');
  };

  const processFile = async (file) => {
    setError('');
    const ext = file.name.split('.').pop().toLowerCase();
    setDatasetName(file.name.replace(/\.[^.]+$/, ''));

    try {
      let result;
      if (ext === 'csv' || ext === 'tsv') {
        const text = await file.text();
        result = parseCSV(text);
      } else if (ext === 'xlsx' || ext === 'xls') {
        const buffer = await file.arrayBuffer();
        result = parseExcel(buffer);
      } else if (ext === 'json') {
        const text = await file.text();
        result = parseJSON(text);
      } else {
        setError(`Unsupported file type: .${ext}. Use CSV, Excel (.xlsx), or JSON.`);
        return;
      }

      if (!result.rows.length) {
        setError('No data rows found in the file.');
        return;
      }

      setParsedData(result);
      setStep('preview');
    } catch (err) {
      setError(`Error parsing file: ${err.message}`);
    }
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleImport = () => {
    if (!parsedData) return;
    actions.addDataset({
      name: datasetName || 'Imported Data',
      columns: parsedData.columns,
      rows: parsedData.rows,
    });
    handleClose();
  };

  const handlePasteCSV = () => {
    const text = prompt('Paste your CSV data:');
    if (text) {
      try {
        const result = parseCSV(text);
        if (result.rows.length) {
          setParsedData(result);
          setDatasetName('Pasted Data');
          setStep('preview');
        } else {
          setError('No data rows found in pasted text.');
        }
      } catch (err) {
        setError(`Error parsing data: ${err.message}`);
      }
    }
  };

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
        width: 640,
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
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
            Import Data
          </h2>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex' }}>
            <X size={18} color="#666666" />
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {step === 'upload' && (
            <>
              {/* Drop zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${dragOver ? '#118DFF' : '#CCCCCC'}`,
                  borderRadius: 8,
                  padding: '40px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: dragOver ? '#F0F7FF' : '#FAFAFA',
                  transition: 'all 0.2s',
                }}
              >
                <Upload size={40} color={dragOver ? '#118DFF' : '#CCCCCC'} style={{ margin: '0 auto' }} />
                <div style={{ marginTop: 12, fontSize: 14, color: '#555555', fontWeight: 500 }}>
                  Drop your file here, or click to browse
                </div>
                <div style={{ marginTop: 4, fontSize: 12, color: '#999999' }}>
                  Supports CSV, Excel (.xlsx), and JSON files
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.xlsx,.xls,.json"
                  onChange={handleFileInput}
                  style={{ display: 'none' }}
                />
              </div>

              {/* File type icons */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 20, paddingTop: 20, borderTop: '1px solid #F0F0F0' }}>
                <FileTypeCard icon={<FileText size={20} color="#01B8AA" />} label="CSV" ext=".csv, .tsv" />
                <FileTypeCard icon={<FileSpreadsheet size={20} color="#107C10" />} label="Excel" ext=".xlsx, .xls" />
                <FileTypeCard icon={<FileJson size={20} color="#118DFF" />} label="JSON" ext=".json" />
              </div>

              {/* Paste option */}
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button
                  onClick={handlePasteCSV}
                  style={{
                    background: 'none',
                    border: '1px solid #DDDDDD',
                    borderRadius: 4,
                    padding: '6px 16px',
                    cursor: 'pointer',
                    color: '#666666',
                    fontSize: 12,
                    fontFamily: POWERBI_FONT,
                  }}
                >
                  Or paste CSV data
                </button>
              </div>
            </>
          )}

          {step === 'preview' && parsedData && (
            <>
              {/* Dataset name */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#666666', marginBottom: 4 }}>
                  DATASET NAME
                </label>
                <input
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    border: '1px solid #DDDDDD',
                    borderRadius: 3,
                    fontSize: 13,
                    fontFamily: POWERBI_FONT,
                    outline: 'none',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#118DFF'}
                  onBlur={(e) => e.target.style.borderColor = '#DDDDDD'}
                />
              </div>

              {/* Stats */}
              <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <StatBadge label="Columns" value={parsedData.columns.length} color="#118DFF" />
                <StatBadge label="Rows" value={parsedData.rows.length} color="#01B8AA" />
              </div>

              {/* Column preview */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#666666', marginBottom: 6 }}>
                  DETECTED COLUMNS
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {parsedData.columns.map((col) => (
                    <span key={col.name} style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '3px 8px',
                      backgroundColor: '#F5F5F5',
                      borderRadius: 3,
                      fontSize: 11,
                      color: '#555555',
                      border: '1px solid #E6E6E6',
                    }}>
                      <span style={{
                        width: 6, height: 6, borderRadius: '50%',
                        backgroundColor: col.type === 'number' ? '#118DFF' : col.type === 'date' ? '#6B007B' : '#E66C37',
                      }} />
                      {col.name}
                      <span style={{ color: '#AAAAAA', fontSize: 9 }}>({col.type})</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Data preview table */}
              <div style={{ marginBottom: 8 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#666666', marginBottom: 6 }}>
                  DATA PREVIEW (first 5 rows)
                </label>
                <div style={{ overflow: 'auto', maxHeight: 200, border: '1px solid #E6E6E6', borderRadius: 4 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                      <tr>
                        {parsedData.columns.map((col) => (
                          <th key={col.name} style={{
                            position: 'sticky', top: 0, padding: '6px 8px',
                            backgroundColor: '#F5F5F5', textAlign: 'left',
                            fontWeight: 600, borderBottom: '1px solid #DDDDDD',
                            whiteSpace: 'nowrap',
                          }}>
                            {col.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsedData.rows.slice(0, 5).map((row, i) => (
                        <tr key={i}>
                          {parsedData.columns.map((col) => (
                            <td key={col.name} style={{
                              padding: '4px 8px',
                              borderBottom: '1px solid #F0F0F0',
                              whiteSpace: 'nowrap',
                              color: '#555555',
                            }}>
                              {String(row[col.name] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* Error message */}
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 14px', backgroundColor: '#FEF0F0',
              border: '1px solid #FDD', borderRadius: 4, marginTop: 12,
              color: '#D13438', fontSize: 12,
            }}>
              <AlertCircle size={16} />
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 8,
          padding: '12px 20px',
          borderTop: '1px solid #E6E6E6',
          backgroundColor: '#FAFAFA',
        }}>
          {step === 'preview' && (
            <button
              onClick={() => { setStep('upload'); setParsedData(null); setError(''); }}
              style={{
                padding: '7px 20px', border: '1px solid #DDDDDD',
                borderRadius: 4, cursor: 'pointer', fontSize: 12,
                fontFamily: POWERBI_FONT, backgroundColor: '#FFFFFF', color: '#555555',
              }}
            >
              Back
            </button>
          )}
          <button onClick={handleClose} style={{
            padding: '7px 20px', border: '1px solid #DDDDDD',
            borderRadius: 4, cursor: 'pointer', fontSize: 12,
            fontFamily: POWERBI_FONT, backgroundColor: '#FFFFFF', color: '#555555',
          }}>
            Cancel
          </button>
          {step === 'preview' && (
            <button onClick={handleImport} style={{
              padding: '7px 24px', border: 'none',
              borderRadius: 4, cursor: 'pointer', fontSize: 12,
              fontFamily: POWERBI_FONT, backgroundColor: '#118DFF', color: '#FFFFFF', fontWeight: 600,
            }}>
              Import Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function FileTypeCard({ icon, label, ext }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: 48, height: 48, borderRadius: 8,
        backgroundColor: '#F5F5F5', display: 'flex',
        alignItems: 'center', justifyContent: 'center', margin: '0 auto',
      }}>
        {icon}
      </div>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#555555', marginTop: 4 }}>{label}</div>
      <div style={{ fontSize: 10, color: '#AAAAAA' }}>{ext}</div>
    </div>
  );
}

function StatBadge({ label, value, color }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '8px 14px', backgroundColor: '#F8F8F8',
      borderRadius: 4, border: '1px solid #E6E6E6',
    }}>
      <span style={{ fontSize: 18, fontWeight: 700, color }}>{value}</span>
      <span style={{ fontSize: 11, color: '#666666' }}>{label}</span>
    </div>
  );
}
