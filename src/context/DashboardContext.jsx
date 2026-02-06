import React, { createContext, useContext, useReducer, useCallback } from 'react';
import { SAMPLE_DATASET, POWERBI_THEMES, DEFAULT_VISUAL_SIZE, VISUAL_TYPES } from '../utils/constants';

const DashboardContext = createContext(null);

// Initial state
const initialState = {
  datasets: [SAMPLE_DATASET],
  visuals: [],
  selectedVisualId: null,
  pageSettings: {
    title: 'My Dashboard',
    theme: 'default',
    background: '#F2F2F2',
    width: 1280,
    height: 720,
  },
  showDataImport: false,
  showExport: false,
  showVisualsGallery: false,
  dragField: null,
};

// Helper to generate IDs
let idCounter = 0;
const genId = (prefix = 'v') => `${prefix}_${Date.now()}_${++idCounter}`;

// Find next position on canvas that doesn't overlap
function findNextPosition(visuals) {
  if (visuals.length === 0) return { x: 1, y: 1 };

  // Try positions in a grid pattern
  const positions = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      positions.push({ x: col * 33 + 1, y: row * 33 + 1 });
    }
  }

  for (const pos of positions) {
    const overlaps = visuals.some((v) => {
      const vRight = v.position.x + v.position.w;
      const vBottom = v.position.y + v.position.h;
      const pRight = pos.x + DEFAULT_VISUAL_SIZE.w;
      const pBottom = pos.y + DEFAULT_VISUAL_SIZE.h;
      return !(pos.x >= vRight || pRight <= v.position.x || pos.y >= vBottom || pBottom <= v.position.y);
    });
    if (!overlaps) return pos;
  }

  // Fallback: place at offset from last visual
  const last = visuals[visuals.length - 1];
  return {
    x: ((last.position.x + 5) % 60),
    y: ((last.position.y + 5) % 60),
  };
}

// Reducer
function dashboardReducer(state, action) {
  switch (action.type) {
    case 'ADD_DATASET': {
      return {
        ...state,
        datasets: [...state.datasets, { ...action.payload, id: genId('ds') }],
        showDataImport: false,
      };
    }

    case 'REMOVE_DATASET': {
      return {
        ...state,
        datasets: state.datasets.filter((d) => d.id !== action.payload),
        visuals: state.visuals.filter((v) => v.datasetId !== action.payload),
      };
    }

    case 'ADD_VISUAL': {
      const type = action.payload;
      const typeDef = VISUAL_TYPES[type];
      if (!typeDef) return state;

      const pos = findNextPosition(state.visuals);
      const datasetId = state.datasets.length > 0 ? state.datasets[0].id : null;

      const newVisual = {
        id: genId('v'),
        type,
        title: typeDef.name,
        datasetId,
        fields: {
          axis: [],
          values: [],
          legend: [],
          category: [],
          target: [],
        },
        position: {
          x: pos.x,
          y: pos.y,
          w: type === 'card' || type === 'kpi' ? 20 : DEFAULT_VISUAL_SIZE.w,
          h: type === 'card' || type === 'kpi' ? 20 : DEFAULT_VISUAL_SIZE.h,
        },
        formatting: {
          showTitle: true,
          showLabels: true,
          showLegend: true,
          showGridlines: true,
          aggregation: 'sum',
          labelPosition: 'outside',
        },
      };

      return {
        ...state,
        visuals: [...state.visuals, newVisual],
        selectedVisualId: newVisual.id,
        showVisualsGallery: false,
      };
    }

    case 'REMOVE_VISUAL': {
      return {
        ...state,
        visuals: state.visuals.filter((v) => v.id !== action.payload),
        selectedVisualId: state.selectedVisualId === action.payload ? null : state.selectedVisualId,
      };
    }

    case 'SELECT_VISUAL': {
      return { ...state, selectedVisualId: action.payload };
    }

    case 'UPDATE_VISUAL': {
      const { id, changes } = action.payload;
      return {
        ...state,
        visuals: state.visuals.map((v) =>
          v.id === id ? { ...v, ...changes } : v
        ),
      };
    }

    case 'UPDATE_VISUAL_POSITION': {
      const { id, position } = action.payload;
      return {
        ...state,
        visuals: state.visuals.map((v) =>
          v.id === id ? { ...v, position: { ...v.position, ...position } } : v
        ),
      };
    }

    case 'SET_FIELD': {
      const { visualId, well, fieldName } = action.payload;
      return {
        ...state,
        visuals: state.visuals.map((v) => {
          if (v.id !== visualId) return v;
          const wellDef = VISUAL_TYPES[v.type]?.dataWells?.[well];
          const maxFields = wellDef?.maxFields || 1;
          const currentFields = v.fields[well] || [];

          // Don't add duplicates
          if (currentFields.includes(fieldName)) return v;

          const newFields = currentFields.length >= maxFields
            ? [...currentFields.slice(1), fieldName]
            : [...currentFields, fieldName];

          return {
            ...v,
            fields: { ...v.fields, [well]: newFields },
          };
        }),
      };
    }

    case 'REMOVE_FIELD': {
      const { visualId, well, index } = action.payload;
      return {
        ...state,
        visuals: state.visuals.map((v) => {
          if (v.id !== visualId) return v;
          const currentFields = [...(v.fields[well] || [])];
          currentFields.splice(index, 1);
          return { ...v, fields: { ...v.fields, [well]: currentFields } };
        }),
      };
    }

    case 'UPDATE_FORMATTING': {
      const { visualId, formatting } = action.payload;
      return {
        ...state,
        visuals: state.visuals.map((v) =>
          v.id === visualId ? { ...v, formatting: { ...v.formatting, ...formatting } } : v
        ),
      };
    }

    case 'UPDATE_PAGE_SETTINGS': {
      return {
        ...state,
        pageSettings: { ...state.pageSettings, ...action.payload },
      };
    }

    case 'SET_SHOW_DATA_IMPORT': {
      return { ...state, showDataImport: action.payload };
    }

    case 'SET_SHOW_EXPORT': {
      return { ...state, showExport: action.payload };
    }

    case 'SET_SHOW_VISUALS_GALLERY': {
      return { ...state, showVisualsGallery: action.payload };
    }

    case 'SET_DRAG_FIELD': {
      return { ...state, dragField: action.payload };
    }

    case 'DUPLICATE_VISUAL': {
      const source = state.visuals.find((v) => v.id === action.payload);
      if (!source) return state;
      const newVisual = {
        ...JSON.parse(JSON.stringify(source)),
        id: genId('v'),
        position: {
          ...source.position,
          x: Math.min(source.position.x + 3, 100 - source.position.w),
          y: Math.min(source.position.y + 3, 100 - source.position.h),
        },
      };
      return {
        ...state,
        visuals: [...state.visuals, newVisual],
        selectedVisualId: newVisual.id,
      };
    }

    case 'CHANGE_VISUAL_TYPE': {
      const { id, newType } = action.payload;
      return {
        ...state,
        visuals: state.visuals.map((v) =>
          v.id === id ? { ...v, type: newType, title: VISUAL_TYPES[newType]?.name || v.title } : v
        ),
      };
    }

    default:
      return state;
  }
}

