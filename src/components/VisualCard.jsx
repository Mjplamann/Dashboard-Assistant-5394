import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useDashboard } from '../context/DashboardContext';
import VisualRenderer from './visuals/index';
import { POWERBI_FONT, GRID_SNAP, VISUAL_TYPES } from '../utils/constants';
import { GripHorizontal, X, Copy, MoreVertical } from 'lucide-react';

export default function VisualCard({ visual, canvasRef }) {
  const { state, actions, getTheme, getDataset } = useDashboard();
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const dragStart = useRef(null);
  const theme = getTheme();
  const isSelected = state.selectedVisualId === visual.id;
  const dataset = getDataset(visual.datasetId);

  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.visual-menu') || e.target.closest('.resize-handle')) return;
    e.preventDefault();
    e.stopPropagation();
    actions.selectVisual(visual.id);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: visual.position.x,
      startY: visual.position.y,
      canvasW: rect.width,
      canvasH: rect.height,
    };
    setIsDragging(true);
  }, [visual, actions, canvasRef]);

  const handleResizeDown = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    actions.selectVisual(visual.id);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startW: visual.position.w,
      startH: visual.position.h,
      canvasW: rect.width,
      canvasH: rect.height,
    };
    setIsResizing(true);
  }, [visual, actions, canvasRef]);

  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e) => {
      if (!dragStart.current) return;
      const ds = dragStart.current;

      if (isDragging) {
        const dx = ((e.clientX - ds.mouseX) / ds.canvasW) * 100;
        const dy = ((e.clientY - ds.mouseY) / ds.canvasH) * 100;
        let newX = Math.round((ds.startX + dx) / GRID_SNAP) * GRID_SNAP;
        let newY = Math.round((ds.startY + dy) / GRID_SNAP) * GRID_SNAP;
        newX = Math.max(0, Math.min(100 - visual.position.w, newX));
        newY = Math.max(0, Math.min(100 - visual.position.h, newY));
        actions.updateVisualPosition(visual.id, { x: newX, y: newY });
      }

      if (isResizing) {
        const dx = ((e.clientX - ds.mouseX) / ds.canvasW) * 100;
        const dy = ((e.clientY - ds.mouseY) / ds.canvasH) * 100;
        let newW = Math.round((ds.startW + dx) / GRID_SNAP) * GRID_SNAP;
        let newH = Math.round((ds.startH + dy) / GRID_SNAP) * GRID_SNAP;
        newW = Math.max(10, Math.min(100 - visual.position.x, newW));
        newH = Math.max(10, Math.min(100 - visual.position.y, newH));
        actions.updateVisualPosition(visual.id, { w: newW, h: newH });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      dragStart.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, visual, actions]);

  // Handle field drop on the visual
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      if (data.fieldName) {
        actions.selectVisual(visual.id);
        // Auto-assign to best matching well
        const typeDef = VISUAL_TYPES[visual.type];
        if (typeDef) {
          const wells = Object.entries(typeDef.dataWells);
          for (const [wellName, wellDef] of wells) {
            if (wellDef.accepts.includes(data.fieldType)) {
              const currentFields = visual.fields[wellName] || [];
              if (currentFields.length < wellDef.maxFields && !currentFields.includes(data.fieldName)) {
                actions.setField(visual.id, wellName, data.fieldName);
                if (data.datasetId) {
                  actions.updateVisual(visual.id, { datasetId: data.datasetId });
                }
                return;
              }
            }
          }
        }
      }
    } catch {
      // Ignore
    }
  };

  return (
    <>
      <div
        onMouseDown={handleMouseDown}
        onClick={(e) => {
          e.stopPropagation();
          actions.selectVisual(visual.id);
        }}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        style={{
          position: 'absolute',
          left: `${visual.position.x}%`,
          top: `${visual.position.y}%`,
          width: `${visual.position.w}%`,
          height: `${visual.position.h}%`,
          backgroundColor: theme.cardBackground,
          boxShadow: isSelected
            ? '0 0 0 2px #118DFF, 0 2px 8px rgba(0,0,0,0.15)'
            : '0 1px 4px rgba(0,0,0,0.1)',
          cursor: isDragging ? 'grabbing' : 'grab',
          zIndex: isSelected ? 10 : 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transition: isDragging || isResizing ? 'none' : 'box-shadow 0.15s',
          userSelect: 'none',
        }}
      >
        {/* Title Bar */}
        {visual.formatting?.showTitle && (
          <div style={{
            padding: '8px 12px 2px',
            fontSize: 12,
            fontWeight: 600,
            color: theme.foreground,
            fontFamily: POWERBI_FONT,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
              {visual.title}
            </span>
            {isSelected && (
              <div className="visual-menu" style={{ display: 'flex', alignItems: 'center', gap: 2, position: 'relative' }}>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', borderRadius: 2 }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F0F0F0'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <MoreVertical size={14} color="#999999" />
                </button>
                {showMenu && <VisualMenu visual={visual} onClose={() => setShowMenu(false)} />}
              </div>
            )}
          </div>
        )}

        {/* Chart Content */}
        <div style={{ flex: 1, minHeight: 0, padding: '4px 8px 8px' }}>
          <VisualRenderer
            visual={visual}
            data={dataset?.rows || []}
            colors={theme.colors}
          />
        </div>

        {/* Resize Handle */}
        {isSelected && (
          <div
            className="resize-handle"
            onMouseDown={handleResizeDown}
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              width: 16,
              height: 16,
              cursor: 'se-resize',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="10" height="10" viewBox="0 0 10 10">
              <path d="M9 1L1 9M9 5L5 9M9 9L9 9" stroke="#118DFF" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        )}
      </div>
    </>
  );
}

function VisualMenu({ visual, onClose }) {
  const { actions } = useDashboard();

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 50 }} onClick={onClose} />
      <div style={{
        position: 'absolute',
        top: '100%',
        right: 0,
        backgroundColor: '#FFFFFF',
        boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
        borderRadius: 4,
        overflow: 'hidden',
        zIndex: 51,
        width: 160,
        fontFamily: POWERBI_FONT,
        fontSize: 12,
      }}>
        <MenuItem icon={<Copy size={13} />} label="Duplicate" onClick={() => { actions.duplicateVisual(visual.id); onClose(); }} />
        <MenuItem icon={<X size={13} />} label="Remove" onClick={() => { actions.removeVisual(visual.id); onClose(); }} danger />
      </div>
    </>
  );
}

function MenuItem({ icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        width: '100%',
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        fontFamily: POWERBI_FONT,
        fontSize: 12,
        color: danger ? '#D13438' : '#333333',
        textAlign: 'left',
      }}
      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F5F5F5'}
      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
    >
      {icon}
      {label}
    </button>
  );
}
