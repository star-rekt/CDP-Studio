import { C, paint, frame, label } from './canvas';
import { replayOnto, onPalette } from './replay';
import { elementsFromAsset } from '../campaign/grounding';
import { offerScale } from './offer-scale';
import type { RecreateAsset, RecreateBoard } from '../campaign/recreate';
import type { AssetMatch } from '../campaign/dissection';
import { galleryHash } from '../library/gallery-source';
import { focalCrop } from '../campaign/media';
import gallery from '../config/gallery.json';

/** Rebuilds a dissected asset from its own record, and nothing else.
 *
 *  Every number here comes from the asset being rebuilt: its frame size, its
 *  ground, its elements, its copy rectangle, its cap height, its alignment, its
 *  tone. No grounding, no variation, no seeded table, no brief. If a frame comes
 *  out wrong, the fault is in the renderer or in the measurement, and the two
 *  can be told apart by opening the node the frame names.
 *
 *  Photography is the one thing that cannot be put back: a dissection records
 *  where a photograph sat and how its corners were cut, not which photograph it
 *  was. Image slots are drawn as labelled placeholders at their exact
 *  rectangles, so the composition is judged on its geometry rather than on
 *  artwork the record never held.
 */

const GAP = 120;

/** The faces canvas.ts's label() can ask for. Every one is loaded before a
 *  single text node is created.
 *
 *  Having the font installed is not enough: Figma rejects a write to a text
 *  node whose face has not been loaded in THIS plugin run. The generation path
 *  never hit this because preflight() loads them before anything is drawn
 *  (render.ts:25), and the recreation path does not run preflight -- it has no
 *  brief to check. So it loads them itself, and says which face is missing
 *  rather than failing mid-board with a Figma API message. */
export async function loadRecreateFonts(): Promise<string[]> {
  const missing: string[] = [];
  for (const style of ['Regular', 'Bold', 'ExtraBold'])
    try { await figma.loadFontAsync({ family: 'Quiet Sans', style }); }
    catch { missing.push('Quiet Sans ' + style); }
  return missing;
}

type GalleryImage = { id: string; label: string; width: number; height: number;
  focalPoint: { x: number; y: number } };
const PHOTOS = (gallery as unknown as { images: GalleryImage[] }).images;

/** Which gallery photograph stands in for an image slot.
 *
 *  The record says where a photograph sat and how its corners were cut, never
 *  which photograph it was, so every photograph here is a stand-in and the page
 *  says so. The choice is a deterministic cycle rather than a pursuit match,
 *  because a recreation has no brief to state a pursuit, and gallery.json's own
 *  selection rule is to report an empty result rather than substitute an
 *  unrelated pursuit -- so no pursuit is claimed at all.
 *
 *  Cycling by slot index keeps a four-tile collage from showing one photograph
 *  four times, and keeps the same board identical on every run. */
const photoFor = (index: number): GalleryImage => PHOTOS[index % PHOTOS.length];

/** A gallery photograph in an image slot, or a flat placeholder when the
 *  library cannot be reached. Returns a carrier: replayOnto lifts the paint off
 *  it and applies it to the element it drew. */
async function imageSlot(parent: FrameNode, box: { x: number; y: number; width: number; height: number },
                         index: number, notes: string[]): Promise<RectangleNode> {
  const r = figma.createRectangle();
  parent.appendChild(r);
  r.resize(Math.max(1, box.width), Math.max(1, box.height));
  r.x = box.x; r.y = box.y;
  const photo = photoFor(index);
  try {
    const hash = await galleryHash(photo.id);
    // FILL rather than CROP: replayOnto re-pans a CROP paint to a spread of
    // positions, which would move the window off the photograph's reviewed
    // focal point. FILL covers the element and is passed through untouched.
    r.fills = [{ type: 'IMAGE', scaleMode: 'FILL', imageHash: hash }];
    r.name = `Image slot ${index + 1} · ${photo.id} · ${Math.round(box.width)}x${Math.round(box.height)}`;
  } catch (e) {
    r.fills = [paint('#C9BBA8')];
    r.name = `Image slot ${index + 1} · NO PHOTOGRAPH · ${Math.round(box.width)}x${Math.round(box.height)}`;
    notes.push(`gallery photography unreachable (${e instanceof Error ? e.message : String(e)})`
      + ' — slots are flat placeholders. Subscribe this file to the SAC library.');
  }
  return r;
}

