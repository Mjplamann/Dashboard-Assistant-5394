import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Image, Sparkles, ChevronDown, ChevronUp, X, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TEMPLATES = [
  { id: 'sales', label: 'Sales', icon: '📊', description: 'Revenue, orders, product performance' },
  { id: 'finance', label: 'Finance', icon: '💰', description: 'P&L, expenses, margins' },
  { id: 'hr', label: 'HR', icon: '👥', description: 'Headcount, turnover, hiring' },
  { id: 'marketing', label: 'Marketing', icon: '📢', description: 'Campaigns, conversions, ROI' },
  { id: 'operations', label: 'Operations', icon: '⚙️', description: 'Throughput, efficiency, quality' },
  { id: 'project', label: 'Project', icon: '📋', description: 'Tasks, velocity, milestones' },
  { id: 'customer', label: 'Customer Service', icon: '🎧', description: 'Tickets, CSAT, resolution' },
];

const EXAMPLE_PROMPTS = [
  'Create a sales dashboard with monthly revenue trends, product breakdown, and regional performance',
  'Build an HR analytics dashboard showing headcount by department and turnover trends',
  'Design a financial dashboard with P&L, expense breakdown, and margin analysis',
  'Show me a marketing dashboard with campaign ROI, conversion funnel, and channel performance',
];

export default function InputPanel({
  prompt,
  setPrompt,
  uploadedData,
  onFileUpload,
  onRemoveFile,
  referenceImage,
  onImageUpload,
  onRemoveImage,
  selectedTemplate,
  setSelectedTemplate,
  onGenerate,
  isGenerating,
}) {
  const [showTemplates, setShowTemplates] = useState(true);
  const [showExamples, setShowExamples] = useState(false);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileUpload(file);
    e.target.value = '';
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onImageUpload(file);
    e.target.value = '';
  };

  const handleExampleClick = (example) => {
    setPrompt(example);
    setShowExamples(false);
  };

  const canGenerate = prompt.trim().length > 0 || uploadedData || selectedTemplate;

  return (
    <div className="input-panel">
      <div className="input-panel-header">
        <LayoutDashboard size={20} />
        <h2>Power BI Generator</h2>
      </div>

      {/* Prompt Input */}
      <div className="input-section">
        <label className="input-label">Describe your dashboard</label>
        <div className="prompt-wrapper">
          <textarea
            className="prompt-input"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Create a sales dashboard with monthly revenue trends, product breakdown by category, and regional performance..."
            rows={4}
          />
          <button
            className="example-toggle"
            onClick={() => setShowExamples(!showExamples)}
            title="Show examples"
          >
            <Sparkles size={14} />
            <span>Examples</span>
          </button>
        </div>
        <AnimatePresence>
          {showExamples && (
            <motion.div
              className="examples-dropdown"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {EXAMPLE_PROMPTS.map((ex, i) => (
                <button key={i} className="example-item" onClick={() => handleExampleClick(ex)}>
                  {ex}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* File Upload */}
      <div className="input-section">
        <label className="input-label">
          <FileSpreadsheet size={14} />
          Data file (CSV / XLSX)
        </label>
        {uploadedData ? (
          <div className="file-badge">
            <FileSpreadsheet size={14} />
            <div className="file-info">
              <span className="file-name">{uploadedData.fileName}</span>
              <span className="file-meta">{uploadedData.totalRows} rows, {uploadedData.columns.length} columns</span>
            </div>
            <button className="remove-btn" onClick={onRemoveFile}><X size={14} /></button>
          </div>
        ) : (
          <button className="upload-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} />
            <span>Upload data file</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      {/* Image Upload */}
      <div className="input-section">
        <label className="input-label">
          <Image size={14} />
          Reference image (optional)
        </label>
        {referenceImage ? (
          <div className="image-preview-container">
            <img src={referenceImage.url} alt="Reference" className="image-thumbnail" />
            <div className="image-info">
              <span className="file-name">Reference image</span>
              {referenceImage.colors && (
                <div className="color-swatches">
                  {referenceImage.colors.slice(0, 6).map((c, i) => (
                    <span key={i} className="color-swatch" style={{ backgroundColor: c }} title={c} />
                  ))}
                </div>
              )}
            </div>
            <button className="remove-btn" onClick={onRemoveImage}><X size={14} /></button>
          </div>
        ) : (
          <button className="upload-btn" onClick={() => imageInputRef.current?.click()}>
            <Image size={16} />
            <span>Upload reference</span>
          </button>
        )}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          style={{ display: 'none' }}
        />
      </div>

      {/* Templates */}
      <div className="input-section">
        <button
          className="section-toggle"
          onClick={() => setShowTemplates(!showTemplates)}
        >
          <span className="input-label" style={{ margin: 0 }}>
            <LayoutDashboard size={14} />
            Quick templates
          </span>
          {showTemplates ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <AnimatePresence>
          {showTemplates && (
            <motion.div
              className="templates-grid"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  className={`template-card ${selectedTemplate === t.id ? 'active' : ''}`}
                  onClick={() => setSelectedTemplate(selectedTemplate === t.id ? null : t.id)}
                >
                  <span className="template-icon">{t.icon}</span>
                  <span className="template-label">{t.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Generate Button */}
      <button
        className={`generate-btn ${isGenerating ? 'generating' : ''}`}
        onClick={onGenerate}
        disabled={!canGenerate || isGenerating}
      >
        {isGenerating ? (
          <>
            <span className="spinner" />
            Generating...
          </>
        ) : (
          <>
            <Sparkles size={18} />
            Generate Dashboard
          </>
        )}
      </button>
    </div>
  );
}
