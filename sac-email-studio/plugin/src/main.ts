/** SAC Email Studio, as a Figma plugin.
 *
 *  The studio renders a campaign in a browser, measures what it drew and
 *  publishes it as a manifest. This builds that manifest into native frames.
 *
 *  It exists because the two routes before it each lost something that
 *  mattered. An SVG drag imports an approximation: masks flatten and the type
 *  is squeezed to fit whatever face Figma substitutes. Driving the Figma MCP
 *  builds properly but runs server-side, so a font installed on the
 *  designer's machine -- Quiet Sans, which every display line in this brand
 *  uses -- is invisible to it.
 *
 *  A plugin runs inside the app. It has the app's font list, so the brand's
 *  own faces are simply there, and it reads the manifest and the images
 *  straight off the studio on localhost, so nothing is uploaded anywhere and
 *  nothing depends on a connector staying up.
 */
import type { Brief, Card } from './brief';
import { buildFrame, loadFaces, loadFontIndex, type Swap } from './build';

const ORIGIN = 'http://localhost:5179';

figma.showUI(__html__, { width: 380, height: 560, themeColors: true });

type Msg =
  | { kind: 'sessions' }
  | { kind: 'build'; session: string; only?: string[] };

figma.ui.onmessage = async (msg: Msg) => {
  try {
    if (msg.kind === 'sessions') {
      const r = await fetch(`${ORIGIN}/api/sessions`);
      const j = await r.json() as { sessions: Card[] };
      figma.ui.postMessage({ kind: 'sessions', sessions: j.sessions });
      return;
    }

    if (msg.kind === 'build') {
      figma.ui.postMessage({ kind: 'status', text: 'Reading the campaign…' });
      const r = await fetch(`${ORIGIN}/api/brief/${encodeURIComponent(msg.session)}`);
      if (!r.ok) throw new Error(`the studio answered ${r.status}`);
      const brief = await r.json() as Brief;

      const wanted = msg.only?.length
        ? brief.build.filter(f => msg.only!.indexOf(f.assetId) >= 0)
        : brief.build;
      if (!wanted.length) throw new Error('nothing selected to build');

      await loadFontIndex();
      const swaps: Swap[] = [];
      figma.ui.postMessage({ kind: 'status', text: `Loading ${brief.fontsNeeded.length} faces…` });
      await loadFaces(wanted, swaps);

      // Its own page, named for the campaign, so a rebuild never lands on top
      // of the last one and a board can hold several runs side by side.
      const page = figma.createPage();
      page.name = `${brief.campaign} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
      await figma.setCurrentPageAsync(page);

      let x = 0;
      const made: string[] = [];
      for (let i = 0; i < wanted.length; i++) {
        const spec = wanted[i];
        figma.ui.postMessage({ kind: 'status', text: `${i + 1} of ${wanted.length} — ${spec.frame}` });
        const frame = await buildFrame(spec, ORIGIN, swaps);
        frame.x = x; frame.y = 0;
        page.appendChild(frame);
        made.push(frame.id);
        x += spec.width + 160;
      }

      figma.currentPage.selection = [];
      figma.viewport.scrollAndZoomIntoView(page.children);
      // Each distinct substitution once, not once per layer that hit it.
      const seen: string[] = [];
      for (const s of swaps) {
        const line = `${s.wanted} → ${s.used}`;
        if (seen.indexOf(line) < 0) seen.push(line);
      }
      figma.ui.postMessage({ kind: 'done', frames: made.length, page: page.name, swaps: seen });
    }
  } catch (e) {
    figma.ui.postMessage({ kind: 'failed', why: e instanceof Error ? e.message : String(e) });
  }
};