// Provider component
export function DashboardProvider({ children }) {
  const [state, dispatch] = useReducer(dashboardReducer, initialState);

  const actions = {
    addDataset: useCallback((dataset) => dispatch({ type: 'ADD_DATASET', payload: dataset }), []),
    removeDataset: useCallback((id) => dispatch({ type: 'REMOVE_DATASET', payload: id }), []),
    addVisual: useCallback((type) => dispatch({ type: 'ADD_VISUAL', payload: type }), []),
    removeVisual: useCallback((id) => dispatch({ type: 'REMOVE_VISUAL', payload: id }), []),
    selectVisual: useCallback((id) => dispatch({ type: 'SELECT_VISUAL', payload: id }), []),
    updateVisual: useCallback((id, changes) => dispatch({ type: 'UPDATE_VISUAL', payload: { id, changes } }), []),
    updateVisualPosition: useCallback((id, position) => dispatch({ type: 'UPDATE_VISUAL_POSITION', payload: { id, position } }), []),
    setField: useCallback((visualId, well, fieldName) => dispatch({ type: 'SET_FIELD', payload: { visualId, well, fieldName } }), []),
    removeField: useCallback((visualId, well, index) => dispatch({ type: 'REMOVE_FIELD', payload: { visualId, well, index } }), []),
    updateFormatting: useCallback((visualId, formatting) => dispatch({ type: 'UPDATE_FORMATTING', payload: { visualId, formatting } }), []),
    updatePageSettings: useCallback((settings) => dispatch({ type: 'UPDATE_PAGE_SETTINGS', payload: settings }), []),
    setShowDataImport: useCallback((show) => dispatch({ type: 'SET_SHOW_DATA_IMPORT', payload: show }), []),
    setShowExport: useCallback((show) => dispatch({ type: 'SET_SHOW_EXPORT', payload: show }), []),
    setShowVisualsGallery: useCallback((show) => dispatch({ type: 'SET_SHOW_VISUALS_GALLERY', payload: show }), []),
    setDragField: useCallback((field) => dispatch({ type: 'SET_DRAG_FIELD', payload: field }), []),
    duplicateVisual: useCallback((id) => dispatch({ type: 'DUPLICATE_VISUAL', payload: id }), []),
    changeVisualType: useCallback((id, newType) => dispatch({ type: 'CHANGE_VISUAL_TYPE', payload: { id, newType } }), []),
  };

  const getTheme = useCallback(() => {
    return POWERBI_THEMES[state.pageSettings.theme] || POWERBI_THEMES.default;
  }, [state.pageSettings.theme]);

  const getDataset = useCallback((id) => {
    return state.datasets.find((d) => d.id === id);
  }, [state.datasets]);

  const getSelectedVisual = useCallback(() => {
    return state.visuals.find((v) => v.id === state.selectedVisualId);
  }, [state.visuals, state.selectedVisualId]);

  return (
    <DashboardContext.Provider value={{ state, actions, getTheme, getDataset, getSelectedVisual }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return context;
}
