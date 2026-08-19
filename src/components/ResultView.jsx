import { useRef, useState } from 'react';
import { bakeBackground } from '../lib/removeBg';

const SWATCHES = [
  { id: 'checker', label: 'Transparent', style: { background: 'repeating-conic-gradient(#2b2b38 0% 25%, #1c1c27 0% 50%) 0 0 / 18px 18px' } },
  { id: 'white', label: 'White', style: { background: '#ffffff' } },
  { id: 'black', label: 'Black', style: { background: '#0b0b12' } },
  { id: 'grad', label: 'Gradient', style: { background: 'linear-gradient(135deg, #8b5cf6, #d946ef 55%, #22d3ee)' } },
];

// Canvas-compatible bake values (CSS gradients don't work as canvas fillStyle).
const BAKE_BG = {
  white: '#ffffff',
  black: '#0b0b12',
  grad: { type: 'linear', stops: [[0, '#8b5cf6'], [0.55, '#d946ef'], [1, '#22d3ee']] },
};

function ComparisonSlider({ originalUrl, resultUrl, aspect, bgStyle }) {
  const ref = useRef(null);
  const dragging = useRef(false);
  const [pos, setPos] = useState(50);

  const updateFromX = (clientX) => {
    const rect = ref.current.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(2, Math.min(98, next)));
  };

  const onPointerDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromX(e.clientX);
  };
  const onPointerMove = (e) => {
    if (dragging.current) updateFromX(e.clientX);
  };
  const endDrag = () => {
    dragging.current = false;
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') setPos((p) => Math.max(2, p - 2));
    if (e.key === 'ArrowRight') setPos((p) => Math.min(98, p + 2));
  };

  return (
    <div
      className="compare"
      ref={ref}
      style={{ aspectRatio: `${aspect}`, width: `min(100%, calc(66vh * ${aspect}))` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="compare-stage" style={bgStyle}>
        <img src={resultUrl} alt="Background removed" draggable={false} />
      </div>
      <div className="compare-stage compare-original" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={originalUrl} alt="Original" draggable={false} />
      </div>

      <div
        className="compare-handle"
        style={{ left: `${pos}%` }}
        role="slider"
        tabIndex={0}
        aria-label="Compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        onKeyDown={onKeyDown}
      >
        <span className="handle-knob" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3 4 7l4 4" />
            <path d="M4 7h16" />
            <path d="m16 21 4-4-4-4" />
            <path d="M20 17H4" />
          </svg>
        </span>
      </div>

      <span className="compare-tag compare-tag--left" aria-hidden="true">Original</span>
      <span className="compare-tag compare-tag--right" aria-hidden="true">Removed</span>
    </div>
  );
}

export default function ResultView({ originalUrl, resultUrl, resultBlob, fileName, aspect, onReset }) {
  const [view, setView] = useState('compare');
  const [bgId, setBgId] = useState('checker');
  const [customColor, setCustomColor] = useState('#22d3ee');
  const [busy, setBusy] = useState(false);

  const activeSwatch = SWATCHES.find((s) => s.id === bgId);
  const bgStyle =
    bgId === 'custom' ? { background: customColor } : { ...activeSwatch.style };

  const baseName = (fileName || 'image').replace(/\.[^.]+$/, '');

  const bakeColor = () => {
    if (bgId === 'checker') return '#ffffff';
    if (bgId === 'custom') return customColor;
    return BAKE_BG[bgId];
  };

  const triggerDownload = (blob, ext) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}-no-bg.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const download = async (format, ext, transparent) => {
    if (!resultBlob || busy) return;
    setBusy(true);
    try {
      if (transparent) {
        triggerDownload(resultBlob, ext);
      } else {
        const baked = await bakeBackground(resultBlob, bakeColor(), `image/${format}`);
        triggerDownload(baked, ext);
      }
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card result">
      <div className="view-tabs" role="group" aria-label="Preview mode">
        <button
          className={`tab${view === 'compare' ? ' tab--active' : ''}`}
          aria-pressed={view === 'compare'}
          onClick={() => setView('compare')}
        >
          Compare
        </button>
        <button
          className={`tab${view === 'result' ? ' tab--active' : ''}`}
          aria-pressed={view === 'result'}
          onClick={() => setView('result')}
        >
          Result
        </button>
      </div>

      <div className="stage-frame">
        {view === 'compare' ? (
          <ComparisonSlider originalUrl={originalUrl} resultUrl={resultUrl} aspect={aspect} bgStyle={bgStyle} />
        ) : (
          <div className="stage-single" style={{ ...bgStyle, aspectRatio: `${aspect}`, width: `min(100%, calc(66vh * ${aspect}))` }}>
            <img src={resultUrl} alt="Background removed" draggable={false} />
          </div>
        )}
      </div>

      <div className="controls">
        <div className="control-group">
          <span className="control-label">Background</span>
          <div className="swatches">
            {SWATCHES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`swatch${bgId === s.id ? ' swatch--active' : ''}`}
                style={s.style}
                title={s.label}
                aria-label={s.label}
                aria-pressed={bgId === s.id}
                onClick={() => setBgId(s.id)}
              />
            ))}
            <label className={`swatch swatch--custom${bgId === 'custom' ? ' swatch--active' : ''}`} title="Custom color">
              <input
                type="color"
                value={customColor}
                aria-label="Custom background color"
                onChange={(e) => {
                  setCustomColor(e.target.value);
                  setBgId('custom');
                }}
              />
            </label>
          </div>
        </div>

        <div className="control-group control-group--grow">
          <span className="control-label">Download</span>
          <div className="downloads">
            <button className="btn btn--primary" disabled={busy} onClick={() => download('png', 'png', true)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              PNG · transparent
            </button>
            <button className="btn btn--secondary" disabled={busy} onClick={() => download('jpeg', 'jpg', false)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              JPG · with bg
            </button>
            <button className="btn btn--secondary" disabled={busy} onClick={() => download('webp', 'webp', false)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              WebP · with bg
            </button>
          </div>
        </div>

        <button className="btn btn--ghost" onClick={onReset}>
          New image
        </button>
      </div>
    </section>
  );
}
