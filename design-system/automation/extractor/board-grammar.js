// Measures published boards and folds them into a derived grammar envelope.
// Pure against the Figma node API, so it runs unchanged in the plugin and in
// use_figma. Nothing here writes; nothing here decides.

const ink = n => n.absoluteRenderBounds || n.absoluteBoundingBox;
const r3 = v => Math.round(v * 1000) / 1000;
const hex = c => '#' + [c.r, c.g, c.b].map(v =>
  Math.round(v * 255).toString(16).padStart(2, '0')).join('');

function walk(node, out) {
  out = out || [];
  out.push(node);
  if (node.children) for (const c of node.children) walk(c, out);
  return out;
}

const fillsOf = n => (Array.isArray(n.fills) ? n.fills : []).filter(f => f.visible !== false);
const imageFill = n => fillsOf(n).find(f => f.type === 'IMAGE');
const solidFill = n => fillsOf(n).find(f => f.type === 'SOLID');

// Union area on a coarse grid. Summing rectangles double-counts overlaps, which
// is exactly the case in a collage, so the naive sum would misclassify.
function unionFraction(boxes, frame, grid) {
  grid = grid || 48;
  if (!boxes.length) return 0;
  const cw = frame.width / grid, ch = frame.height / grid;
  let hit = 0;
  for (let gy = 0; gy < grid; gy++) {
    const cy = frame.y + (gy + 0.5) * ch;
    for (let gx = 0; gx < grid; gx++) {
      const cx = frame.x + (gx + 0.5) * cw;
      if (boxes.some(b => cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height)) hit++;
    }
  }
  return hit / (grid * grid);
}

function unionBox(boxes) {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  const r = Math.max(...boxes.map(b => b.x + b.width)), bt = Math.max(...boxes.map(b => b.y + b.height));
  return { x, y, width: r - x, height: bt - y };
}

const rel = (b, f) => ({
  x: r3((b.x - f.x) / f.width), y: r3((b.y - f.y) / f.height),
  w: r3(b.width / f.width), h: r3(b.height / f.height),
});

// --- crop -------------------------------------------------------------------
// imageTransform is [[sw,0,tx],[0,sh,ty]]. The window is sw x sh of the source;
// tx,ty are its top-left. Identity (1,1,0,0) on a CROP fill means the fill was
// never computed and the image is skewed to the frame.
function cropOf(fill) {
  if (fill.scaleMode !== 'CROP' || !fill.imageTransform) return null;
  const m = fill.imageTransform;
  const sw = m[0][0], sh = m[1][1], tx = m[0][2], ty = m[1][2];
  return {
    windowW: r3(sw), windowH: r3(sh),
    focusX: r3(tx + sw / 2), focusY: r3(ty + sh / 2),
    identity: sw === 1 && sh === 1 && tx === 0 && ty === 0,
  };
}

// --- per-board measurement --------------------------------------------------
const KNOWN_FORMATS = [[1440,920],[375,680],[1080,1080],[1080,1350],[1080,1920],[1200,826],
  [1414,239],[1414,164],[1440,480],[364,100],[632,108],[375,96],[1516,172]];
const isKnownFormat = (w, h) => KNOWN_FORMATS.some(f => Math.abs(w - f[0]) <= 4 && Math.abs(h - f[1]) <= 4);

