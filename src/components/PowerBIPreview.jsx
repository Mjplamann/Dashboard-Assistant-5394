import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Monitor } from 'lucide-react';
import VisualRenderer from './VisualRenderer';

const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

export default function PowerBIPreview({ dashboard }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [autoFit, setAutoFit] = useState(true);

  useEffect(() => {
    if (!autoFit || !containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const scaleX = (width - 32) / CANVAS_WIDTH;
        const scaleY = (height - 32) / CANVAS_HEIGHT;
        setScale(Math.min(scaleX, scaleY, 1));
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, [autoFit]);

  if (!dashboard) return null;

  const page = dashboard.pages[0];
  const theme = dashboard.theme;

  const handleZoomIn = () => { setAutoFit(false); setScale(s => Math.min(s + 0.1, 2)); };
  const handleZoomOut = () => { setAutoFit(false); setScale(s => Math.max(s - 0.1, 0.3)); };
  const handleFitToScreen = () => { setAutoFit(true); };

  return (
    <div className="pbi-preview-wrapper" ref={containerRef}>
      {/* Power BI Top Bar */}
      <div className="pbi-topbar">
        <div className="pbi-topbar-left">
          <div className="pbi-logo">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="6" width="3" height="9" rx="0.5" fill="#F2C811" />
              <rect x="5" y="3" width="3" height="12" rx="0.5" fill="#F2C811" />
              <rect x="9" y="0" width="3" height="15" rx="0.5" fill="#F2C811" />
            </svg>
          </div>
          <span className="pbi-title">{page.displayName || 'Report'}</span>
        </div>
        <div className="pbi-topbar-right">
          <div className="pbi-zoom-controls">
            <button onClick={handleZoomOut} title="Zoom out"><ZoomOut size={14} /></button>
            <span className="zoom-label">{Math.round(scale * 100)}%</span>
            <button onClick={handleZoomIn} title="Zoom in"><ZoomIn size={14} /></button>
            <button onClick={handleFitToScreen} title="Fit to screen"><Maximize2 size={14} /></button>
          </div>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="pbi-canvas-area">
        <div
          className="pbi-canvas"
          style={{
            width: CANVAS_WIDTH,
            height: CANVAS_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: 'top center',
            backgroundColor: theme.background,
          }}
        >
          {/* KPI Cards */}
          {page.kpis?.map((kpi, i) => {
            const count = page.kpis.length;
            const gap = 12;
            const w = (CANVAS_WIDTH - 32 - (count - 1) * gap) / count;
            const x = 16 + i * (w + gap);
            return (
              <motion.div
                key={kpi.id}
                className="pbi-visual-container"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                style={{
                  position: 'absolute',
                  left: x,
                  top: 16,
                  width: w,
                  height: 100,
                  backgroundColor: theme.cardBackground,
                }}
              >
                <div className="pbi-visual-header">
                  <span className="pbi-visual-title">{kpi.title}</span>
                </div>
                <div className="pbi-visual-body" style={{ height: 52 }}>
                  <VisualRenderer
                    visual={{ ...kpi, data: kpi.data ? [kpi.data] : kpi.data }}
                    containerWidth={w - 16}
                    containerHeight={52}
                  />
                </div>
              </motion.div>
            );
          })}

          {/* Chart Visuals */}
          {page.visuals?.map((visual, i) => (
            <motion.div
              key={visual.id}
              className="pbi-visual-container"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              style={{
                position: 'absolute',
                left: visual.x,
                top: visual.y,
                width: visual.width,
                height: visual.height,
                backgroundColor: theme.cardBackground,
              }}
            >
              <div className="pbi-visual-header">
                <span className="pbi-visual-title">{visual.title}</span>
                <div className="pbi-visual-actions">
                  <span className="pbi-visual-action" title="More options">⋮</span>
                </div>
              </div>
              <div className="pbi-visual-body" style={{ height: visual.height - 48 }}>
                <VisualRenderer
                  visual={visual}
                  containerWidth={visual.width - 16}
                  containerHeight={visual.height - 48}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Page Tabs */}
      <div className="pbi-page-tabs">
        <div className="pbi-page-tab active">
          <Monitor size={12} />
          <span>{page.displayName || 'Page 1'}</span>
        </div>
        <button className="pbi-add-page" title="Add page">+</button>
      </div>
    </div>
  );
}
