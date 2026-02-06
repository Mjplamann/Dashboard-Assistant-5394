import React, { useRef, useCallback } from 'react';
import { useDashboard } from '../context/DashboardContext';
import VisualCard from './VisualCard';
import { POWERBI_FONT, GRID_SNAP } from '../utils/constants';

export default function Canvas() {
  const { state, actions, getTheme } = useDashboard();
  const canvasRef = useRef(null);
  const theme = getTheme();

  const handleCanvasClick = useCallback((e) => {
    // Deselect if clicking on canvas background
    if (e.target === canvasRef.current || e.target.classList.contains('canvas-bg')) {
      actions.selectVisual(null);
    }
  }, [actions]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      // If a field is dropped on the canvas (not on a visual), and a visual is selected, add to it
      if (data.fieldName && state.selectedVisualId) {
        // This is handled by VisualCard/PropertyPanel drop handlers
      }
    } catch {
      // Ignore
    }
  }, [state.selectedVisualId]);

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: '#E0E0E0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        overflow: 'auto',
        minWidth: 0,
      }}
    >
      {/* Canvas with 16:9 aspect ratio */}
      <div
        ref={canvasRef}
        className="canvas-bg"
        onClick={handleCanvasClick}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        style={{
          width: '100%',
          maxWidth: 1280,
          aspectRatio: '16 / 9',
          backgroundColor: theme.background,
          position: 'relative',
          boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
          overflow: 'hidden',
        }}
      >
        {/* Grid overlay (subtle) */}
        <div
          className="canvas-bg"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(to right, rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.03) 1px, transparent 1px)',
            backgroundSize: `${100 / 12}% ${100 / 8}%`,
            pointerEvents: 'none',
          }}
        />

        {/* Visuals */}
        {state.visuals.map((visual) => (
          <VisualCard key={visual.id} visual={visual} canvasRef={canvasRef} />
        ))}

        {/* Empty state */}
        {state.visuals.length === 0 && (
          <div
            className="canvas-bg"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: POWERBI_FONT,
              color: '#999999',
              pointerEvents: 'none',
            }}
          >
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#CCCCCC" strokeWidth="1">
              <rect x="2" y="2" width="9" height="9" rx="1" />
              <rect x="13" y="2" width="9" height="5" rx="1" />
              <rect x="2" y="13" width="9" height="9" rx="1" />
              <rect x="13" y="9" width="9" height="6" rx="1" />
              <rect x="13" y="17" width="9" height="5" rx="1" />
            </svg>
            <div style={{ fontSize: 16, marginTop: 12, fontWeight: 500 }}>Your dashboard canvas</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>
              Click <strong>Add Visual</strong> to get started, or import your data first
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