function measureBoard(frame, opts) {
  opts = opts || {};
  const accents = opts.accents || { orange: '#f14222', green: '#79ac41', gold: '#d79503' };
  const accentHexes = Object.values(accents).map(h => h.toLowerCase());
  const f = frame.absoluteBoundingBox;
  const nodes = walk(frame).slice(1);

  const texts = nodes.filter(n => n.type === 'TEXT' && ink(n) && ink(n).height > 1);
  const imageNodes = nodes.filter(n => imageFill(n) && n.type !== 'TEXT' && ink(n));
  const grainTexts = texts.filter(n => imageFill(n));

  // Type block: the union of all text ink. This is the mass the layout balances.
  const typeBoxes = texts.map(ink);
  const block = unionBox(typeBoxes);

  // Lockup: display type only, ranked by font size. Ranking by ink height put a
  // wrapped paragraph above the numeral, because many short lines stack taller
  // than one big one.
  const size = n => (typeof n.fontSize === 'number' ? n.fontSize : ink(n).height);
  const singleLine = n => ink(n).height <= size(n) * 1.6;
  const display = texts.filter(n => singleLine(n) && (n.characters || '').length <= 24);
  const byH = display.slice().sort((a, b) => size(b) - size(a));
  const numeral = byH[0] ? ink(byH[0]) : null;
  const lockup = numeral ? byH.slice(0, 6).map(n => ({
    name: n.name,
    ratio: r3(size(n) / size(byH[0])),
    capRatio: r3(ink(n).height / numeral.height),
    rotation: Math.round(n.rotation || 0),
    grain: !!imageFill(n),
  })) : [];
  const rotatedPrefix = lockup.some(l => Math.abs(l.rotation) >= 80 && Math.abs(l.rotation) <= 100 && l.ratio > 0.4);

  // Margins actually used, as a fraction of frame width -- not the authored value.
  let margin = null, overflow = false;
  if (block) margin = r3(Math.min(
    block.x - f.x, block.y - f.y,
    (f.x + f.width) - (block.x + block.width),
    (f.y + f.height) - (block.y + block.height),
  ) / f.width);
  if (margin !== null && margin < 0) { overflow = true; margin = null; }

  const photoCoverage = r3(unionFraction(imageNodes.map(ink), f));
  const largestImage = imageNodes.length
    ? imageNodes.slice().sort((a, b) => (ink(b).width * ink(b).height) - (ink(a).width * ink(a).height))[0] : null;

  // Accent budget: which nodes hold an accent colour, and how much area.
  const accentNodes = nodes.filter(n => {
    const s = solidFill(n);
    return s && accentHexes.indexOf(hex(s.color).toLowerCase()) >= 0;
  });
  const accentArea = r3(unionFraction(accentNodes.filter(n => ink(n)).map(ink), f));
  const accentColour = accentNodes.length ? hex(solidFill(accentNodes[0]).color) : null;

  const copyCentreX = block ? (block.x + block.width / 2 - f.x) / f.width : null;

  const crops = imageNodes.map(n => {
    const c = cropOf(imageFill(n));
    return c ? Object.assign({ node: n.name, box: rel(ink(n), f) }, c) : null;
  }).filter(Boolean);

  // Code plate: a small image-filled rect sitting behind a short text line.
  const plates = [];
  for (const t of byH.slice(1)) {
    const ti = ink(t);
    const p = imageNodes.find(n => {
      const b = ink(n);
      return b.width < f.width * 0.6 && b.height < f.height * 0.25
        && b.x <= ti.x && b.y <= ti.y
        && b.x + b.width >= ti.x + ti.width && b.y + b.height >= ti.y + ti.height;
    });
    const pb = p ? ink(p) : null;
    const plausible = pb && pb.width / ti.width <= 3.5 && pb.height / ti.height <= 5
      && (pb.width * pb.height) / (f.width * f.height) < 0.4;
    if (plausible) plates.push({
      text: t.name,
      widthRatio: r3(ink(p).width / ti.width),
      heightRatio: r3(ink(p).height / ti.height),
      radius: typeof p.cornerRadius === 'number' ? p.cornerRadius : null,
    });
  }

  const knownFormat = isKnownFormat(Math.round(f.width), Math.round(f.height));
  const hasDisplayType = numeral && numeral.height / f.height >= 0.06;

  return {
    name: frame.name,
    id: frame.id,
    isCampaignBoard: knownFormat && hasDisplayType,
    knownFormat,
    overflow,
    size: [Math.round(f.width), Math.round(f.height)],
    aspect: r3(f.width / f.height),
    archetype: classify({ photoCoverage, imageCount: imageNodes.length, accentArea, largestImage, f }),
    typeBlock: block ? rel(block, f) : null,
    copySide: copyCentreX === null ? null : copyCentreX < 0.45 ? 'left' : copyCentreX > 0.55 ? 'right' : 'centre',
    numeralCapOverFrameHeight: numeral ? r3(numeral.height / f.height) : null,
    offerBlockWidthFraction: block ? r3(block.width / f.width) : null,
    marginOverFrameWidth: margin,
    lockup,
    lockupVariant: lockup.length ? (rotatedPrefix ? 'A-rotated-prefix' : 'B-stacked-prefix') : null,
    grainOnOffer: grainTexts.length > 0,
    photoCoverage,
    imageCount: imageNodes.length,
    imageRadius: largestImage && typeof largestImage.cornerRadius === 'number' ? largestImage.cornerRadius : null,
    crops,
    skewedCrops: crops.filter(c => c.identity).map(c => c.node),
    accent: { colour: accentColour, areaFraction: accentArea, holders: accentNodes.map(n => n.name).slice(0, 6) },
    plates,
    textCount: texts.length,
  };
}

function classify(m) {
  if (m.accentArea > 0.5) return 'saturated-field';
  if (m.imageCount >= 4) return 'collage';
  if (m.photoCoverage < 0.08) return 'flat-field-grain-type';
  if (m.photoCoverage > 0.85 && m.imageCount <= 2) return 'full-bleed-subject-opposite';
  return 'band';
}

