/** A captured Figma frame on its own page (`?model=<slug>`): what the Figma-model renderer draws,
 *  for a screenshot scored against Figma's own render (scripts/figma-model-score.mjs). */
import { useEffect, useState } from 'react';
import { FigmaModel, type Captured } from './FigmaModel';

const DATA = import.meta.glob<{ default: Captured }>('./data/*.json');

export default function ModelPage({ slug }: { slug: string }) {
  const [data, setData] = useState<Captured | null>(null), [err, setErr] = useState('');
  useEffect(() => {
    const load = DATA[`./data/${slug}.json`];
    if (!load) { setErr(`no captured frame ${slug}`); document.documentElement.dataset.shot = 'failed'; return; }
    void load().then(m => setData(m.default));
  }, [slug]);
  useEffect(() => {
    if (!data) return;
    // Ready once fonts are in: the screenshotter then waits for the images (server/shot.ts).
    void document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.shot = 'ready'; }));
  }, [data]);
  if (err) return <pre style={{ padding: 24 }}>{err}</pre>;
  return data ? <FigmaModel data={data} /> : <pre style={{ padding: 24 }}>opening…</pre>;
}
