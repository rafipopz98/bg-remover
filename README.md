# BlurMe — Free Background Remover

Remove image backgrounds right in the browser. 100% free, private, and no sign-up required.

## ✨ Features

- **Drag & drop, click, or paste** an image to upload (PNG, JPG, WebP, up to 20 MB)
- **On-device AI** removes the background — images never leave the user's device
- **Before/after comparison slider** to inspect the cut-out
- **Background previews**: transparent checkerboard, white, black, gradient, or any custom color
- **Downloads**: transparent PNG, or JPG/WebP with a background baked in
- Smooth progress feedback including the one-time AI model download

## 🚀 Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build (outputs to dist/)
npm run preview  # preview the production build
```

## 🧠 How it works

Background removal runs entirely client-side using the open-source
[`@imgly/background-removal`](https://www.npmjs.com/package/@imgly/background-removal)
library. The `isnet_quint8` ONNX model (~44 MB) is fetched once from the public
IMG.LY CDN on first use and then cached by the browser. No API keys, no servers,
no uploads.

## 🛠 Tech stack

- React 19 + Vite 8
- @imgly/background-removal (ONNX Runtime Web, WASM)
- Vanilla CSS with design tokens (no UI framework)
