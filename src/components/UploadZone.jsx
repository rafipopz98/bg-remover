import { useRef, useState } from 'react';

const ACCEPTED = 'image/png,image/jpeg,image/webp';

export default function UploadZone({ onFile }) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const pickFile = (list) => {
    const file = list?.[0];
    if (file) onFile(file);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div
      className={`dropzone${dragActive ? ' dropzone--active' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Upload an image to remove its background"
      onClick={() => inputRef.current?.click()}
      onKeyDown={handleKey}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        pickFile(e.dataTransfer.files);
      }}
      onPaste={(e) => pickFile(e.clipboardData.files)}
    >
      <div className="dropzone-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      </div>
      <p className="dropzone-title">Drag &amp; drop an image here</p>
      <p className="dropzone-sub">
        or <span className="dropzone-link">browse your files</span> — PNG, JPG or WebP
      </p>
      <p className="dropzone-hint">Paste from clipboard works too (⌘V)</p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        hidden
        onChange={(e) => {
          pickFile(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
