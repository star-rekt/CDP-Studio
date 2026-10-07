import { capture, compare, fontsIn, countNodes, type NodeSpec, type Diff } from './spec';
import { rebuildFrame, resolveSwaps, type Issue } from './rebuild';
import { ZONE_LIST, choose } from './relocate';
import { propose, apply, palette } from './variations';
import { PURSUITS } from './relocate';
import { readBrief, matchBoard, type CampaignType, type Brief } from './brief';
import * as store from './store';
import * as iterate from './iterate';
import { rewrite } from './fill';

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
// The panel builds its pursuit list from this. It used to arrive only with a
// scan, so the brief screen -- which never scans -- offered nothing but 'Any'.
figma.ui.postMessage({ type: 'pursuits', pursuits: PURSUITS });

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

/** The one run of type that says WHEN, replaced with this send's own angle.
 *
 *  Seven emails off one component share its urgency line, so all seven read
 *  'ENDS SUNDAY' however the brief angled them. The brief angles each send by
 *  name -- Launch, Summer Apparel Spotlight, Ends Tmr, Ends Tdy -- and where
 *  the component declares an Urgency property that name goes straight in. Most
 *  do not declare one, so the run is found by what it SAYS rather than by
 *  where it sits: a countdown, a day, a last-chance line. Nothing else is
 *  touched, and a component with no such run is left alone rather than having
 *  the angle written somewhere arbitrary. */
const URGENCY = new RegExp('^[\\s\\W]*(?:' + [
  '\\d+\\s*days?\\s*only',
  'ends\\s+(?:today|tonight|tomorrow|soon|sunday|monday|tuesday|wednesday|thursday|friday|saturday)',
  'last\\s+chance', 'final\\s+(?:hours?|day)', 'ends\\s+in\\s+\\d',
  'now\\s+live', 'starts?\\s+(?:today|now)', 'this\\s+week(?:end)?\\s+only', 'hurry',
].join('|') + ')[\\s\\W]*$', 'i');

function writeAngle(inst: InstanceNode, angle: string): string[] {
  if (!angle) return [];
  for (const t of inst.findAllWithCriteria({ types: ['TEXT'] }) as TextNode[]) {
    const ref = t.componentPropertyReferences;
    if (ref && ref.characters) continue;          // the property owns this run
    const was = t.characters;
    if (!URGENCY.test(was)) continue;
    const next = was === was.toUpperCase() ? angle.toUpperCase() : angle;
    if (next === was) return [];
    try {
      t.deleteCharacters(0, was.length);
      t.insertCharacters(0, next);
      return [`urgency: "${was.slice(0, 24)}" \u2192 "${next.slice(0, 24)}"`];
    } catch (e) {
      return [`urgency unchanged \u2014 ${e instanceof Error ? e.message : String(e)}`];
    }
  }
  return [];
}

/** The brief's numbers written into every run of type the component
 *  properties do not reach.
 *
 *  A component property is the clean way to say 'this run is the offer', and 32
 *  of the 264 published components declare one. The other 232 declare nothing,
 *  and they were placed with the previous campaign's words still in them --
 *  which is the whole of 'everything is the same'. Authoring a property for
 *  every run of type on every board is a thousand of them by hand and it will
 *  not happen.
 *
 *  A text node inside an instance can be written to directly; that is an
 *  override, and it is what a designer does when they drop a board in and
 *  retype the number. So the same rewrite the slots use is applied to whatever
 *  the slots did not reach. It only ever changes what the brief actually
 *  states -- the percentage, the amounts, the code, the duration, the sale
 *  name -- and keeps the board's own wording, case and spacing around them.
 *  Nothing is reworded, nothing is moved, and a run bound to a property is
 *  left to the property. */
