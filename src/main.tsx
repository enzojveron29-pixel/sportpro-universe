import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { runOneTimeFactoryBootReset } from './lib/factoryReset';

if (typeof window !== 'undefined') {
  runOneTimeFactoryBootReset();
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
