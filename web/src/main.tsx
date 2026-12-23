import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* PWA לא קריטי – מוכן בלי Service Worker */
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);