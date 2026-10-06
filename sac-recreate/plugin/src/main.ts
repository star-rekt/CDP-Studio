import { capture, compare, fontsIn, countNodes, type NodeSpec, type Diff } from './spec';
import { rebuildFrame, type Issue } from './rebuild';
import { propose, apply, palette } from './variations';
import { measurePool } from './measure-render';
import { cells, GRID, THRESHOLD, type Sample } from './safe-space';

/** SAC Recreate -- the plugin entry point.
 *
 *  Reads a board, rebuilds it from what it read, then reads the rebuild the
 *  same way and reports every disagreement. See ../HOW-IT-WORKS.md for the
 *  shape of the whole thing; this file is the foreman.
 *
 *  Three messages from the panel: `scan` lists what is on the page, `rebuild`
 *  does the work, `focus` jumps to a node.
 *
 *  Both halves run in the board's own file, and not for convenience: an image
 *  paint references a hash that resolves only where the bitmap lives, and the
 *  SAC faces are installed locally. The one place a verbatim rebuild is
 *  possible is the file the board is already in.
 */

figma.showUI(__html__, { width: 480, height: 640, themeColors: true, title: 'SAC Recreate' });

type Found = { id: string; name: string; type: string; w: number; h: number; nodes: number };
const post = (m: unknown) => figma.ui.postMessage(m);
/** Sampling requests waiting on the UI. A reply must be routed before anything
 *  else can run, which is why it is answered at the top of the handler. */
const pending = new Map<string, (s: Sample[]) => void>();

/** Everything on the page, because "as is" means the board as it is.
 *
 *  A board is a working document -- artwork, notes, dividers, section headings,
 *  pasted brief text -- and all of it is part of the board. Filtering to
 *  "frames over 300px" was a judgement about what matters, and a judgement is
 *  the one thing a verbatim rebuild must not make. The panel lists each node
 *  with its type so anything can be deselected deliberately. */
function topLevel(page: PageNode): SceneNode[] {
  return page.children.slice();
}

type UiMsg = { type: string; ids?: string[]; id?: string; samples?: Sample[];
               variations?: boolean; nodeId?: string };
