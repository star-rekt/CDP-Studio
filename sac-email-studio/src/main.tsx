import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import Shot from './Shot';
import { TEMPLATES } from './templates/registry';
import './styles.css';

// `?shot=<assetId>` is the connector's camera angle: one asset, no chrome, so
// a headless Chrome screenshot is of the deliverable and nothing else.
const q = new URLSearchParams(location.search);
const shot = q.get('shot');
if (shot) document.body.classList.add('shot');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {shot
      ? <Shot id={shot} templateId={q.get('t') || TEMPLATES[0].id} />
      : <App />}
  </StrictMode>);
