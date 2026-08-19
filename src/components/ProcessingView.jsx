import { stageInfo } from '../lib/removeBg';

export default function ProcessingView({ originalUrl, fileName, progress, onCancel }) {
  const info = stageInfo(progress.key);
  const total = progress.total > 0;
  const pct = total ? Math.min(100, Math.max(0, (progress.current / progress.total) * 100)) : null;
  const isFetch = progress.key.startsWith('fetch');
  const mb = isFetch && total ? (progress.current / 1048576).toFixed(1) : null;
  const mbTotal = isFetch && total ? (progress.total / 1048576).toFixed(0) : null;

  return (
    <section className="card processing">
      <div className="processing-thumb">
        <img src={originalUrl} alt="Original upload preview" />
      </div>
      <div className="processing-info">
        <p className="processing-file">{fileName}</p>
        <h2 className="processing-stage">{info.label}…</h2>
        <p className="processing-detail">{info.detail}</p>

        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct ?? 0)}>
          <div className="progress-track">
            <div
              className={`progress-fill${pct === null ? ' progress-fill--indeterminate' : ''}`}
              style={pct !== null ? { width: `${pct}%` } : undefined}
            />
          </div>
          <span className="progress-pct">
            {pct !== null ? `${Math.round(pct)}%` : '…'}
            {mb && mbTotal ? ` · ${mb} / ${mbTotal} MB` : ''}
          </span>
        </div>

        <button className="btn btn--ghost btn--small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
