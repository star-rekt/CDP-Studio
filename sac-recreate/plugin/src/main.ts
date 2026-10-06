import { capture, compare, fontsIn, countNodes, type NodeSpec, type Diff } from './spec';
import { rebuildFrame, resolveSwaps, type Issue } from './rebuild';
import { ZONE_LIST } from './relocate';
import { propose, apply, palette } from './variations';
import { PURSUITS } from './relocate';
import { readBrief, matchBoard } from './brief';
import { generate } from './generate';
import { fitCopy } from './fit';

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

type UiMsg = { type: string; ids?: string[]; variations?: boolean; nodeId?: string;
               pursuit?: string; text?: string };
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
      post({ type: 'scanned', page: page.name, found, pursuits: PURSUITS });
      return;
    }

    // Read a brief and say which reference board it grounds in. This reports
    // the match; it does not draw yet. Seeing what the plugin understood, and
    // which board it chose, is the thing worth checking before anything is
    // built on top of it.
    if (msg.type === 'brief') {
      const text = (msg.text ?? '').trim();
      if (!text) { post({ type: 'error', message: 'Paste a brief first.' }); return; }
      const brief = readBrief(text);
      const match = matchBoard(brief);
      post({ type: 'briefRead', brief, match: {
        campaign: match.board.campaign, fileKey: match.board.fileKey,
        boardType: match.board.type, assets: match.board.assets.length,
        score: match.score, why: match.why, missing: match.missing,
        runnersUp: match.runnersUp,
        formats: [...new Set(match.board.assets.map(a => a.format))].sort(),
      } });
      return;
    }

    // Build artwork from the brief, on the matched board's measured geometry.
    if (msg.type === 'build') {
      const text = (msg.text ?? '').trim();
      if (!text) { post({ type: 'error', message: 'Paste a brief first.' }); return; }
      const brief = readBrief(text);
      const match = matchBoard(brief);

      // One face for everything drawn. The boards are set in Quiet Sans, which
      // is local-only; where it is not installed the run still has to produce
      // something, so it falls back and says which face it used.
      post({ type: 'progress', message: 'Finding a typeface…' });
      const have = await figma.listAvailableFontsAsync();
      const wanted = [
        { family: 'Quiet Sans', style: 'ExtraBold' }, { family: 'Quiet Sans', style: 'Extra Bold' },
        { family: 'Quiet Sans', style: 'Bold' },
        { family: 'Inter', style: 'Extra Bold' }, { family: 'Inter', style: 'Bold' },
      ];
      const font = wanted.find(w => have.some(h =>
        h.fontName.family === w.family && h.fontName.style === w.style))
        ?? have[0]?.fontName;
      if (!font) { post({ type: 'error', message: 'No fonts are available to draw with.' }); return; }
      try { await figma.loadFontAsync(font); }
      catch (e) {
        post({ type: 'error', message: `Could not load ${font.family} ${font.style}: `
          + (e instanceof Error ? e.message : String(e)) }); return;
      }

      const page = figma.createPage();
      page.name = `FROM BRIEF · ${brief.name || brief.type} · ${match.board.campaign}`;
      await figma.setCurrentPageAsync(page);

      const built: { name: string; nodeId: string; format: string; notes: string[] }[] = [];
      const skipped: string[] = [];
      let x = 0;
      for (const format of brief.formats) {
        post({ type: 'progress', message: `Building ${format}…` });
        const g = generate(brief, match.board, format, font, msg.pursuit ?? '', brief.name || brief.type);
        if (!g) { skipped.push(`${format}: ${match.board.campaign} has no asset of this format`); continue; }
        const notes = [...g.notes, ...await resolveSwaps(g.spec)];
        const { node, issues } = await rebuildFrame(g.spec, page, { x, y: 0 });
        // Type cannot be laid out until it has been measured, and it can only
        // be measured once it is drawn.
        if (g.copy && node.type === 'FRAME') notes.push(...fitCopy(node, g.copy.box, g.copy.align));
        node.setSharedPluginData('sacRecreate', 'fromBrief', JSON.stringify({
          board: match.board.campaign, fileKey: match.board.fileKey, format,
          type: brief.type, offer: brief.offer, code: brief.code }));
        built.push({ name: node.name, nodeId: node.id, format,
                     notes: [...notes, ...issues.map((i: Issue) => `${i.path}: ${i.what}`)] });
        x += g.spec.w + 120;
      }
      if (!built.length) {
        post({ type: 'error', message: 'Nothing could be built: '
          + (skipped.join('; ') || 'the matched board carries none of the formats asked for.') });
        return;
      }
      post({ type: 'builtFromBrief', brief, font: `${font.family} ${font.style}`,
             match: { campaign: match.board.campaign, why: match.why },
             built, skipped, pageId: page.id });
      return;
    }

    if (msg.type === 'rebuild') {
      const ids = msg.ids ?? [];
      const withVariations = msg.variations !== false;
      const pursuit = msg.pursuit ?? '';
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

      // Sizes for the published photographs that carry copy zones. A zone is a
      // band of the SOURCE image, so mapping it into a frame needs the image's
      // own proportions; without them the relocate variation is not offered.
      post({ type: 'progress', message: `Reading ${ZONE_LIST.length} published copy-zone images…` });
      const sizes = new Map<string, { width: number; height: number }>();
      for (const z of ZONE_LIST) {
        try {
          const comp = await figma.importComponentByKeyAsync(z.key);
          let hash: string | null = null;
          (function w(x: BaseNode) {
            if (hash) return;
            if ('fills' in x && Array.isArray((x as GeometryMixin).fills))
              for (const f of (x as GeometryMixin).fills as Paint[])
                if (f.type === 'IMAGE' && f.imageHash && f.visible !== false) { hash = f.imageHash; return; }
            if ('children' in x) (x as ChildrenMixin).children.forEach(w);
          })(comp);
          if (hash) sizes.set(z.id, await figma.getImageByHash(hash)!.getSizeAsync());
        } catch { /* throttled or unreachable; that zone is simply not offered */ }
      }
      const imageSize = (id: string) => sizes.get(id) ?? null;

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
        const notes: string[] = [];
        if (withVariations) {
          let x = spec.w + 160;
          for (const v of propose(spec, boardPalette, imageSize, pursuit, notes)) {
            post({ type: 'progress', message: `${spec.name} — ${v.name}…` });
            const { spec: varied, changes, warnings } = apply(spec, v);
            // A relocate names its photograph by component key; resolve it
            // before anything is drawn.
            for (const n of await resolveSwaps(varied)) warnings.push(n);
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
          issues: [...issues.map((i: Issue) => `${i.path}: ${i.what}`), ...notes],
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
