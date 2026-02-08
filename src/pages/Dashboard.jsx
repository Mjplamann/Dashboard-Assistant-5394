import { useState, useCallback } from 'react';
import InputPanel from '../components/InputPanel';
import PowerBIPreview from '../components/PowerBIPreview';
import DaxPanel from '../components/DaxPanel';
import ExportButton from '../components/ExportButton';
import { generateDashboard } from '../engine/dashboardGenerator';
import { analyzeFile } from '../engine/dataAnalyzer';
import { Code2, Eye, Sparkles } from 'lucide-react';

export default function Dashboard() {
  // Input state
  const [prompt, setPrompt] = useState('');
  const [uploadedData, setUploadedData] = useState(null);
  const [referenceImage, setReferenceImage] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  // Generated state
  const [dashboard, setDashboard] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);

  // UI state
  const [showDaxPanel, setShowDaxPanel] = useState(false);

  const handleFileUpload = useCallback(async (file) => {
    try {
      setError(null);
      const data = await analyzeFile(file);
      setUploadedData(data);
    } catch (err) {
      setError(`Failed to read file: ${err.message}`);
    }
  }, []);

  const handleRemoveFile = useCallback(() => {
    setUploadedData(null);
  }, []);

  const handleImageUpload = useCallback((file) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const colors = extractColorsFromImage(img);
      setReferenceImage({ url, colors, fileName: file.name });
    };
    img.onerror = () => {
      setReferenceImage({ url, colors: [], fileName: file.name });
    };
    img.src = url;
  }, []);

  const handleRemoveImage = useCallback(() => {
    if (referenceImage?.url) URL.revokeObjectURL(referenceImage.url);
    setReferenceImage(null);
  }, [referenceImage]);

  const handleGenerate = useCallback(() => {
    setIsGenerating(true);
    setError(null);

    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          const result = generateDashboard(prompt, uploadedData, referenceImage, selectedTemplate);
          setDashboard(result);
        } catch (err) {
          setError(`Generation failed: ${err.message}`);
        } finally {
          setIsGenerating(false);
        }
      }, 300);
    });
  }, [prompt, uploadedData, referenceImage, selectedTemplate]);

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <InputPanel
          prompt={prompt}
          setPrompt={setPrompt}
          uploadedData={uploadedData}
          onFileUpload={handleFileUpload}
          onRemoveFile={handleRemoveFile}
          referenceImage={referenceImage}
          onImageUpload={handleImageUpload}
          onRemoveImage={handleRemoveImage}
          selectedTemplate={selectedTemplate}
          setSelectedTemplate={setSelectedTemplate}
          onGenerate={handleGenerate}
          isGenerating={isGenerating}
        />
      </aside>

      <main className="app-main">
        {dashboard && (
          <div className="app-toolbar">
            <div className="toolbar-left">
              <Eye size={14} />
              <span>Preview</span>
              <span className="toolbar-badge">1:1 Power BI rendering</span>
            </div>
            <div className="toolbar-right">
              <button
                className={`toolbar-btn ${showDaxPanel ? 'active' : ''}`}
                onClick={() => setShowDaxPanel(!showDaxPanel)}
              >
                <Code2 size={14} />
                DAX & Model
              </button>
              <ExportButton dashboard={dashboard} />
            </div>
          </div>
        )}

        <div className="app-preview-area">
          {error && (
            <div className="error-banner">{error}</div>
          )}

          {dashboard ? (
            <div className="preview-with-panel">
              <div className={`preview-main ${showDaxPanel ? 'with-panel' : ''}`}>
                <PowerBIPreview dashboard={dashboard} />
              </div>
              {showDaxPanel && (
                <DaxPanel dashboard={dashboard} onClose={() => setShowDaxPanel(false)} />
              )}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                  <rect x="8" y="32" width="14" height="38" rx="2" fill="#E8E8E8" />
                  <rect x="26" y="20" width="14" height="50" rx="2" fill="#D0D0D0" />
                  <rect x="44" y="8" width="14" height="62" rx="2" fill="#B8B8B8" />
                  <rect x="62" y="26" width="14" height="44" rx="2" fill="#A0A0A0" />
                  <circle cx="60" cy="16" r="8" fill="#F2C811" opacity="0.8" />
                  <path d="M57 16l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h2 className="empty-state-title">Power BI Dashboard Generator</h2>
              <p className="empty-state-text">
                Describe your dashboard in natural language, upload your data, or choose a template to generate a fully functional Power BI file.
              </p>
              <div className="empty-state-features">
                <div className="feature-item">
                  <Sparkles size={16} />
                  <span>Natural language to dashboard</span>
                </div>
                <div className="feature-item">
                  <Code2 size={16} />
                  <span>Auto-generated DAX measures</span>
                </div>
                <div className="feature-item">
                  <Eye size={16} />
                  <span>1:1 Power BI preview</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function extractColorsFromImage(img) {
  const canvas = document.createElement('canvas');
  const size = 50;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, size, size);

  const imageData = ctx.getImageData(0, 0, size, size).data;
  const colorMap = {};

  for (let i = 0; i < imageData.length; i += 16) {
    const r = Math.round(imageData[i] / 32) * 32;
    const g = Math.round(imageData[i + 1] / 32) * 32;
    const b = Math.round(imageData[i + 2] / 32) * 32;
    const a = imageData[i + 3];

    if (a < 128) continue;
    if (r > 224 && g > 224 && b > 224) continue;
    if (r < 32 && g < 32 && b < 32) continue;

    const key = `${r},${g},${b}`;
    colorMap[key] = (colorMap[key] || 0) + 1;
  }

  const sorted = Object.entries(colorMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return sorted.map(([rgb]) => {
    const [r, g, b] = rgb.split(',').map(Number);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  });
}
