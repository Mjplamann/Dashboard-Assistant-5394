import { useState } from 'react';
import { Code2, Copy, Check, ChevronDown, ChevronRight, Database, Table2, Sigma } from 'lucide-react';
import { formatDaxForDisplay } from '../engine/daxGenerator';

export default function DaxPanel({ dashboard, onClose }) {
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [expandedMeasures, setExpandedMeasures] = useState(new Set([0]));
  const [activeTab, setActiveTab] = useState('measures');

  if (!dashboard) return null;

  const { dataModel, theme } = dashboard;
  const measures = formatDaxForDisplay(dataModel.measures || []);

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  const handleCopyAll = () => {
    const allDax = measures.map(m => m.fullDefinition).join('\n\n');
    navigator.clipboard.writeText(allDax).then(() => {
      setCopiedIndex('all');
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  const toggleMeasure = (index) => {
    const next = new Set(expandedMeasures);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setExpandedMeasures(next);
  };

  return (
    <div className="dax-panel">
      <div className="dax-panel-header">
        <Code2 size={16} />
        <h3>Data Model & DAX</h3>
        <button className="dax-close-btn" onClick={onClose}>&times;</button>
      </div>

      <div className="dax-tabs">
        <button
          className={`dax-tab ${activeTab === 'measures' ? 'active' : ''}`}
          onClick={() => setActiveTab('measures')}
        >
          <Sigma size={12} />
          Measures ({measures.length})
        </button>
        <button
          className={`dax-tab ${activeTab === 'model' ? 'active' : ''}`}
          onClick={() => setActiveTab('model')}
        >
          <Database size={12} />
          Data Model
        </button>
      </div>

      {activeTab === 'measures' && (
        <div className="dax-content">
          {measures.length > 0 && (
            <div className="dax-toolbar">
              <button className="dax-copy-all" onClick={handleCopyAll}>
                {copiedIndex === 'all' ? <Check size={12} /> : <Copy size={12} />}
                {copiedIndex === 'all' ? 'Copied!' : 'Copy all DAX'}
              </button>
            </div>
          )}

          <div className="dax-measures-list">
            {measures.map((measure, i) => (
              <div key={i} className="dax-measure-item">
                <button className="dax-measure-header" onClick={() => toggleMeasure(i)}>
                  {expandedMeasures.has(i) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  <Sigma size={12} className="measure-icon" />
                  <span className="measure-name">{measure.name}</span>
                  <button
                    className="measure-copy-btn"
                    onClick={(e) => { e.stopPropagation(); handleCopy(measure.fullDefinition, i); }}
                    title="Copy DAX"
                  >
                    {copiedIndex === i ? <Check size={11} /> : <Copy size={11} />}
                  </button>
                </button>
                {expandedMeasures.has(i) && (
                  <div className="dax-measure-body">
                    <pre className="dax-code">{measure.displayExpression}</pre>
                    {measure.description && (
                      <div className="dax-description">{measure.description}</div>
                    )}
                    {measure.formatString && (
                      <div className="dax-format">Format: <code>{measure.formatString}</code></div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {measures.length === 0 && (
            <div className="dax-empty">No measures generated yet. Generate a dashboard to see DAX measures.</div>
          )}
        </div>
      )}

      {activeTab === 'model' && (
        <div className="dax-content">
          <div className="model-info">
            <div className="model-table">
              <div className="model-table-header">
                <Table2 size={14} />
                <span>{dataModel.tableName}</span>
              </div>
              <div className="model-columns">
                {dataModel.columns.map((col, i) => (
                  <div key={i} className="model-column">
                    <span className={`col-type-badge ${col.type}`}>{col.type.charAt(0).toUpperCase()}</span>
                    <span className="col-name">{col.name}</span>
                    <span className="col-type">{col.type}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