figma.ui.onmessage = async (msg: UiMsg) => {
  try {
    if (msg.type === 'scan') {
      const page = figma.currentPage;
      const found: Found[] = [];
      for (const f of topLevel(page)) {
        const spec = capture(f, null);
        found.push({ id: f.id, name: f.name.slice(0, 70), type: f.type,
          w: Math.round(f.width), h: Math.round(f.height), nodes: countNodes(spec) });
      }
      post({ type: 'scanned', page: page.name, found });
      return;
    }

    if (msg.type === 'rebuild') {
      const ids = msg.ids ?? [];
      const withVariations = msg.variations !== false;
      if (!ids.length) { post({ type: 'error', message: 'Nothing selected.' }); return; }

      // Capture everything first. A font that will not load must stop the run
      // before anything is on the canvas, not halfway through a board.
      post({ type: 'progress', message: 'Reading the originals…' });
      const specs: NodeSpec[] = [];
      for (const id of ids) {
        const n = await figma.getNodeByIdAsync(id);
        if (n && 'absoluteBoundingBox' in n) specs.push(capture(n as SceneNode, null));
      }
      const fonts = new Map<string, FontName>();
      for (const s of specs) for (const f of fontsIn(s)) fonts.set(f.family + '\u0000' + f.style, f);
      post({ type: 'progress', message: `Loading ${fonts.size} font(s)…` });
      const missing: string[] = [];
      for (const f of fonts.values()) {
        try { await figma.loadFontAsync(f); }
        catch { missing.push(`${f.family} ${f.style}`); }
      }
      if (missing.length) throw Error(
        `These faces are used by the board and did not load: ${missing.join(', ')}. `
        + 'Having a font installed is not enough — the plugin has to load it, and that is what failed. '
        + 'Nothing has been drawn.');

      const page = figma.createPage();
      page.name = 'REBUILT · ' + (specs[0]?.name ?? 'board');
      await figma.setCurrentPageAsync(page);

      // One palette for the whole selection, so a frame whose only accent is a
      // single colour can still be recoloured to one the campaign uses on a
      // sibling frame.
      const board = new Map<string, { hex: string; paints: number; area: number; onText: number }>();
      for (const s of specs) palette(s, board as never);
      const boardPalette = [...board.values()].sort((a, b) => b.area - a.area);

      const results = [];
      let y = 0;
      for (const spec of specs) {
        post({ type: 'progress', message: `Rebuilding ${spec.name}…` });
        const { node, issues } = await rebuildFrame(spec, page, { x: 0, y });

        // Variations go to the RIGHT of the reproduction, on the same row, so
        // the three are read side by side against the original. They are
        // derived from this frame's own spec, so a frame with no accent and no
        // rounded corner simply offers fewer.
        const variants: { name: string; nodeId: string; explains: string;
          changes: string[]; warnings: string[] }[] = [];
        if (withVariations) {
          let x = spec.w + 160;
          for (const v of propose(spec, boardPalette)) {
            post({ type: 'progress', message: `${spec.name} — ${v.name}…` });
            const { spec: varied, changes, warnings } = apply(spec, v);
            const built = await rebuildFrame(varied, page, { x, y });
            built.node.setSharedPluginData('sacRecreate', 'variation', JSON.stringify({
              of: spec.id, variation: v.id, changes, warnings }));
            variants.push({ name: v.name, nodeId: built.node.id, explains: v.explains, changes, warnings });
            x += spec.w + 160;
          }
        }
        y += spec.h + 160;
        // The test: capture the rebuild the same way the original was captured
        // and diff them. Reading the output rather than trusting the input is
        // the only thing that catches a property the spec never carried.
        const after = capture(node, null);
        const diffs = compare(spec, after);
        node.setSharedPluginData('sacRecreate', 'source', JSON.stringify({
          id: spec.id, name: spec.name, nodes: countNodes(spec), diffs: diffs.length }));
        results.push({
          name: spec.name, nodeId: node.id, sourceId: spec.id,
          nodes: countNodes(spec), rebuiltNodes: countNodes(after),
          issues: issues.map((i: Issue) => `${i.path}: ${i.what}`),
          diffs: diffs.slice(0, 60).map((d: Diff) => ({
            path: d.path, field: d.field,
            original: JSON.stringify(d.original ?? null).slice(0, 120),
            rebuilt: JSON.stringify(d.rebuilt ?? null).slice(0, 120) })),
          diffCount: diffs.length,
          variants,
          palette: palette(spec).slice(0, 5).map(u => u.hex),
        });
      }
      figma.viewport.scrollAndZoomIntoView(page.children);
      post({ type: 'done', pageId: page.id, results });
      return;
    }

    if (msg.type === 'measure') {
      // Where every gallery photograph can carry type, per format. The sampling
      // runs in the UI because decoding a PNG needs a canvas; this side cuts
      // the crop, exports it, asks, and draws the answer.
      const inks = ['#FFFFFF', '#101010'];
      const page = figma.createPage();
      page.name = 'IMAGE SAFE SPACE';
      await figma.setCurrentPageAsync(page);

      let ticket = 0;
      const ask = (png: Uint8Array): Promise<Sample[]> => new Promise((resolve, reject) => {
        const id = 'sample-' + (++ticket);
        pending.set(id, resolve);
        post({ type: 'sample', id, png, grid: GRID, cells: cells() });
        setTimeout(() => { if (pending.delete(id)) reject(Error('sampling timed out')); }, 15000);
      });

      const { measured, notes } = await measurePool(page, inks, ask,
        message => post({ type: 'progress', message }));
      figma.viewport.scrollAndZoomIntoView(page.children);
      post({ type: 'measured', pageId: page.id, threshold: THRESHOLD, inks,
        count: measured.length, notes,
        rows: measured.map(m => ({ image: m.image, format: m.format,
          crop: m.crop,
          clear: Object.fromEntries(inks.map(k => [k, (m.verdicts[k] ?? []).filter(v => v.verdict === 'clear').length])),
          best: Object.fromEntries(inks.map(k => [k, (m.regions[k] ?? [])[0] ?? null])) })),
        json: JSON.stringify(measured) });
      return;
    }

    if (msg.type === 'sampled') {
      const fn = msg.id ? pending.get(msg.id) : undefined;
      if (fn && msg.id) { pending.delete(msg.id); fn(msg.samples ?? []); }
      return;
    }

    if (msg.type === 'focus') {
      const n = await figma.getNodeByIdAsync(msg.nodeId ?? '');
      if (n && 'visible' in n) {
        let p: BaseNode | null = n;
        while (p && p.type !== 'PAGE') p = p.parent;
        if (p && p.type === 'PAGE' && p.id !== figma.currentPage.id) await figma.setCurrentPageAsync(p as PageNode);
        figma.currentPage.selection = [n as SceneNode];
        figma.viewport.scrollAndZoomIntoView([n as SceneNode]);
      }
      return;
    }
  } catch (e) {
    post({ type: 'error', message: e instanceof Error ? e.message : String(e) });
  }
};
