import React from 'react';
import { DashboardProvider } from '../context/DashboardContext';
import Toolbar from '../components/Toolbar';
import DataPanel from '../components/DataPanel';
import Canvas from '../components/Canvas';
import PropertyPanel from '../components/PropertyPanel';
import DataImportModal from '../components/DataImportModal';
import ExportModal from '../components/ExportModal';
import VisualsGallery from '../components/VisualsGallery';

function DashboardBuilder() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      width: '100vw',
      overflow: 'hidden',
    }}>
      {/* Top Toolbar */}
      <Toolbar />

      {/* Main Content Area */}
      <div style={{
        flex: 1,
        display: 'flex',
        overflow: 'hidden',
        minHeight: 0,
      }}>
        {/* Left Panel - Data Fields */}
        <DataPanel />

        {/* Center - Canvas */}
        <Canvas />

        {/* Right Panel - Properties */}
        <PropertyPanel />
      </div>

      {/* Modals */}
      <DataImportModal />
      <ExportModal />
      <VisualsGallery />
    </div>
  );
}

export default function Dashboard() {
  return (
    <DashboardProvider>
      <DashboardBuilder />
    </DashboardProvider>
  );
}
