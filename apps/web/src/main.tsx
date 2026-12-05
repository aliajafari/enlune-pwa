import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'virtual:enlune-tokens.css';
import './styles.css';
import { App } from './App';
import { listenForInstallPrompt } from './lib/install';

listenForInstallPrompt();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
