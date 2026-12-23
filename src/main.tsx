import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    fetch('/sw.js', { method: 'HEAD' })
      .then(res => {
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('javascript')) {
          return navigator.serviceWorker.register('/sw.js');
        }
        return null;
      })
      .catch(() => {
        // Skip registration when optional service worker script is absent
      });
  });
}
