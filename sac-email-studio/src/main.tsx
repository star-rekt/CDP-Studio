import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import Shot from './Shot';
import './styles.css';

// `?shot=<assetId>&s=<sessionId>` is the connector's camera angle: one asset
// out of one campaign, no chrome, so a headless screenshot is of the
// deliverable and nothing else.
const q = new URLSearchParams(location.search);
const shot = q.get('shot'), session = q.get('s');
if (shot) document.body.classList.add('shot');

// Dev only: local copies of board fonts the Adobe kit lacks (public/local-fonts/,
// gitignored -- never shipped), so a template set in them looks right at :5178.
if (import.meta.env.DEV) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/local-fonts/fonts.css' });
  document.head.appendChild(link);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {shot && session ? <Shot id={shot} session={session} /> : <App />}
  </StrictMode>);