function rewriteInPlace(inst: InstanceNode, brief: Brief): { count: number; notes: string[] } {
  const notes: string[] = [];
  const texts = inst.findAllWithCriteria({ types: ['TEXT'] }) as TextNode[];
  const bound = new Set<string>();
  for (const t of texts) {
    const ref = t.componentPropertyReferences;
    if (ref && ref.characters) bound.add(t.id);
  }
  let count = 0; const shown: string[] = [];
  for (const t of texts) {
    if (bound.has(t.id)) continue;
    const segs = t.getStyledTextSegments(['fontName']);
    const next = segs.map(sg => rewrite(sg.characters, brief));
    if (!next.some((c, i) => c !== segs[i].characters)) continue;
    const was = t.characters;
    // Back to front, so an edit never moves the range of the next one.
    for (let i = segs.length - 1; i >= 0; i--) {
      if (next[i] === segs[i].characters) continue;
      try {
        t.deleteCharacters(segs[i].start, segs[i].end);
        t.insertCharacters(segs[i].start, next[i]);
      } catch (e) {
        notes.push(`could not rewrite "${segs[i].characters.slice(0, 20)}" \u2014 `
          + (e instanceof Error ? e.message : String(e)));
      }
    }
    count++;
    if (shown.length < 6) shown.push(`"${was.slice(0, 26)}" \u2192 "${t.characters.slice(0, 26)}"`);
  }
  if (count) notes.push(`${count} run(s) of type rewritten in place: `
    + shown.join(', ') + (count > shown.length ? ', \u2026' : ''));
  return { count, notes };
}

