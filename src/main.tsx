import './styles/vfxKeyframes.css';
import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initImageResilience } from './utils/imageResilience';
import { preloadJmoCfxrBundle } from './vfx/JmoCfxrWebGL2Engine';

// Activate global self-healing + instant zero-flash decoded bitmap engine before first render
initImageResilience();
preloadJmoCfxrBundle();

const isCfxrDemo =
  typeof window !== 'undefined' && window.location.search.includes('cfxrDemo=1');

const LazyJmoCfxrShowcase = React.lazy(() =>
  import('./components/JmoCfxrShowcase').then((m) => ({ default: m.JmoCfxrShowcase }))
);

createRoot(document.getElementById('root')!).render(
  isCfxrDemo ? (
    <Suspense fallback={null}>
      <LazyJmoCfxrShowcase />
    </Suspense>
  ) : (
    <App />
  )
);