// --- folding ----------------------------------------------------------------
// Four boards give an envelope, not a distribution. Report min/max/median and
// let the sampler explore inside it.
function envelope(values) {
  const v = values.filter(x => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  return { min: r3(v[0]), max: r3(v[v.length - 1]), median: r3(v[(v.length - 1) >> 1]), n: v.length };
}

function tally(values) {
  const t = {};
  for (const v of values) if (v !== null && v !== undefined) t[v] = (t[v] || 0) + 1;
  return t;
}

function deriveGrammar(allBoards) {
  // Only campaign boards shape the envelope. Design-system parts, shells and
  // stray frames measure fine but describe nothing about composition.
  const boards = allBoards.filter(b => b.isCampaignBoard !== false);
  const skipped = allBoards.length - boards.length;
  const byFormat = {};
  for (const b of boards) {
    const k = b.size.join('x');
    (byFormat[k] = byFormat[k] || []).push(b);
  }
  const perFormat = {};
  for (const k of Object.keys(byFormat)) {
    const g = byFormat[k];
    perFormat[k] = {
      boards: g.length,
      numeralCapOverFrameHeight: envelope(g.map(x => x.numeralCapOverFrameHeight)),
      offerBlockWidthFraction: envelope(g.map(x => x.offerBlockWidthFraction)),
      marginOverFrameWidth: envelope(g.map(x => x.marginOverFrameWidth)),
      archetypes: tally(g.map(x => x.archetype)),
      copySide: tally(g.map(x => x.copySide)),
    };
  }

  // Lockup ratios keyed by variant, matched on position in the size-ordered
  // stack rather than on node name -- names are not stable across boards.
  const lockupByVariant = {};
  for (const b of boards) {
    if (!b.lockupVariant) continue;
    const slot = (lockupByVariant[b.lockupVariant] = lockupByVariant[b.lockupVariant] || {});
    b.lockup.forEach((l, i) => { (slot[i] = slot[i] || []).push(l.ratio); });
  }
  const lockup = {};
  for (const v of Object.keys(lockupByVariant)) {
    lockup[v] = Object.keys(lockupByVariant[v]).map(i => envelope(lockupByVariant[v][i]));
  }

  const withCrops = boards.filter(b => b.crops.length);
  return {
    derivedFrom: boards.length,
    skippedNotCampaignBoards: skipped,
    boards: boards.map(b => ({ id: b.id, name: b.name, size: b.size, archetype: b.archetype })),
    perFormat,
    archetypes: tally(boards.map(b => b.archetype)),
    lockupVariants: tally(boards.map(b => b.lockupVariant)),
    lockupRatios: lockup,
    grainOnOffer: tally(boards.map(b => b.grainOnOffer)),
    photoCoverage: envelope(boards.map(b => b.photoCoverage)),
    imageRadius: tally(boards.map(b => b.imageRadius)),
    accentArea: envelope(boards.map(b => b.accent.areaFraction)),
    accentColours: tally(boards.map(b => b.accent.colour)),
    cropWindow: {
      w: envelope([].concat(...withCrops.map(b => b.crops.map(c => c.windowW)))),
      h: envelope([].concat(...withCrops.map(b => b.crops.map(c => c.windowH)))),
      focusX: envelope([].concat(...withCrops.map(b => b.crops.map(c => c.focusX)))),
      focusY: envelope([].concat(...withCrops.map(b => b.crops.map(c => c.focusY)))),
    },
    plateWidthRatio: envelope([].concat(...boards.map(b => b.plates.map(p => p.widthRatio)))),
    plateHeightRatio: envelope([].concat(...boards.map(b => b.plates.map(p => p.heightRatio)))),
    warnings: [].concat(
      boards.filter(b => b.skewedCrops.length).map(b => b.name + ': skewed crop on ' + b.skewedCrops.join(', ')),
      boards.filter(b => !b.numeralCapOverFrameHeight).map(b => b.name + ': no text found'),
      boards.filter(b => b.overflow).map(b => b.name + ': type overflows the frame'),
    ),
  };
}

// --- diff against the authored grammar --------------------------------------
function diffAgainst(derived, authored) {
  const out = [];
  const am = (authored.measures || {}).offerCapHeightOverFrameHeight || {};
  const map = { '1440x920': 'hp-hero-desktop', '375x680': 'hp-hero-mobile', '1080x1080': 'paid-social-1x1', '1200x826': 'email-hero', '1414x239': 'cb', '1414x164': 'gt' };
  for (const size of Object.keys(derived.perFormat)) {
    const key = map[size];
    const e = derived.perFormat[size].numeralCapOverFrameHeight;
    if (!key || !am[key] || !e) continue;
    const inside = am[key] >= e.min && am[key] <= e.max;
    out.push({ metric: 'numeralCap/' + key, authored: am[key], derived: e, agrees: inside });
  }
  const al = (authored.offerLockup || {}).variants || {};
  for (const v of Object.keys(derived.lockupRatios)) {
    if (!al[v]) continue;
    const order = ['numeral', 'prefix', 'unit', 'suffix', 'code'];
    derived.lockupRatios[v].forEach((e, i) => {
      if (!e || !order[i]) return;
      const a = al[v].ratios[order[i]];
      out.push({ metric: 'lockup/' + v + '/' + order[i], authored: a, derived: e, agrees: a >= e.min - 0.05 && a <= e.max + 0.05 });
    });
  }
  return out;
}

if (typeof module !== 'undefined') module.exports = { measureBoard, deriveGrammar, diffAgainst, walk, ink, cropOf, unionFraction };
