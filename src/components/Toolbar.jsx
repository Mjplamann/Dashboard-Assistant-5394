import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { POWERBI_THEMES, POWERBI_FONT } from '../utils/constants';
import {
  FileDown, Upload, Plus, Palette, Settings, LayoutDashboard,
  ChevronDown, Type,
} from 'lucide-react';

export default function Toolbar() {
  const { state, actions, getTheme } = useDashboard();
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const theme = getTheme();

  return (
    <div style={{
      height: 48,
      backgroundColor: '#333333',
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px',
      gap: 8,
      fontFamily: POWERBI_FONT,
      borderBottom: '2px solid #F2C811',
      flexShrink: 0,
    }}>
      {/* Power BI Logo / Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 16 }}>
        <LayoutDashboard size={20} color="#F2C811" />
        <span style={{ color: '#FFFFFF', fontSize: 14, fontWeight: 600, letterSpacing: 0.5 }}>
          Power BI Builder
        </span>
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 28, backgroundColor: '#555555' }} />

      {/* Page Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
        <Type size={14} color="#AAAAAA" />
        {editingTitle ? (
          <input
            autoFocus
            value={state.pageSettings.title}
            onChange={(e) => actions.updatePageSettings({ title: e.target.value })}
            onBlur={() => setEditingTitle(false)}
            onKeyDown={(e) => e.key === 'Enter' && setEditingTitle(false)}
            style={{
              background: '#444444',
              border: '1px solid #F2C811',
              color: '#FFFFFF',
              fontSize: 13,
              padding: '2px 8px',
              borderRadius: 2,
              outline: 'none',
              fontFamily: POWERBI_FONT,
              width: 200,
            }}
          />
        ) : (
          <span
            onClick={() => setEditingTitle(true)}
            style={{
              color: '#DDDDDD',
              fontSize: 13,
              cursor: 'pointer',
              padding: '2px 8px',
              borderRadius: 2,
            }}
            title="Click to edit title"
          >
            {state.pageSettings.title}
          </span>
        )}
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Action Buttons */}
      <ToolbarButton
        icon={<Upload size={15} />}
        label="Import Data"
        onClick={() => actions.setShowDataImport(true)}
      />

      <ToolbarButton
        icon={<Plus size={15} />}
        label="Add Visual"
        onClick={() => actions.setShowVisualsGallery(true)}
        highlight
      />

      {/* Theme Selector */}
      <div style={{ position: 'relative' }}>
        <ToolbarButton
          icon={<Palette size={15} />}
          label="Theme"
          onClick={() => setShowThemeMenu(!showThemeMenu)}
          suffix={<ChevronDown size={12} color="#AAAAAA" />}
        />
        {showThemeMenu && (
          <>
            <div
              style={{ position: 'fixed', inset: 0, zIndex: 100 }}
              onClick={() => setShowThemeMenu(false)}
            />
            <div style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: 4,
              backgroundColor: '#FFFFFF',
              borderRadius: 4,
              boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
              zIndex: 101,
              width: 220,
              overflow: 'hidden',
            }}>
              <div style={{ padding: '8px 12px', fontSize: 11, color: '#666666', fontWeight: 600, borderBottom: '1px solid #E6E6E6' }}>
                DASHBOARD THEME
              </div>
              {Object.entries(POWERBI_THEMES).map(([key, t]) => (
                <div
                  key={key}
                  onClick={() => {
                    actions.updatePageSettings({ theme: key, background: t.background });
                    setShowThemeMenu(false);
                  }}
                  style={{
                    padding: '10px 12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    backgroundColor: state.pageSettings.theme === key ? '#F0F0FF' : 'transparent',
                    borderLeft: state.pageSettings.theme === key ? '3px solid #118DFF' : '3px solid transparent',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F5F5F5'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = state.pageSettings.theme === key ? '#F0F0FF' : 'transparent'}
                >
                  <div style={{ display: 'flex', gap: 2 }}>
                    {t.colors.slice(0, 5).map((c, i) => (
                      <div key={i} style={{ width: 14, height: 14, borderRadius: 2, backgroundColor: c }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 12, color: '#333333' }}>{t.name}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <ToolbarButton
        icon={<FileDown size={15} />}
        label="Export"
        onClick={() => actions.setShowExport(true)}
      />
    </div>
  );
}

function ToolbarButton({ icon, label, onClick, highlight, suffix }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 12px',
        border: 'none',
        borderRadius: 3,
        cursor: 'pointer',
        fontFamily: POWERBI_FONT,
        fontSize: 12,
        fontWeight: 500,
        transition: 'all 0.15s',
        backgroundColor: highlight
          ? (hover ? '#F2C811' : '#E6BD0F')
          : (hover ? '#444444' : 'transparent'),
        color: highlight ? '#333333' : '#DDDDDD',
      }}
    >
      {icon}
      {label}
      {suffix}
    </button>
  );
}