type UiMsg = { type: string; ids?: string[]; variations?: boolean; nodeId?: string;
               pursuit?: string; text?: string; campaign?: string;
               /** The brief as rendered text. `text` carries the markup, for
                *  the bold labels; this carries the line breaks, which the
                *  list rules are anchored to. */
               plain?: string;
               campaignType?: string; text2?: boolean };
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
      const brief = readBrief(text, (msg.campaignType ?? '') as CampaignType | '',
        (msg.plain ?? '') as string);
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
      const brief = readBrief(text, (msg.campaignType ?? '') as CampaignType | '',
        (msg.plain ?? '') as string);
      const match = matchBoard(brief);
      // Off by default. The board must look like the board before anything is
      // written into it; text is the step after that.
      const withText = msg.text2 === true;
      const withIterations = msg.variations === true;
      // The panel wins; failing that, what the brief itself asked for. Leaving
      // it on 'Any' drew from all 31 photographs, which is how a beach kept
      // arriving on a campaign about mountain trails and fall foliage.
      const pursuit = (msg.pursuit || brief.pursuit || '');

      const stored = await store.index();
      if (!stored.length && !store.LINKED.length) {
        post({ type: 'error', message: 'No reference boards are available. Either link them — '
          + 'publish each board\u2019s deliverable frames as components and record their keys in '
          + 'links.json — or open a board and use Store this board for briefs.' });
        return;
      }

      // The page is made on the first thing that actually builds.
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

      // What a slot becomes, given what the board already says in it.
      //
      //   Pushing the brief's own phrasing into a slot is wrong. SC26_0015's
      //   hero is set 'EXTRA' over '$75 OFF' with 'valid on orders $300+'
      //   beneath; writing 'SPEND $300 SAVE $75' into the offer slot gave
      //   'EXTRA / SPEND $300 SAVE $75 / orders $300+', which is not English.
      //   The board's wording is the design. The brief supplies the numbers,
      //   and they go into that wording -- the same rewriting that was built
      //   for this, now told exactly which runs to touch instead of guessing.
      const slotValue = (slot: string, current: string): string | undefined => {
        if (slot === 'SaleName') return brief.name || undefined;
        if (slot === 'Code') {
          // Emptying is right for a run that IS the code, and wrong for a
          // sentence that mentions one. SC26_0060's GT is a single run reading
          // 'Extra 20% Off Select Fall Gear Use Code CHILLY20'; blanking that
          // on a no-code brief would delete the whole banner.
          const justCode = /^[\s\W]*(code\s*:?\s*)?[A-Za-z][A-Za-z0-9]{3,}[\s\W]*$/i.test(current)
            && current.length < 24;
          if (brief.noCode && justCode) return '';
          const next = rewrite(current, brief);
          return next === current ? undefined : next;
        }
        const next = rewrite(current, brief);
        return next === current ? undefined : next;
      };

      for (const format of brief.formats) {
        // Which phases this format can be placed in. 'Hero x2: Launch, Ends
        // Today' is two heroes, and one component per format gave one.
        const phases = store.phasesFor(match.board.campaign, brief.type, format, brief.phases);
        for (const phase of (phases.length ? phases : ['Launch'])) {
        const link = store.linkFor(match.board.campaign, brief.type, format, phase);
        if (!link) {
          // Say which of the two it is: nothing in the library has this format,
          // or something does but not for this kind of campaign.
          const elsewhere = store.carriedBy(format);
          skipped.push(elsewhere.length
            ? `${format}: carried by ${elsewhere.join(', ')} — none of them a ${brief.type} board`
            : `${format}: no linked board carries it. Add it to the library to use it.`);
          continue;
        }

        // How many of this format the brief asks for. A CPLP run is one tile
        // per category link, not one tile: SC26_0065 lists nine and the brief
        // before it listed nine more. Everything else is one.
        const phaseSuffix = phases.length > 1 ? ` · ${phase}` : '';
        //
        // `seed` is what tells the copies apart. Seven emails placed from one
        // component are seven identical boards -- same photograph, same
        // headline -- which is not seven emails. Each copy carries its own
        // seed so the photograph it draws differs, and its own pursuit where
        // the brief states one: E1 says hiking imagery, E4 says fall camping.
        const copies: { suffix: string; extra: Record<string, string>;
                        seed: string; pursuit?: string }[] =
          (format === 'cplp-tile' && brief.categories.length)
          ? brief.categories.map(c => ({ suffix: ` · ${c}`, seed: c,
              extra: { Category: c } as Record<string, string> }))
          // An email run is one hero per send, each carrying its own angle.
          // A brief asking for E1 to E7 was getting a single hero.
          // Two named concepts is two sets of every ratio, with its own
          // headline on each, not one set.
          : (format.startsWith('paid-social-') && brief.concepts.length > 1)
          ? brief.concepts.map(c => ({ suffix: ` · ${c.name}`, seed: c.name,
              extra: { SaleName: c.headline.toUpperCase() } as Record<string, string> }))
          : (format.startsWith('email-') && brief.sends.length)
          ? brief.sends.map(sd => ({ suffix: ` · ${sd.id} ${sd.label}`,
              seed: sd.id, pursuit: sd.pursuit,
              extra: {
                Urgency: sd.label.toUpperCase(),
                // A send the brief dated nowhere leaves the board's own date
                // alone rather than writing 'Ends ' into it.
                ...(sd.date ? { EndDate: `Ends ${sd.date}` } : {}),
                // The teaser bar, where a component declares a slot for it.
                // There is no shape that identifies one reliably, so it is not
                // guessed at -- writing the brief's words over a headline is
                // worse than leaving the bar as published.
                ...(sd.tb ? { TB: sd.tb, TeaserBar: sd.tb } : {}),
              } as Record<string, string> }))
          : [{ suffix: '', extra: {} as Record<string, string>, seed: '' }];
        if (copies.length > 1)
          post({ type: 'progress', message: `Placing ${copies.length} ${format}s…` });

        for (const copy of copies) {
        post({ type: 'progress', message: `Placing ${format}${copy.suffix}…` });
        try {
          // The board arrives as an instance of the published component and is
          // left that way.
          //
          //   Capturing it and rebuilding it was the whole trouble: every stage
          //   -- the capture, the rewrite, the image swap, the rebuild -- is a
          //   chance to skew a photograph, flatten a lockup or paint over a
          //   logo, and all of them did. An instance is the published artwork
          //   itself. Nothing is reconstructed, so nothing can be damaged, and
          //   the board stays linked to the library.
          const notesExtra: string[] = [];
          // Try every component that could serve this format. A key that was
          // never published is a gap in the library, not a reason to drop the
          // asset.
          const candidates = store.linksFor(match.board.campaign, brief.type, format, phase);
          let comp = null, unpublished = 0;
          for (const c of candidates.length ? candidates : [link]) {
            try { comp = await figma.importComponentByKeyAsync(c.asset.key); break; }
            catch { unpublished++; }
          }
          if (!comp) throw Error(`none of the ${candidates.length || 1} component(s) for this format `
            + 'could be imported — they exist in the library but have not been published');
          if (unpublished) notesExtra.push(`${unpublished} component(s) for this format are in the `
            + 'library but not published; the next one was used');
          const inst = comp.createInstance();
          (await pageFor()).appendChild(inst);
          inst.x = x; inst.y = 0;

          const notes = [`placed from ${link.board.campaign}`
            + (link.board.campaign === match.board.campaign ? ''
               : link.sameType ? ` (the matched board publishes no ${format})`
               : ` — a ${link.board.type} board, borrowed because no ${brief.type} board `
                 + `publishes a ${format}. Colour and copy carry the campaign here, not layout.`)];
          notes.push(...notesExtra);
          if (withIterations && pursuit) notes.push(
            `photography drawn from ${pursuit}`
            + (msg.pursuit ? ' (chosen in the panel)' : ' (read from the brief)'));

          let appliedSet: Record<string, string> = {};
          const defs = inst.componentProperties;
          const slots = Object.entries(defs).filter(([, d]) => d.type === 'TEXT');

          if (withText) {
            // Every face the instance uses has to be loaded before a property
            // write, whatever is installed.
            const fonts = new Map<string, FontName>();
            for (const t of inst.findAllWithCriteria({ types: ['TEXT'] }))
              for (const sg of t.getStyledTextSegments(['fontName']))
                fonts.set(sg.fontName.family + '\u0000' + sg.fontName.style, sg.fontName as FontName);
            const unloadable: string[] = [];
            for (const f of fonts.values()) {
              try { await figma.loadFontAsync(f); } catch { unloadable.push(`${f.family} ${f.style}`); }
            }
            if (unloadable.length) {
              notes.push(`left as it is: ${unloadable.join(', ')} would not load, and Figma refuses `
                + 'a text change on a face it has not loaded');
            } else {
              const set: Record<string, string> = {};
              const changed: string[] = [];
              for (const [key, def] of slots) {
                const slot = key.replace(/#.*$/, '').replace(/ \d+$/, '');
                const current = String(def.value);
                const want = copy.extra[slot] ?? slotValue(slot, current);
                if (want === undefined) continue;
                if (want === current) continue;
                set[key] = want;
                changed.push(`${slot}: ${JSON.stringify(String(def.value).slice(0, 20))} → `
                  + `${JSON.stringify(want.slice(0, 20))}`);
              }
              appliedSet = set;
              if (Object.keys(set).length) {
                try { inst.setProperties(set); notes.push(...changed); }
                catch (e) { notes.push(`text unchanged — ${e instanceof Error ? e.message : String(e)}`); }
              } else notes.push('the brief changes nothing this board declares');
              const untouched = slots.map(([k]) => k.replace(/#.*$/, ''))
                .filter(sl => !(sl in set));
              if (untouched.length) notes.push(`left at the board's own value: ${untouched.join(', ')}`);

              // This send's angle, before the rewrite below turns the
              // board's '4 DAYS ONLY' into the campaign's date range and
              // leaves nothing shaped like an urgency line to find.
              if (copy.extra.Urgency) notes.push(...writeAngle(inst, copy.extra.Urgency));

              // Everything the slots do not reach is written directly.
              const inPlace = rewriteInPlace(inst, brief);
              notes.push(...inPlace.notes);
              if (!inPlace.count && !slots.length) notes.push('this board declares no text slots, '
                + 'and nothing in it carries a number, code or name the brief restates \u2014 so it '
                + 'is placed as it is');
            }
          }

          // Where one brief asks for the same format many times, the copies
          // have to differ or there is no point placing them.
          //
          //   Seven emails, nine CPLP tiles and two social concepts were all
          //   coming off one published component, so they arrived as seven,
          //   nine and two identical boards. The photograph is what carries
          //   most of that difference, and the brief states it per send: E1
          //   asks for hiking imagery, E4 for fall camping. Where a send says
          //   nothing -- 'same build as the launch' -- it falls back to the
          //   campaign's own pursuit and only the seed differs, so it draws a
          //   different photograph from the right cluster rather than the same
          //   one seven times.
          //
          //   A single copy is left exactly as published. One hero is the
          //   board, and swapping its photography for no reason is a change
          //   nobody asked for.
          //
          //   A CPLP tile is the exception, and it is not about variety. The
          //   tile's picture IS its category -- the Hiking Shoes tile shows
          //   hiking shoes -- so drawing a different one from the cluster
          //   makes the tile say the wrong thing. Nine tiles that look alike
          //   are nine tiles waiting for nine photographs; nine tiles showing
          //   the wrong categories are wrong. Its words change, its picture
          //   stays as published.
          if (copies.length > 1 && format !== 'cplp-tile') {
            const pool = copy.pursuit || pursuit;
            try {
              // The seed is the SAME for every copy of a format and only the
              // offset moves. Varying both re-randomised the choice and undid
              // the rotation -- seven sends over the six-photograph hike
              // cluster came out as three distinct pictures, and the
              // four-photograph camp cluster as one. Held still, copy i takes
              // element i of the cluster and they cannot collide until the run
              // is longer than the cluster.
              const pnotes = await iterate.photos(inst, pool,
                `${brief.name || brief.type}/${format}`, copies.indexOf(copy));
              notes.push(...pnotes);
              if (copy.pursuit) notes.push(`photography drawn from ${copy.pursuit}, `
                + 'which this send asks for');
            } catch (e) {
              notes.push(`photography unchanged — ${e instanceof Error ? e.message : String(e)}`);
            }
          }

          inst.name = `${brief.name || brief.type} · ${format}${phaseSuffix}${copy.suffix} · ${link.board.campaign}`;
          inst.setSharedPluginData('sacRecreate', 'fromBrief', JSON.stringify({
            board: link.board.campaign, format, phase, type: brief.type,
            offer: brief.offer, code: brief.code, textApplied: withText }));
          built.push({ name: inst.name, nodeId: inst.id, format: format + phaseSuffix, notes });

          // The iterations, beneath the board rather than beside it, so the
          // formats stay in a row. Each is an override on its own instance of
          // the same published component -- nothing is detached or rebuilt.
          // Iterations belong on the assets that carry the campaign's look.
          //
          //   Three variants of every badging mock, bar and email body is a
          //   page of 104 frames nobody reads, and a recoloured accent on a
          //   phone mock says nothing. The hero and the paid socials are what
          //   a campaign is judged on, so they are what iterates.
          //   The gate used to be 'and only one copy of it', which was aimed
          //   at the nine CPLP tiles -- but those are not a hero or a social
          //   and were never going to iterate anyway. What it actually did was
          //   switch the social iterations OFF on exactly the briefs that name
          //   two concepts, so the format a campaign is most judged on got
          //   three design directions when the brief said nothing and none
          //   when it named them.
          const iterates = /^(hero-|paid-social-)/.test(format);
          if (withIterations && iterates) {
            // One seed for the whole campaign, so iteration 1 is the SAME
            // change on every asset: the same accent, the same corner style,
            // the same pursuit. Seeding per asset gave a hero recoloured one
            // way and a square recoloured another, which is three incoherent
            // pages rather than three design directions.
            const look = brief.name || brief.type;
            // 'Photography changed' has to be a different photograph from the
            // one its own base is carrying, and from the other concept's. That
            // is only provable if they share a seed and differ by offset:
            // base i takes element i, and its variant takes element
            // i + (however many copies there are), so nothing lands twice
            // while the cluster is bigger than twice the run. A separate seed
            // per variant left it to chance.
            const at = copies.indexOf(copy);
            const shift = at + copies.length;
            const kinds: [string, (n: SceneNode) => Promise<string[]> | string[]][] = [
              ['Accent recoloured', (n) => iterate.recolour(n, look + '/1')],
              [choose(look, ['Hard-edged', 'Fully rounded']),
               (n) => iterate.corners(n, choose(look, ['sharp', 'round'] as const))],
              ['Photography changed',
               (n) => iterate.photos(n, copy.pursuit || pursuit,
                                     `${look}/${format}`, shift)],
            ];
            let vy = inst.height + 120;
            for (const [vname, run] of kinds) {
              post({ type: 'progress', message: `${format} — ${vname}…` });
              const vi = comp.createInstance();
              (await pageFor()).appendChild(vi);
              vi.x = x; vi.y = vy;
              if (withText) {
                if (Object.keys(appliedSet).length) {
                  try { vi.setProperties(appliedSet); } catch { /* reported on the base */ }
                }
                // The variant is its own instance, so the base's overrides are
                // not on it. Without this the three iterations carried the
                // previous campaign's words while the base carried the brief's.
                rewriteInPlace(vi, brief);
              }
              let vnotes: string[] = [];
              try { vnotes = await run(vi); }
              catch (e) { vnotes = [`could not apply: ${e instanceof Error ? e.message : String(e)}`]; }
              vi.name = `${inst.name} — ${vname}`;
              built.push({ name: vi.name, nodeId: vi.id, format: `${format} · ${vname}`, notes: vnotes });
              vy += inst.height + 120;
            }
          }

          x += inst.width + 120;
        } catch (e) {
          importFailures++;
          skipped.push(`${format}${copy.suffix}: ${e instanceof Error ? e.message : String(e)}`);
        }
        }
        }
      }

      if (!built.length) {
        if (page) (page as PageNode).remove();
        const allImports = importFailures > 0 && importFailures === skipped.length;
        post({ type: 'error', message: allImports
          ? `None of the ${importFailures} linked board(s) could be imported. Publish the library, `
            + 'then run this again.'
          : 'Nothing could be built: ' + (skipped.join('; ') || 'no linked board carries these formats.') });
        return;
      }
      // Reconcile what was placed against what the brief declared. The brief
      // numbers its own sends, so 'E1 to E7' is a count to check the run
      // against rather than a thing to hope for -- and an email hero that did
      // not appear is now named here instead of being noticed on the board.
      const heroes = built.filter(b => /^email-hero/.test(b.format));
      const placedIds = new Set(built.flatMap(b => {
        const hit = / \u00b7 (E\d{1,2}) /.exec(b.name); return hit ? [hit[1]] : []; }));
      const emails = {
        declared: brief.sendsDeclared, parsed: brief.sends.length, placed: heroes.length,
        missing: [...new Set([...brief.sendsMissing,
          ...brief.sends.map(sd => sd.id).filter(id => !placedIds.has(id))])]
          .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))),
      };
      post({ type: 'builtFromBrief', brief, font: 'the board\u2019s own',
             read: { type: brief.type, categories: brief.categories.length,
                     sends: brief.sends.length, concepts: brief.concepts.length,
                     phases: brief.phases, formats: brief.formats.length, emails },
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
