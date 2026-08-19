import { removeBackground } from '@imgly/background-removal';

// Smallest + fastest model that runs entirely in the browser.
// The model (~44 MB) is fetched once from the public CDN and cached.
export const MODEL = 'isnet_quint8';

/**
 * Map a library progress key to friendly copy shown in the UI.
 */
export function stageInfo(key = '') {
  if (key === 'fetch:model') {
    return { label: 'Downloading AI model', detail: 'First run only — it gets cached in your browser for next time' };
  }
  if (key === 'fetch:image') {
    return { label: 'Preparing your image', detail: 'Reading and decoding pixels' };
  }
  if (key.startsWith('compute:init')) {
    return { label: 'Starting the AI engine', detail: 'Loading the neural network' };
  }
  if (key.startsWith('compute:inference')) {
    return { label: 'Removing background', detail: 'The AI is tracing your subject…' };
  }
  if (key.startsWith('compute:decode')) {
    return { label: 'Finalizing image', detail: 'Compositing the cut-out' };
  }
  if (key.startsWith('fetch')) {
    return { label: 'Downloading files', detail: 'Fetching model assets' };
  }
  return { label: 'Working magic', detail: 'Hang tight…' };
}

/**
 * Run background removal on an image File/Blob/URL.
 * Falls back from GPU to CPU automatically inside the caller if needed.
 *
 * @param {File | Blob | string} source
 * @param {(p: { key: string; current: number; total: number }) => void} onProgress
 * @param {'gpu' | 'cpu'} device
 * @returns {Promise<Blob>} A PNG blob with a transparent background.
 */
export async function removeImageBackground(source, onProgress, device = 'gpu') {
  return removeBackground(source, {
    model: MODEL,
    device,
    output: { format: 'image/png', quality: 1 },
    progress: (key, current, total) => {
      if (onProgress) onProgress({ key, current, total });
    },
  });
}

/**
 * Background fill for baking. Either a CSS color string or a linear gradient:
 * `{ type: 'linear', stops: [[offset, color], ...] }`.
 *
 * @typedef {{ type: 'linear', stops: [number, string][] }} LinearGradientBg
 * @typedef {string | LinearGradientBg} BakeBackground
 */

/**
 * Bake a background into a transparent PNG (for JPG/WebP export).
 * Canvas `fillStyle` doesn't accept CSS gradient strings, so linear gradients
 * are rasterized manually with `createLinearGradient`.
 *
 * @param {Blob} blob transparent PNG blob
 * @param {BakeBackground} bg color string or linear-gradient definition
 * @param {'image/jpeg' | 'image/webp'} format
 * @returns {Promise<Blob>}
 */
export async function bakeBackground(blob, bg, format) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');

  if (bg && bg.type === 'linear') {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bg.stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = typeof bg === 'string' ? bg : '#ffffff';
  }
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (out) => (out ? resolve(out) : reject(new Error('Could not encode the image'))),
      format,
      0.92,
    );
  });
}
