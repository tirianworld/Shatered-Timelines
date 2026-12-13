import './styles/vfxKeyframes.css';
import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initImageResilience } from './utils/imageResilience';
import { preloadJmoCfxrBundle } from './vfx/JmoCfxrWebGL2Engine';
import { lazyWithRetry } from './utils/lazyWithRetry';

// Activate global self-healing + instant zero-flash decoded bitmap engine before first render
initImageResilience();
preloadJmoCfxrBundle();

const isCfxrDemo =
  typeof window !== 'undefined' && window.location.search.includes('cfxrDemo=1');

const LazyJmoCfxrShowcase = lazyWithRetry(() =>
  import('./components/JmoCfxrShowcase').then((m) => ({ default: m.JmoCfxrShowcase }))
);

const rootEl = document.getElementById('root')!;
const w = window as unknown as { __CDD_REACT_ROOT__?: ReturnType<typeof createRoot> };
const root = w.__CDD_REACT_ROOT__ ?? (w.__CDD_REACT_ROOT__ = createRoot(rootEl));
root.render(
  isCfxrDemo ? (
    <Suspense fallback={null}>
      <LazyJmoCfxrShowcase />
    </Suspense>
  ) : (
    <App />
  )
);