/** One asset, rebuilt. Returns the frame and what could not be put back. */
export async function recreateAsset(
  parent: FrameNode, board: RecreateBoard, a: RecreateAsset,
): Promise<{ node: FrameNode; notes: string[] }> {
  const [w, h] = a.size;
  const notes: string[] = [...a.missing];
  const n = frame(parent, `${a.type} · ${w}x${h} · node ${a.nodeId}`, w, h);
  n.clipsContent = true;

  // The ground first, as recorded. A photographic ground is a slot, because the
  // record says a photograph filled the frame but not which one.
  const groundRole = a.ground ? a.ground.role : 'none';
  if (groundRole === 'photo-bleed') {
    // Painted here rather than through replayOnto, so the full-frame photograph
    // keeps the focal point gallery.json records for it. A 3:2 photograph in a
    // 9:16 story crops hard, and the focal point is what keeps the subject in
    // the frame rather than centring on whatever happens to be in the middle.
    const photo = photoFor(0);
    try {
      const hash = await galleryHash(photo.id);
      n.fills = [{ type: 'IMAGE', scaleMode: 'CROP', imageHash: hash,
        imageTransform: focalCrop(photo.width, photo.height, w, h, photo.focalPoint) }];
    } catch {
      n.fills = [paint('#C9BBA8')];
    }
    notes.push(`ground is full-bleed photography; the record does not say which photograph, `
      + `so ${photo.id} stands in`);
  } else if (a.ground && a.ground.fill) {
    n.fills = [paint(onPalette(a.ground.fill) ?? a.ground.fill)];
  } else {
    n.fills = [paint(C.cream)];
  }

  // Then the elements, through the same replay the generation path uses. A
  // separate drawing routine here would be a second implementation that could
  // disagree with the one that ships.
  const match = { campaign: board.campaign, campaignType: board.campaignType,
    asset: a as unknown, direction: {}, matchedBy: 'type' } as unknown as AssetMatch;
  let drawn = 0;
  try {
    const els = elementsFromAsset(match, w, h);
    const played = await replayOnto(n, els, (box, i) => imageSlot(n, box, i, notes));
    drawn = played.drawn;
    for (const s of played.skipped) notes.push('element skipped: ' + s);
  } catch (e) {
    notes.push('replay failed: ' + (e instanceof Error ? e.message : String(e)));
  }

  // The offer, at the recorded rectangle and cap height.
  if (a.copy) {
    const [cx, cy, cw, ch] = a.copy.rect;
    const box = { x: cx * w, y: cy * h, width: Math.max(8, cw * w), height: Math.max(8, ch * h) };
    const text = a.offerText ?? 'OFFER TEXT\nNOT RECORDED';
    const tone = a.copy.tone === 'cream' ? (board.typeColour ?? C.cream) : C.ink;
    const align = a.copy.align === 'centre' ? 'CENTER' : a.copy.align === 'right' ? 'RIGHT' : 'LEFT';
    const t = label(n, 'Offer · recreated', text, box.width, 48, 'ExtraBold', tone,
      align as 'LEFT' | 'CENTER' | 'RIGHT');
    // Scale to the cap height the asset was measured at. A text node's render
    // bounds are its cap height for all-caps display type, which is what the
    // corpus measured, so the conversion is the same one the generation path
    // uses rather than a second formula.
    const ink = t.absoluteRenderBounds ? t.absoluteRenderBounds.height : t.height;
    if (ink > 0 && a.copy.capHeight > 0) {
      const s = offerScale({ capRatio: a.copy.capHeight, frameH: h, ink, fromRenderBounds: true,
        maxW: box.width, maxH: box.height, lockupW: t.width, lockupH: t.height });
      const size = typeof t.fontSize === 'number' ? t.fontSize : 48;
      if (s.applied > 0 && isFinite(s.applied)) t.fontSize = Math.max(4, size * s.applied);
      if (s.clipped) notes.push(`offer could not reach its measured cap height ${a.copy.capHeight}`
        + ' without leaving the copy block');
    }
    t.x = box.x; t.y = box.y;
    t.resize(box.width, t.height);
    if (a.copy.rotation) t.rotation = a.copy.rotation;
  }

  // The accent, where the record names one and the elements did not carry it.
  if (a.accent && a.accent.hue && !(a.accent.roles ?? []).length)
    notes.push(`accent ${a.accent.hue} is recorded with no role, so nothing carries it`);

  n.setSharedPluginData('sacCampaign', 'recreatedFrom', JSON.stringify({
    campaign: board.campaign, fileKey: board.fileKey, nodeId: a.nodeId,
    type: a.type, size: a.size, elementsDrawn: drawn, notes,
  }));
  return { node: n, notes };
}

