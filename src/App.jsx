import { useCallback, useEffect, useRef, useState } from 'react';
import { removeImageBackground } from './lib/removeBg';
import UploadZone from './components/UploadZone';
import ProcessingView from './components/ProcessingView';
import ResultView from './components/ResultView';
import './App.css';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

export default function App() {
  const [phase, setPhase] = useState('idle'); // idle | processing | done | error
  const [originalUrl, setOriginalUrl] = useState('');
  const [resultBlob, setResultBlob] = useState(null);
  const [resultUrl, setResultUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState({ key: '', current: 0, total: 0 });
  const [aspect, setAspect] = useState(4 / 3);

  const urlsRef = useRef([]);
  const requestIdRef = useRef(0);

  const rememberUrl = (url) => {
    urlsRef.current.push(url);
    return url;
  };

  const cleanupUrls = useCallback(() => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  }, []);

  useEffect(() => () => cleanupUrls(), [cleanupUrls]);

  // Track the natural aspect ratio of the uploaded image for the preview stage.
  useEffect(() => {
    if (!originalUrl) return;
    const img = new Image();
    img.onload = () => setAspect(img.naturalWidth / img.naturalHeight);
    img.src = originalUrl;
  }, [originalUrl]);

  const reset = useCallback(() => {
    // Invalidate any in-flight background-removal request.
    requestIdRef.current += 1;
    cleanupUrls();
    setPhase('idle');
    setOriginalUrl('');
    setResultBlob(null);
    setResultUrl('');
    setFileName('');
    setError('');
    setProgress({ key: '', current: 0, total: 0 });
  }, [cleanupUrls]);

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;

      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError('That file type isn’t supported. Please upload a PNG, JPG or WebP image.');
        setPhase('error');
        return;
      }
      if (file.size > MAX_SIZE) {
        setError('That image is larger than 20 MB. Please try a smaller file.');
        setPhase('error');
        return;
      }

      // Capture this request so Cancel/New image can invalidate it mid-flight.
      const requestId = ++requestIdRef.current;
      const reportProgress = (p) => {
        if (requestId === requestIdRef.current) setProgress(p);
      };

      cleanupUrls();
      setError('');
      setProgress({ key: '', current: 0, total: 0 });
      setFileName(file.name);
      setOriginalUrl(rememberUrl(URL.createObjectURL(file)));
      setPhase('processing');

      try {
        let blob;
        try {
          blob = await removeImageBackground(file, reportProgress, 'gpu');
        } catch (gpuError) {
          if (requestId !== requestIdRef.current) return;
          console.warn('GPU path failed, retrying on CPU', gpuError);
          blob = await removeImageBackground(file, reportProgress, 'cpu');
        }
        if (requestId !== requestIdRef.current) return;
        setResultBlob(blob);
        setResultUrl(rememberUrl(URL.createObjectURL(blob)));
        setPhase('done');
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        console.error(err);
        const msg = err?.message;
        setError(
          msg && msg !== 'undefined'
            ? msg
            : 'Something went wrong while removing the background. Please try again.',
        );
        setPhase('error');
      }
    },
    [cleanupUrls],
  );

  return (
    <div className="app">
      <div className="orbs" aria-hidden="true">
        <div className="orb orb--violet" />
        <div className="orb orb--cyan" />
      </div>

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v9" />
              <path d="m8 9 4 4 4-4" />
              <path d="M5 20h14" />
            </svg>
          </span>
          <span className="brand-name">BlurMe</span>
          <span className="brand-tag">Background Remover</span>
        </div>
        <div className="topbar-actions">
          {phase !== 'idle' && (
            <button className="btn btn--ghost btn--small" onClick={reset}>
              New image
            </button>
          )}
          <span className="free-badge">100% free</span>
        </div>
      </header>

      <main className="main">
        {phase === 'idle' && (
          <>
            <section className="hero">
              <h1 className="hero-title">
                Remove backgrounds <span className="gradient-text">in seconds</span>
              </h1>
              <p className="hero-sub">
                Drop in a photo and our in-browser AI strips the background instantly. Free forever,
                no sign-up — your images are processed on your device and never uploaded anywhere.
              </p>
              <div className="chips">
                <span className="chip">🔒 Private — runs in your browser</span>
                <span className="chip">⚡ Fast AI cut-out</span>
                <span className="chip">🆓 Free, no sign-up</span>
              </div>
            </section>

            <UploadZone onFile={handleFile} />

            <section className="steps" aria-label="How it works">
              <div className="step">
                <span className="step-num">1</span>
                <p className="step-title">Upload</p>
                <p className="step-desc">Drag, click or paste any photo.</p>
              </div>
              <div className="step">
                <span className="step-num">2</span>
                <p className="step-title">AI removes the background</p>
                <p className="step-desc">Runs locally with an on-device neural network.</p>
              </div>
              <div className="step">
                <span className="step-num">3</span>
                <p className="step-title">Download</p>
                <p className="step-desc">Grab a transparent PNG or add a new background.</p>
              </div>
            </section>
          </>
        )}

        {phase === 'processing' && (
          <ProcessingView originalUrl={originalUrl} fileName={fileName} progress={progress} onCancel={reset} />
        )}

        {phase === 'done' && (
          <ResultView
            originalUrl={originalUrl}
            resultUrl={resultUrl}
            resultBlob={resultBlob}
            fileName={fileName}
            aspect={aspect}
            onReset={reset}
          />
        )}

        {phase === 'error' && (
          <section className="card error-card">
            <span className="error-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v4" />
                <path d="M12 16h.01" />
              </svg>
            </span>
            <h2 className="error-title">Couldn’t process that image</h2>
            <p className="error-text">{error}</p>
            <button className="btn btn--primary" onClick={reset}>
              Try another image
            </button>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>
          🔒 Your images never leave your device — processing happens locally in your browser.
        </p>
        <p className="footer-attribution">Built with React, Vite &amp; @imgly/background-removal</p>
      </footer>
    </div>
  );
}
