/** A captured Figma frame on its own page (`?model=<slug>`): what the Figma-model renderer draws,
 *  for a screenshot scored against Figma's own render (scripts/figma-model-score.mjs). */
import { useEffect, useState } from 'react';
import { FigmaModel, type Captured, type Overrides } from './FigmaModel';

const DATA = import.meta.glob<{ default: Captured }>('./data/*.json');

/** `run`: a brief assembled into it (public/figma-model/<slug>/runs/<run>.json, scripts/figma-model-brief.mts). */
export default function ModelPage({ slug, run }: { slug: string; run?: string | null }) {
  const [data, setData] = useState<Captured | null>(null), [err, setErr] = useState('');
  const [over, setOver] = useState<Overrides | null>(run ? null : {});
  useEffect(() => { if (run) void fetch(`/figma-model/${slug}/runs/${run}.json`).then(r => r.json()).then(j => setOver(j.over), () => setOver({})); }, [slug, run]);
  useEffect(() => {
    const load = DATA[`./data/${slug}.json`];
    if (!load) { setErr(`no captured frame ${slug}`); document.documentElement.dataset.shot = 'failed'; return; }
    void load().then(m => setData(m.default));
  }, [slug]);
  useEffect(() => {
    if (!data || !over) return;
    // Ready once fonts are in: the screenshotter then waits for the images (server/shot.ts).
    void document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.shot = 'ready'; }));
  }, [data, over]);
  if (err) return <pre style={{ padding: 24 }}>{err}</pre>;
  return data && over ? <FigmaModel data={data} over={over} /> : <pre style={{ padding: 24 }}>opening…</pre>;
}
