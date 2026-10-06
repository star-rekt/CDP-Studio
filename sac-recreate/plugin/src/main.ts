import { capture, compare, fontsIn, countNodes, type NodeSpec, type Diff } from './spec';
import { rebuildFrame, resolveSwaps, type Issue } from './rebuild';
import { ZONE_LIST } from './relocate';
import { propose, apply, palette } from './variations';
import { PURSUITS } from './relocate';
import { readBrief, matchBoard, type CampaignType } from './brief';
import { refill } from './fill';
import * as store from './store';
import { prepareFonts } from './fonts';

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

/** Proportions of the published photographs that carry copy zones.
 *
 *  A zone is a band of the SOURCE image, so mapping it into a frame needs that
 *  image's own proportions. Read once and cached, because it costs an import
 *  per photograph and both the rebuild path and the brief path want it. */
let zoneSizes: Map<string, { width: number; height: number }> | null = null;
async function copyZoneSizes(say: (m: string) => void) {
  if (zoneSizes) return zoneSizes;
  const sizes = new Map<string, { width: number; height: number }>();
  say(`Reading ${ZONE_LIST.length} published copy-zone images…`);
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
  zoneSizes = sizes;
  return sizes;
}

type UiMsg = { type: string; ids?: string[]; variations?: boolean; nodeId?: string;
               pursuit?: string; text?: string; campaign?: string;
               campaignType?: string };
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
    // Keep this board, so a brief can reproduce it from any file later.
    if (msg.type === 'store') {
      const page = figma.currentPage;
      const campaign = (msg.campaign ?? '').trim() || page.name;
      const kept: { format: string; nodes: number; bytes: number }[] = [];
      const skipped: string[] = [];
      for (const f of topLevel(page)) {
        if (!store.isDeliverable(f)) {
          skipped.push(`${f.name.slice(0, 40)} — ${f.type.toLowerCase()} ${Math.round(f.width)}x${Math.round(f.height)}`);
          continue;
        }
        const format = store.labelFor(f.width, f.height);
        post({ type: 'progress', message: `Capturing ${format}…` });
        const spec = capture(f, null);
        const nodes = countNodes(spec);
        try {
          const bytes = await store.put(campaign, format, spec, nodes);
          kept.push({ format, nodes, bytes });
        } catch (e) {
          // Running out of room is the one failure worth stopping for: every
          // later frame would fail the same way and the report would be a wall
          // of the same message.
          const why = e instanceof Error ? e.message : String(e);
          skipped.push(`${format}: ${why}`);
          if (/quota|storage|exceed/i.test(why)) {
            post({ type: 'stored', campaign, kept, skipped: skipped.slice(0, 12),
                   skippedTotal: skipped.length, index: await store.index(),
                   full: `Storage filled up after ${kept.length} frame(s). `
                     + 'Forget the boards you do not need, or store fewer formats per board.' });
            return;
          }
        }
      }
      post({ type: 'stored', campaign, kept,
             skipped: skipped.slice(0, 12), skippedTotal: skipped.length,
             index: await store.index() });
      return;
    }

    if (msg.type === 'stored?') {
      post({ type: 'stored', campaign: '', kept: [], skipped: [], skippedTotal: 0,
             index: await store.index() });
      return;
    }

    if (msg.type === 'forget') { await store.clear(); post({ type: 'stored', campaign: '',
      kept: [], skipped: [], skippedTotal: 0, index: [] }); return; }

    if (msg.type === 'brief') {
      const text = (msg.text ?? '').trim();
      if (!text) { post({ type: 'error', message: 'Paste a brief first.' }); return; }
      const brief = readBrief(text, (msg.campaignType ?? '') as CampaignType | '');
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
      const brief = readBrief(text, (msg.campaignType ?? '') as CampaignType | '');
      const match = matchBoard(brief);
      const withVariations = msg.variations !== false;

      const stored = await store.index();
      if (!stored.length && !store.LINKED.length) {
        post({ type: 'error', message: 'No reference boards are available. Either link them — '
          + 'publish each board\u2019s deliverable frames as components and record their keys in '
          + 'links.json — or open a board and use Store this board for briefs.' });
        return;
      }

      // The page is made on the first thing that actually builds. Creating it
      // up front left an empty FROM BRIEF page behind on every failed run.
      let page: PageNode | null = null;
      const pageFor = async () => {
        if (!page) {
          page = figma.createPage();
          page.name = `FROM BRIEF · ${brief.name || brief.type} · ${match.board.campaign}`;
          await figma.setCurrentPageAsync(page);
        }
        return page;
      };

      const built: { name: string; nodeId: string; format: string; notes: string[] }[] = [];
      const skipped: string[] = [];
      let importFailures = 0;
      let x = 0;
      for (const format of brief.formats) {
        // A linked board, taken from the design-system library and reproduced
        // the way a scan is reproduced.
        //
        //   The import arrives as the published frame. It is then captured and
        //   rebuilt -- the same capture() and rebuildFrame() that the Scan this
        //   page path uses, measured at 1,062 nodes with 31 of 43 frames exact.
        //   Editing the imported instance in place was a third way of drawing
        //   things, and the one thing this plugin has that demonstrably works
        //   is scan and rebuild. So a brief is now exactly that, with the words
        //   and the photographs changed between the two halves.
        const link = store.linkFor(match.board.campaign, brief.type, format);
        if (link) {
          post({ type: 'progress', message: `Importing ${format}…` });
          let source: SceneNode | null = null;
          try {
            const comp = await figma.importComponentByKeyAsync(link.asset.key);
            const inst = comp.createInstance();
            (await pageFor()).appendChild(inst);
            source = inst.detachInstance();
          } catch (e) {
            importFailures++;
            skipped.push(`${format}: the linked component could not be imported — `
              + (e instanceof Error ? e.message : String(e)));
            continue;
          }

          try {
            // Fonts first, on the live import: a face that will not load is
            // substituted here, so the capture carries one that can be written.
            const fp = await prepareFonts(source);
            if (fp.failed.length) {
              source.remove();
              skipped.push(`${format}: no substitute could be found for ${fp.failed.join(', ')}`);
              continue;
            }

            const spec = capture(source, null);
            const r = refill(spec, brief, msg.pursuit ?? '', brief.name || brief.type);
            spec.name = `${brief.name || brief.type} · ${format} · ${link.board.campaign}`;

            const notes = [...r.changes, ...await resolveSwaps(spec)];
            const { node, issues } = await rebuildFrame(spec, page!, { x, y: 0 });
            source.remove();

            // The rebuild is read back and diffed against what was captured,
            // exactly as a scan is, so a frame that did not reproduce says so.
            const after = capture(node, null);
            const diffs = compare(spec, after);

            node.setSharedPluginData('sacRecreate', 'fromBrief', JSON.stringify({
              board: link.board.campaign, format, linked: true, type: brief.type,
              offer: brief.offer, code: brief.code, diffs: diffs.length }));
            built.push({ name: node.name, nodeId: node.id, format, notes: [
              `reproduced from ${link.board.campaign}`
                + (link.board.campaign === match.board.campaign ? ''
                   : ` (the matched board publishes no ${format})`),
              `${countNodes(spec)} nodes, ${diffs.length} difference(s) against the capture`,
              `${r.texts} text run(s) rewritten, ${r.photos} photograph(s) replaced`,
              ...fp.substituted, ...notes,
              ...issues.map((i: Issue) => `${i.path}: ${i.what}`)] });
            // The same two or three variations the rebuild path offers, under
            // each format rather than beside it, so the formats stay in a row.
            if (withVariations) {
              const sizes = await copyZoneSizes(m => post({ type: 'progress', message: m }));
              const pal = palette(spec);
              let vy = spec.h + 120;
              for (const v of propose(spec, pal, (id: string) => sizes.get(id) ?? null,
                                      msg.pursuit ?? '')) {
                post({ type: 'progress', message: `${format} — ${v.name}…` });
                const { spec: varied, changes, warnings } = apply(spec, v);
                for (const n of await resolveSwaps(varied)) warnings.push(n);
                const vb = await rebuildFrame(varied, page!, { x, y: vy });
                vb.node.setSharedPluginData('sacRecreate', 'variation', JSON.stringify({
                  of: format, variation: v.id, changes, warnings }));
                built.push({ name: vb.node.name, nodeId: vb.node.id, format: `${format} · ${v.name}`,
                             notes: [v.explains, ...changes, ...warnings] });
                vy += spec.h + 120;
              }
            }

            x += spec.w + 120;
            continue;
          } catch (e) {
            if (source) source.remove();
            skipped.push(`${format}: ${e instanceof Error ? e.message : String(e)}`);
            continue;
          }
        }

        const own = stored.find(r => r.campaign === match.board.campaign && r.format === format);
        const any = own ?? stored.find(r => r.format === format);
        if (!any) { skipped.push(`${format}: no linked or stored board has this format`); continue; }

        post({ type: 'progress', message: `Reproducing ${format}…` });
        const spec = await store.get(any.campaign, any.format);
        await pageFor();
        if (!spec) { skipped.push(`${format}: stored entry could not be read back`); continue; }

        const fonts = new Map<string, FontName>();
        for (const f of fontsIn(spec)) fonts.set(f.family + '\u0000' + f.style, f);
        const missing: string[] = [];
        for (const f of fonts.values()) {
          try { await figma.loadFontAsync(f); } catch { missing.push(`${f.family} ${f.style}`); }
        }
        if (missing.length) {
          skipped.push(`${format}: these faces would not load — ${missing.join(', ')}`);
          continue;
        }

        const r = refill(spec, brief, msg.pursuit ?? '', brief.name || brief.type);
        const notes = [
          `reproduced from ${any.campaign}${own ? '' : ' (the matched board has no ' + format + ')'}`,
          `${r.texts} text run(s) rewritten, ${r.photos} photograph(s) replaced`,
          ...r.changes, ...await resolveSwaps(spec),
        ];
        const { node, issues } = await rebuildFrame(spec, page!, { x, y: 0 });
        node.setSharedPluginData('sacRecreate', 'fromBrief', JSON.stringify({
          board: any.campaign, format, type: brief.type, offer: brief.offer, code: brief.code }));
        built.push({ name: node.name, nodeId: node.id, format,
                     notes: [...notes, ...issues.map((i: Issue) => `${i.path}: ${i.what}`)] });
        x += spec.w + 120;
      }
      if (!built.length) {
        if (page) (page as PageNode).remove();
        const allImports = importFailures > 0 && importFailures === skipped.length;
        post({ type: 'error', message: allImports
          ? `None of the ${importFailures} linked board(s) could be imported. The components exist `
            + 'in the design-system file but the library has not been published since they were '
            + 'made, and a component can only be imported by key once it is published. Publish the '
            + 'library, then run this again.'
          : 'Nothing could be built: ' + (skipped.join('; ')
            || 'no linked or stored board carries the formats asked for.') });
        return;
      }
      post({ type: 'builtFromBrief', brief, font: 'the board\u2019s own',
             match: { campaign: match.board.campaign, why: match.why },
             built, skipped, pageId: (page as PageNode | null)?.id ?? null });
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

      const sizes = await copyZoneSizes(m => post({ type: 'progress', message: m }));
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
