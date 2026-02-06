import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { POWERBI_FONT, VISUAL_TYPES } from '../utils/constants';
import {
  Database, Hash, Type, Calendar, ChevronDown, ChevronRight,
  GripVertical, Trash2, Plus, X,
} from 'lucide-react';

const typeIcons = {
  number: <Hash size={12} color="#118DFF" />,
  text: <Type size={12} color="#E66C37" />,
  date: <Calendar size={12} color="#6B007B" />,
  boolean: <Hash size={12} color="#01B8AA" />,
};

export default function DataPanel() {
  const { state, actions, getDataset } = useDashboard();
  const [expandedDatasets, setExpandedDatasets] = useState(() =>
    new Set(state.datasets.map((d) => d.id))
  );

  const toggleDataset = (id) => {
    setExpandedDatasets((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleFieldDragStart = (e, fieldName, fieldType, datasetId) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ fieldName, fieldType, datasetId }));
    e.dataTransfer.effectAllowed = 'copy';
    actions.setDragField({ fieldName, fieldType, datasetId });
  };

  const handleFieldDragEnd = () => {
    actions.setDragField(null);
  };

  const handleFieldClick = (fieldName, fieldType, datasetId) => {
    const selectedVisual = state.visuals.find((v) => v.id === state.selectedVisualId);
    if (!selectedVisual) return;

    const typeDef = VISUAL_TYPES[selectedVisual.type];
    if (!typeDef) return;

    // Auto-assign to the first compatible well
    const wells = Object.entries(typeDef.dataWells);
    for (const [wellName, wellDef] of wells) {
      if (wellDef.accepts.includes(fieldType)) {
        const currentFields = selectedVisual.fields[wellName] || [];
        if (currentFields.length < wellDef.maxFields && !currentFields.includes(fieldName)) {
          actions.setField(selectedVisual.id, wellName, fieldName);
          // Also set the datasetId if not set
          if (selectedVisual.datasetId !== datasetId) {
            actions.updateVisual(selectedVisual.id, { datasetId });
          }
          return;
        }
      }
    }
  };

  return (
    <div style={{
      width: 240,
      backgroundColor: '#FAFAFA',
      borderRight: '1px solid #E6E6E6',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: POWERBI_FONT,
      fontSize: 12,
      flexShrink: 0,
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 14px',
        borderBottom: '1px solid #E6E6E6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Database size={14} color="#666666" />
          <span style={{ fontWeight: 600, color: '#333333', fontSize: 12 }}>Data Fields</span>
        </div>
        <button
          onClick={() => actions.setShowDataImport(true)}
          style={{
            background: 'none',
            border: '1px solid #CCCCCC',
            borderRadius: 3,
            cursor: 'pointer',
            padding: '2px 6px',
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            fontSize: 10,
            color: '#666666',
          }}
          title="Import Data"
        >
          <Plus size={10} />
          Import
        </button>
      </div>

      {/* Dataset list */}
      <div style={{ flex: 1, overflow: 'auto', padding: '4px 0' }}>
        {state.datasets.length === 0 ? (
          <div style={{
            padding: '20px 14px',
            textAlign: 'center',
            color: '#999999',
          }}>
            <Database size={32} color="#DDDDDD" style={{ margin: '0 auto 8px' }} />
            <div>No data loaded</div>
            <button
              onClick={() => actions.setShowDataImport(true)}
              style={{
                marginTop: 8,
                padding: '6px 16px',
                backgroundColor: '#118DFF',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 3,
                cursor: 'pointer',
                fontSize: 11,
              }}
            >
              Import Data
            </button>
          </div>
        ) : (
          state.datasets.map((ds) => (
            <div key={ds.id}>
              {/* Dataset header */}
              <div
                onClick={() => toggleDataset(ds.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 14px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  color: '#333333',
                  fontWeight: 600,
                }}
              >
                {expandedDatasets.has(ds.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <Database size={12} color="#118DFF" />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ds.name}
                </span>
                {ds.id !== 'sample-sales' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      actions.removeDataset(ds.id);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 2,
                      display: 'flex',
                      opacity: 0.5,
                    }}
                  >
                    <X size={12} color="#999999" />
                  </button>
                )}
              </div>

              {/* Fields */}
              {expandedDatasets.has(ds.id) && (
                <div style={{ paddingBottom: 4 }}>
                  {ds.columns.map((col) => (
                    <div
                      key={col.name}
                      draggable
                      onDragStart={(e) => handleFieldDragStart(e, col.name, col.type, ds.id)}
                      onDragEnd={handleFieldDragEnd}
                      onClick={() => handleFieldClick(col.name, col.type, ds.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 14px 4px 32px',
                        cursor: 'grab',
                        color: '#555555',
                        borderLeft: '3px solid transparent',
                        transition: 'all 0.1s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#EEF4FF';
                        e.currentTarget.style.borderLeftColor = '#118DFF';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.borderLeftColor = 'transparent';
                      }}
                      title={`${col.name} (${col.type}) — Click to add to selected visual, or drag to a data well`}
                    >
                      <GripVertical size={10} color="#CCCCCC" />
                      {typeIcons[col.type] || typeIcons.text}
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {col.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add Visual Button */}
      <div style={{
        padding: '10px 14px',
        borderTop: '1px solid #E6E6E6',
      }}>
        <button
          onClick={() => actions.setShowVisualsGallery(true)}
          style={{
            width: '100%',
            padding: '8px 0',
            backgroundColor: '#118DFF',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontFamily: POWERBI_FONT,
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'background-color 0.15s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0E7ADE'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#118DFF'}
        >
          <Plus size={14} />
          Add Visual
        </button>
      </div>
    </div>
  );
}
