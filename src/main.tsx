import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/inter';
import './styles/app.css';

// Al imprimir, las secciones expandibles (p. ej. el detalle de la concordancia) se imprimen abiertas.
window.addEventListener('beforeprint', () => document.querySelectorAll('details').forEach((d) => (d.open = true)));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
