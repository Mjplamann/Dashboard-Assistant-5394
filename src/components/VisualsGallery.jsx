import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { VISUAL_TYPES, POWERBI_FONT } from '../utils/constants';
import {
  X, BarChart3, BarChart2, LineChart, AreaChart, PieChart,
  CreditCard, LayoutList, Table, Gauge, LayoutGrid, TrendingUp,
} from 'lucide-react';

const iconMap = {
  BarChart3: BarChart3,
  BarChart2: BarChart2,
  LineChart: LineChart,
  AreaChart: AreaChart,
  PieChart: PieChart,
  CreditCard: CreditCard,
  LayoutList: LayoutList,
  Table: Table,
  Gauge: Gauge,
  LayoutGrid: LayoutGrid,
  TrendingUp: TrendingUp,
};

const categories = [
  { key: 'all', label: 'All' },
  { key: 'bar', label: 'Bar & Column' },
  { key: 'line', label: 'Line & Area' },
  { key: 'pie', label: 'Pie & Donut' },
  { key: 'kpi', label: 'KPI & Cards' },
  { key: 'table', label: 'Table' },
  { key: 'other', label: 'Other' },
];

export default function VisualsGallery() {
  const { state, actions } = useDashboard();
  const [filter, setFilter] = useState('all');

  if (!state.showVisualsGallery) return null;

  const handleClose = () => actions.setShowVisualsGallery(false);

  const filteredTypes = Object.entries(VISUAL_TYPES).filter(
    ([, def]) => filter === 'all' || def.category === filter
  );

  const handleAdd = (type) => {
    actions.addVisual(type);
    handleClose();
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
            Add Visual
          </h2>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex' }}>
            <X size={18} color="#666666" />
          </button>
        </div>

        {/* Category filter */}
        <div style={{
          display: 'flex',
          gap: 4,
          padding: '12px 20px',
          borderBottom: '1px solid #F0F0F0',
          overflowX: 'auto',
        }}>
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setFilter(cat.key)}
              style={{
                padding: '5px 14px',
                border: 'none',
                borderRadius: 20,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: filter === cat.key ? 600 : 400,
                fontFamily: POWERBI_FONT,
                backgroundColor: filter === cat.key ? '#118DFF' : '#F0F0F0',
                color: filter === cat.key ? '#FFFFFF' : '#666666',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s',
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Visual type grid */}
        <div style={{
          flex: 1,
          overflow: 'auto',
          padding: 20,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 12,
          alignContent: 'start',
        }}>
          {filteredTypes.map(([key, def]) => {
            const IconComponent = iconMap[def.icon] || BarChart2;
            return (
              <div
                key={key}
                onClick={() => handleAdd(key)}
                style={{
                  padding: '16px 12px',
                  border: '1px solid #E6E6E6',
                  borderRadius: 6,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.15s',
                  backgroundColor: '#FFFFFF',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#118DFF';
                  e.currentTarget.style.backgroundColor = '#F8FAFF';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(17,141,255,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#E6E6E6';
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: 8,
                  backgroundColor: '#F0F7FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                }}>
                  <IconComponent size={24} color="#118DFF" />
                </div>
                <div style={{ marginTop: 8, fontSize: 12, fontWeight: 500, color: '#333333' }}>
                  {def.name}
                </div>
                <div style={{ marginTop: 2, fontSize: 10, color: '#999999' }}>
                  {Object.values(def.dataWells).map((w) => w.label).join(', ')}
                </div>
              </div>
            );
          })}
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
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
