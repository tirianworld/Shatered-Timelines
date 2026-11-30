import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initImageResilience} from './utils/imageResilience';

// Activate global self-healing + instant zero-flash decoded bitmap engine before first render
initImageResilience();

createRoot(document.getElementById('root')!).render(<App />);