/** One page per board, every deliverable rebuilt in a grid, with a heading that
 *  says what the page is and a per-frame note of anything that could not be
 *  put back. */
export async function recreateBoardOnPage(
  board: RecreateBoard, onProgress: (m: string) => void,
): Promise<{ pageId: string; built: number; notes: string[] }> {
  // Before the page exists, so a failure costs nothing on the canvas.
  const missing = await loadRecreateFonts();
  if (missing.length)
    throw Error(`Cannot set type: ${missing.join(', ')} did not load. `
      + 'Install or enable the face in Figma, then run this again. '
      + '(Having it installed is not enough on its own — the plugin must load it, '
      + 'and that is what failed here.)');
  const page = figma.createPage();
  page.name = `RECREATED · ${board.campaign}`;
  await figma.setCurrentPageAsync(page);

  const head = frame(page, 'What this page is', 1600, 1, true);
  head.x = 0; head.y = 0; head.fills = [paint(C.white)];
  head.paddingLeft = head.paddingRight = head.paddingTop = head.paddingBottom = 32;
  head.itemSpacing = 12;
  label(head, 'Title', `${board.campaign} — rebuilt by the plugin from its own dissection`, 1536, 34, 'ExtraBold');
  label(head, 'What', `Every frame below is built from the record of one asset on that board: its frame size, `
    + `its ground, its elements, its copy rectangle, its cap height, its alignment and its tone. `
    + `No brief, no grounding, no variation. ${board.assets.length} of ${board.totalAssets} assets are `
    + `requested deliverables and are rebuilt here.`, 1536, 18);
  label(head, 'Photography', 'A dissection records where a photograph sat and how its corners were cut, '
    + 'not which photograph it was, so every photograph below is a STAND-IN from the published SAC image '
    + 'library, cycled by slot so a collage does not repeat one picture. No pursuit is claimed: a '
    + 'recreation has no brief to state one, and the gallery\u2019s own rule is to report an empty result '
    + 'rather than substitute an unrelated pursuit. Judge the geometry and the type, not the subject.', 1536, 18);
  if (board.skipped.length)
    label(head, 'Not rebuilt', 'Not rebuilt: '
      + board.skipped.map(s => `${s.count} ${s.type} (${s.why})`).join('; '), 1536, 16, 'Regular', '#6B6256');

  let x = 0, y = head.height + GAP, rowH = 0;
  const all: string[] = [];
  let built = 0;
  for (const a of board.assets) {
    onProgress(`${board.campaign} · ${a.type} ${a.size[0]}x${a.size[1]}`);
    const { node, notes } = await recreateAsset(page as unknown as FrameNode, board, a);
    // Lay out left to right, wrapping at a fixed canvas width.
    if (x > 0 && x + node.width > 6000) { x = 0; y += rowH + GAP; rowH = 0; }
    node.x = x; node.y = y;
    x += node.width + GAP;
    rowH = Math.max(rowH, node.height);
    built++;
    if (notes.length) {
      const strip = label(page as unknown as FrameNode, 'Notes', notes.join(' · '),
        Math.min(node.width, 900), 14, 'Regular', '#8A3B2A');
      strip.x = node.x; strip.y = node.y + node.height + 10;
      rowH = Math.max(rowH, node.height + strip.height + 10);
      all.push(`${a.type} ${a.size.join('x')}: ${notes.join(' · ')}`);
    }
  }
  return { pageId: page.id, built, notes: all };
}
