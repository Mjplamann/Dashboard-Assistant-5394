import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { POWERBI_FONT, VISUAL_TYPES, AGGREGATIONS } from '../utils/constants';
import {
  Settings, Hash, Type, Calendar, X, ChevronDown, ChevronRight,
  Eye, EyeOff, Palette,
} from 'lucide-react';

const typeIcons = {
  number: <Hash size={11} color="#118DFF" />,
  text: <Type size={11} color="#E66C37" />,
  date: <Calendar size={11} color="#6B007B" />,
};

export default function PropertyPanel() {
  const { state, actions, getDataset, getSelectedVisual, getTheme } = useDashboard();
  const selectedVisual = getSelectedVisual();
  const theme = getTheme();

  if (!selectedVisual) {
    return (
      <div style={{
        width: 260,
        backgroundColor: '#FAFAFA',
        borderLeft: '1px solid #E6E6E6',
        fontFamily: POWERBI_FONT,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        color: '#999999',
        fontSize: 12,
        textAlign: 'center',
        flexShrink: 0,
      }}>
        <Settings size={32} color="#DDDDDD" />
        <div style={{ marginTop: 8 }}>Select a visual to configure</div>
      </div>
    );
  }

  const typeDef = VISUAL_TYPES[selectedVisual.type];
  const dataset = getDataset(selectedVisual.datasetId);

  return (
    <div style={{
      width: 260,
      backgroundColor: '#FAFAFA',
      borderLeft: '1px solid #E6E6E6',
      fontFamily: POWERBI_FONT,
      fontSize: 12,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      flexShrink: 0,
    }}>
      {/* Header */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid #E6E6E6',
        fontWeight: 600,
        color: '#333333',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <Settings size={14} />
        Visual Properties
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {/* Visual Type */}
        <PanelSection title="Visual Type" defaultOpen>
          <VisualTypeSelector visual={selectedVisual} />
        </PanelSection>

        {/* Title Configuration */}
        <PanelSection title="Title" defaultOpen>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={selectedVisual.formatting?.showTitle !== false}
                onChange={(e) => actions.updateFormatting(selectedVisual.id, { showTitle: e.target.checked })}
                style={{ accentColor: '#118DFF' }}
              />
              <span>Show title</span>
            </label>
            <input
              value={selectedVisual.title}
              onChange={(e) => actions.updateVisual(selectedVisual.id, { title: e.target.value })}
              style={{
                width: '100%',
                padding: '5px 8px',
                border: '1px solid #DDDDDD',
                borderRadius: 3,
                fontFamily: POWERBI_FONT,
                fontSize: 12,
                outline: 'none',
              }}
              onFocus={(e) => e.target.style.borderColor = '#118DFF'}
              onBlur={(e) => e.target.style.borderColor = '#DDDDDD'}
            />
          </div>
        </PanelSection>

        {/* Data Wells */}
        <PanelSection title="Data Fields" defaultOpen>
          {typeDef && Object.entries(typeDef.dataWells).map(([wellName, wellDef]) => (
            <DataWell
              key={wellName}
              wellName={wellName}
              wellDef={wellDef}
              visual={selectedVisual}
              dataset={dataset}
            />
          ))}

          {/* Dataset selector */}
          {state.datasets.length > 1 && (
            <div style={{ marginTop: 8 }}>
              <label style={{ fontSize: 10, color: '#666666', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                DATASET
              </label>
              <select
                value={selectedVisual.datasetId || ''}
                onChange={(e) => actions.updateVisual(selectedVisual.id, { datasetId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  border: '1px solid #DDDDDD',
                  borderRadius: 3,
                  fontSize: 11,
                  fontFamily: POWERBI_FONT,
                  outline: 'none',
                }}
              >
                {state.datasets.map((ds) => (
                  <option key={ds.id} value={ds.id}>{ds.name}</option>
                ))}
              </select>
            </div>
          )}
        </PanelSection>

        {/* Formatting */}
        <PanelSection title="Format">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {/* Aggregation */}
            <div>
              <label style={{ fontSize: 10, color: '#666666', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                AGGREGATION
              </label>
              <select
                value={selectedVisual.formatting?.aggregation || 'sum'}
                onChange={(e) => actions.updateFormatting(selectedVisual.id, { aggregation: e.target.value })}
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  border: '1px solid #DDDDDD',
                  borderRadius: 3,
                  fontSize: 11,
                  fontFamily: POWERBI_FONT,
                  outline: 'none',
                }}
              >
                {Object.entries(AGGREGATIONS).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>

            {/* Toggle options */}
            <ToggleOption
              label="Data labels"
              checked={selectedVisual.formatting?.showLabels !== false}
              onChange={(v) => actions.updateFormatting(selectedVisual.id, { showLabels: v })}
            />
            <ToggleOption
              label="Legend"
              checked={selectedVisual.formatting?.showLegend !== false}
              onChange={(v) => actions.updateFormatting(selectedVisual.id, { showLegend: v })}
            />
            <ToggleOption
              label="Gridlines"
              checked={selectedVisual.formatting?.showGridlines !== false}
              onChange={(v) => actions.updateFormatting(selectedVisual.id, { showGridlines: v })}
            />
          </div>
        </PanelSection>

        {/* Position & Size */}
        <PanelSection title="Position & Size">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <PositionInput label="X" value={selectedVisual.position.x} onChange={(v) => actions.updateVisualPosition(selectedVisual.id, { x: v })} />
            <PositionInput label="Y" value={selectedVisual.position.y} onChange={(v) => actions.updateVisualPosition(selectedVisual.id, { y: v })} />
            <PositionInput label="W" value={selectedVisual.position.w} onChange={(v) => actions.updateVisualPosition(selectedVisual.id, { w: v })} />
            <PositionInput label="H" value={selectedVisual.position.h} onChange={(v) => actions.updateVisualPosition(selectedVisual.id, { h: v })} />
          </div>
        </PanelSection>
      </div>
    </div>
  );
}

function PanelSection({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ borderBottom: '1px solid #E6E6E6' }}>
      <div
        onClick={() => setOpen(!open)}
        style={{
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          cursor: 'pointer',
          fontWeight: 600,
          color: '#555555',
          fontSize: 11,
          userSelect: 'none',
        }}
      >
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        {title}
      </div>
      {open && <div style={{ padding: '0 14px 10px' }}>{children}</div>}
    </div>
  );
}

function DataWell({ wellName, wellDef, visual, dataset }) {
  const { actions } = useDashboard();
  const fields = visual.fields[wellName] || [];

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.style.backgroundColor = '#E8F0FE';
    e.currentTarget.style.borderColor = '#118DFF';
  };

  const handleDragLeave = (e) => {
    e.currentTarget.style.backgroundColor = '#F5F5F5';
    e.currentTarget.style.borderColor = '#DDDDDD';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.style.backgroundColor = '#F5F5F5';
    e.currentTarget.style.borderColor = '#DDDDDD';

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      if (data.fieldName && wellDef.accepts.includes(data.fieldType)) {
        actions.setField(visual.id, wellName, data.fieldName);
        if (data.datasetId) {
          actions.updateVisual(visual.id, { datasetId: data.datasetId });
        }
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div style={{ marginBottom: 8 }}>
      <label style={{ fontSize: 10, color: '#666666', fontWeight: 600, display: 'block', marginBottom: 3, textTransform: 'uppercase' }}>
        {wellDef.label}
      </label>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          minHeight: 28,
          backgroundColor: '#F5F5F5',
          border: '1px dashed #DDDDDD',
          borderRadius: 3,
          padding: fields.length ? 4 : 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          transition: 'all 0.15s',
        }}
      >
        {fields.length === 0 && (
          <div style={{
            padding: '5px 8px',
            color: '#AAAAAA',
            fontSize: 10,
            textAlign: 'center',
          }}>
            Drag field here ({wellDef.accepts.join(', ')})
          </div>
        )}
        {fields.map((f, i) => {
          const col = dataset?.columns?.find((c) => c.name === f);
          const fieldType = col?.type || 'text';
          return (
            <div key={`${f}-${i}`} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 6px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E6E6E6',
              borderRadius: 2,
              fontSize: 11,
            }}>
              {typeIcons[fieldType]}
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f}</span>
              <button
                onClick={() => actions.removeField(visual.id, wellName, i)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 1,
                  display: 'flex',
                  opacity: 0.5,
                  flexShrink: 0,
                }}
              >
                <X size={10} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function VisualTypeSelector({ visual }) {
  const { actions } = useDashboard();
  const [open, setOpen] = useState(false);
  const currentType = VISUAL_TYPES[visual.type];

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 8px',
          border: '1px solid #DDDDDD',
          borderRadius: 3,
          background: '#FFFFFF',
          cursor: 'pointer',
          fontFamily: POWERBI_FONT,
          fontSize: 11,
        }}
      >
        <span>{currentType?.name || visual.type}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 50 }} onClick={() => setOpen(false)} />
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 51,
            backgroundColor: '#FFFFFF',
            border: '1px solid #DDDDDD',
            borderRadius: 3,
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            maxHeight: 200,
            overflow: 'auto',
          }}>
            {Object.entries(VISUAL_TYPES).map(([key, def]) => (
              <div
                key={key}
                onClick={() => { actions.changeVisualType(visual.id, key); setOpen(false); }}
                style={{
                  padding: '6px 8px',
                  cursor: 'pointer',
                  fontSize: 11,
                  backgroundColor: visual.type === key ? '#EEF4FF' : 'transparent',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F5F5F5'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = visual.type === key ? '#EEF4FF' : 'transparent'}
              >
                {def.name}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ToggleOption({ label, checked, onChange }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
      <span style={{ color: '#555555' }}>{label}</span>
      <div
        onClick={(e) => { e.preventDefault(); onChange(!checked); }}
        style={{
          width: 32,
          height: 18,
          borderRadius: 9,
          backgroundColor: checked ? '#118DFF' : '#CCCCCC',
          position: 'relative',
          transition: 'background-color 0.2s',
          cursor: 'pointer',
        }}
      >
        <div style={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          backgroundColor: '#FFFFFF',
          position: 'absolute',
          top: 2,
          left: checked ? 16 : 2,
          transition: 'left 0.2s',
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        }} />
      </div>
    </label>
  );
}

function PositionInput({ label, value, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: '#888888', width: 14 }}>{label}</span>
      <input
        type="number"
        value={Math.round(value)}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        style={{
          width: '100%',
          padding: '3px 6px',
          border: '1px solid #DDDDDD',
          borderRadius: 3,
          fontSize: 11,
          fontFamily: POWERBI_FONT,
          outline: 'none',
        }}
        onFocus={(e) => e.target.style.borderColor = '#118DFF'}
        onBlur={(e) => e.target.style.borderColor = '#DDDDDD'}
      />
    </div>
  );
}
