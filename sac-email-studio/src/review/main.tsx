/** The review flow (review.html): plan, then each asset confirmed, then the
 *  full editor. A wireframe beside the studio, on the same sessions. */
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Review } from './Review';
import { FigmaTokenDialog } from '../session/Dialogs';
import '../styles.css';
import './review.css';

document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/fonts/fonts.css' }));
// A gallery's "Add Figma token" asks for the token here, as it does in the studio.
function TokenPrompt() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ask = () => setOpen(true);
    window.addEventListener('sac:figma-token', ask);
    return () => window.removeEventListener('sac:figma-token', ask);
  }, []);
  return open ? <FigmaTokenDialog onClose={() => setOpen(false)} /> : null;
}

createRoot(document.getElementById('root')!).render(<><Review /><TokenPrompt /></>);
