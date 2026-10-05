// Turns reference board URLs into a per-run envelope, then into variants.
//
// This is the ephemeral half of the two-artifact split: derived-invariants.json
// accumulates and corrects the grammar, while a run envelope narrows the
// sampler to whatever boards the user pointed at. It is not committed.

// --- intake -----------------------------------------------------------------
// Accepts a figma.com/design/:fileKey/:name?node-id=a-b URL. node-id is
// optional: without one the whole file is measured.
function parseRef(url) {
  const m = String(url).match(/figma\.com\/(?:design|file)\/([0-9a-zA-Z]{22,128})\/?([^?#]*)/);
  if (!m) return { url, error: 'not a figma design URL' };
  const node = String(url).match(/node-id=(\d+)[:-](\d+)/);
  return {
    url, fileKey: m[1],
    name: decodeURIComponent(m[2] || '').replace(/-/g, ' ').trim() || null,
    nodeId: node ? node[1] + ':' + node[2] : null,
  };
}
const parseRefs = urls => urls.map(parseRef);

// --- crop -------------------------------------------------------------------
// What transfers between a reference and a new image is the WINDOW SIZE, not
// the focal point. A reference's focusX names where the subject sits in that
// photograph and means nothing in another one. Its windowW says how tightly the
// system crops, which is what decides whether a person survives the frame edge.
function zoomForWindow(targetWindowW, frameW, frameH, srcW, srcH) {
  const ratio = frameW * srcH / (frameH * srcW);
  const z = Math.min(1, ratio) / targetWindowW;
  return Math.max(1, Math.round(z * 1000) / 1000);
}

const span = vals => {
  const v = vals.filter(x => typeof x === 'number' && isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  return { min: v[0], max: v[v.length - 1], median: v[(v.length - 1) >> 1], n: v.length };
};
const tally = vals => {
  const t = {};
  for (const v of vals) if (v !== null && v !== undefined && v !== '') t[v] = (t[v] || 0) + 1;
  return t;
};
const rank = t => Object.keys(t).sort((a, b) => t[b] - t[a]);

// --- run envelope -----------------------------------------------------------
// Folds whatever the references actually show. Everything carries n, because a
// single reference gives a point and three give a range.
// Groups: [{fileKey, name, boards}]. A flat board array still works and is
// treated as one anonymous reference.
function buildRunEnvelope(input, refs) {
  const groups = Array.isArray(input) && input.length && input[0] && input[0].boards
    ? input
    : [{ fileKey: (refs && refs[0] && refs[0].fileKey) || 'ref', name: null, boards: input || [] }];
  const flat = [].concat(...groups.map(g => g.boards));

  // Cap height, block width and margin are constant within one campaign at one
  // format -- SC26_0058 measured 0.163/0.163 and SC26_0060 0.072/0.071 at
  // 1440x920, a spread of 1%. Across campaigns the same size varies by 2.3x.
  // So these belong to (reference, format); pooling them describes no board.
  const perReference = {};
  for (const g of groups) {
    const pf = {};
    for (const b of g.boards.filter(x => x.cb !== false)) {
      const k = (b.s || []).join('x');
      (pf[k] = pf[k] || []).push(b);
    }
    const byFormat = {};
    for (const k of Object.keys(pf)) {
      const gg = pf[k];
      byFormat[k] = {
        boards: gg.length,
        capHeight: span(gg.map(b => b.capH)),
        blockWidth: span(gg.map(b => b.bw)),
        margin: span(gg.map(b => b.mg)),
        cropWindow: span([].concat(...gg.map(b => (b.cr || []).map(c => c[0])))),
        archetypes: tally(gg.map(b => b.a)),
        accents: tally(gg.map(b => b.ac)),
        copySide: tally(gg.map(b => b.cs)),
        grain: tally(gg.map(b => (b.gr ? 'on' : 'off'))),
      };
    }
    perReference[g.fileKey] = {
      name: g.name, boards: g.boards.filter(x => x.cb !== false).length, byFormat,
      archetypes: tally(g.boards.map(b => b.a)),
      accents: tally(g.boards.map(b => b.ac)),
      copySide: tally(g.boards.map(b => b.cs)),
      grain: tally(g.boards.map(b => (b.gr ? 'on' : 'off'))),
    };
  }
  const env = buildPooled(flat, refs);
  env.perReference = perReference;
  env.referenceKeys = Object.keys(perReference);
  return env;
}

function buildPooled(boards, refs) {
  const usable = boards.filter(b => b.cb !== false);
  const crops = [].concat(...usable.map(b => (b.cr || []).map(c => ({ w: c[0] || c.w, h: c[1] || c.h }))));
  const plates = [].concat(...usable.map(b => (b.pl || []).map(p => ({ w: p[0], h: p[1], r: p[2] }))));

  // Cap height, block width and margin are format-dependent: pooling a hero
  // with a 9x16 story returns a median that describes neither. Everything else
  // pools safely.
  const byFormat = {};
  for (const b of usable) {
    const k = (b.s || []).join('x');
    (byFormat[k] = byFormat[k] || []).push(b);
  }
  const perFormat = {};
  for (const k of Object.keys(byFormat)) {
    const g = byFormat[k];
    perFormat[k] = {
      boards: g.length,
      capHeight: span(g.map(b => b.capH)),
      blockWidth: span(g.map(b => b.bw)),
      margin: span(g.map(b => b.mg)),
      cropWindow: span([].concat(...g.map(b => (b.cr || []).map(c => c[0])))),
    };
  }

  return {
    references: refs,
    boardsMeasured: usable.length,
    perFormat,
    cropWindow: span(crops.map(c => c.w)),
    photoCoverage: span(usable.map(b => b.pc)),
    imageCount: span(usable.map(b => b.ic)),
    margin: span(usable.map(b => b.mg)),
    capHeight: span(usable.map(b => b.capH)),
    blockWidth: span(usable.map(b => b.bw)),
    archetypes: tally(usable.map(b => b.a)),
    copySide: tally(usable.map(b => b.cs)),
    accents: tally(usable.map(b => b.ac)),
    lockupVariants: tally(usable.map(b => b.lv)),
    grain: tally(usable.map(b => (b.gr ? 'on' : 'off'))),
    plateWidthRatio: span(plates.map(p => p.w)),
    plateHeightRatio: span(plates.map(p => p.h)),
    plateRadiusK: span(plates.filter(p => p.h).map(p => (p.r || 0) / (p.h || 1))),
  };
}

// --- variants ---------------------------------------------------------------
// Draws only from what the references show. If they show one archetype, all
// three variants use it and separation comes from the other axes — which is the
// correct behaviour: the user asked to be grounded in these boards.
// Resolve a coherent bundle for one variant from ONE reference at ONE format.
// Mixing campaigns inside a variant is what produced a collage's small cap
// height on a band, where the type had no photography to sit against.
function bundleFor(runEnv, refKey, size) {
  const k = Array.isArray(size) ? size.join('x') : size;
  const R = runEnv.perReference && runEnv.perReference[refKey];
  const f = R && R.byFormat && R.byFormat[k];
  const notes = [];
  const pickTop = (t, fb) => { const ks = rank(t || {}); return ks.length ? ks[0] : fb; };
  if (f) return {
    reference: refKey, referenceName: R.name, format: k, boards: f.boards,
    capHeight: f.capHeight && f.capHeight.median,
    cropWindow: f.cropWindow && f.cropWindow.median,
    margin: f.margin && f.margin.median,
    archetype: pickTop(f.archetypes, 'full-bleed-subject-opposite'),
    accent: pickTop(f.accents, '#f14222'),
    copySide: pickTop(f.copySide, 'L'),
    grain: pickTop(f.grain, 'off') === 'on',
    widened: false, notes,
  };
  // This reference has nothing at this size: use its own other formats before
  // borrowing another campaign's, because the campaign's scale is the coherent
  // thing being preserved.
  if (R && Object.keys(R.byFormat).length) {
    const all = Object.values(R.byFormat);
    const caps = all.map(x => x.capHeight).filter(Boolean);
    notes.push(refKey + ' has no board at ' + k + '; widened across its own formats (' + Object.keys(R.byFormat).join(', ') + ')');
    return {
      reference: refKey, referenceName: R.name, format: k + ' (widened)',
      boards: all.reduce((s, x) => s + x.boards, 0),
      capHeight: caps.length ? caps.map(c => c.median).sort((a, b) => a - b)[caps.length >> 1] : null,
      cropWindow: (all.map(x => x.cropWindow).filter(Boolean)[0] || {}).median,
      margin: (all.map(x => x.margin).filter(Boolean)[0] || {}).median,
      archetype: pickTop(R.archetypes, 'full-bleed-subject-opposite'),
      accent: pickTop(R.accents, '#f14222'),
      copySide: pickTop(R.copySide, 'L'),
      grain: pickTop(R.grain, 'off') === 'on',
      widened: true, notes,
    };
  }
  notes.push('no measured board for ' + refKey + '; fell back to the pooled envelope');
  return {
    reference: refKey, format: 'pooled', boards: 0, widened: true, notes,
    capHeight: runEnv.capHeight && runEnv.capHeight.median,
    cropWindow: runEnv.cropWindow && runEnv.cropWindow.median,
    margin: runEnv.margin && runEnv.margin.median,
    archetype: pickTop(runEnv.archetypes, 'full-bleed-subject-opposite'),
    accent: pickTop(runEnv.accents, '#f14222'),
    copySide: pickTop(runEnv.copySide, 'L'),
    grain: pickTop(runEnv.grain, 'off') === 'on',
  };
}

// A thin reference cannot separate three variants on its own. When that
// happens, the values the reference DOES state stay locked on every variant,
// and only the axes it leaves undetermined are borrowed from the wider corpus.
// The alternative -- three near-identical boards -- is the failure the whole
// exercise exists to avoid.
function variantsFromReferences(runEnv, count, opts) {
  count = count || 3;
  opts = opts || {};
  const corpus = opts.corpus || {
    archetypes: ['full-bleed-subject-opposite', 'collage', 'band', 'saturated-field', 'flat-field-grain-type'],
    accents: ['#f14222', '#79ac41', '#d79503'],
    copySide: ['L', 'C', 'R'],
  };
  const arche = rank(runEnv.archetypes);
  const accents = rank(runEnv.accents);
  const sides = rank(runEnv.copySide);
  const lock = rank(runEnv.lockupVariants);
  const cw = runEnv.cropWindow;
  const pick = (arr, i, fallback) => (arr.length ? arr[i % arr.length] : fallback);

  // Crop tightness: spread across the observed window range rather than taking
  // one value, so the three differ in how close the photography sits.
  const windows = cw
    ? (cw.n >= count
        ? [cw.min, cw.median, cw.max].slice(0, count)
        : Array.from({ length: count }, (_, i) => cw.median))
    : Array.from({ length: count }, () => 1);

  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      index: i + 1,
      archetype: pick(arche, i, 'full-bleed'),
      lockupVariant: pick(lock, i, 'B-stacked-prefix'),
      accent: pick(accents, i, '#f14222'),
      copySide: pick(sides, i, 'L'),
      cropWindow: windows[i],
      grain: rank(runEnv.grain)[0] === 'on',
      capHeight: runEnv.capHeight ? runEnv.capHeight.median : null,
      margin: runEnv.margin ? runEnv.margin.median : null,
      groundedIn: runEnv.references.map(r => r.name || r.fileKey).join(', '),
    });
  }
  let report = distinctness(out);
  const borrowed = [];
  if (!report.ok) {
    // Widen the axes the reference under-determines, least-stated first.
    const thin = [
      ['archetype', Object.keys(runEnv.archetypes).length, corpus.archetypes],
      ['accent', Object.keys(runEnv.accents).length, corpus.accents],
      ['copySide', Object.keys(runEnv.copySide).length, corpus.copySide],
    ].filter(([, seen]) => seen < count).sort((a, b) => a[1] - b[1]);
    for (const [axis, seen, options] of thin) {
      const stated = out[0][axis];
      const rest = options.filter(o => o !== stated);
      for (let i = 1; i < out.length; i++) out[i][axis] = rest[(i - 1) % rest.length];
      borrowed.push({ axis, statedByReference: seen ? stated : null, borrowedFrom: 'corpus' });
      report = distinctness(out);
      if (report.ok) break;
    }
  }
  return {
    variants: out, distinctness: report, borrowed,
    locked: {
      cropWindow: runEnv.cropWindow, capHeight: runEnv.capHeight,
      margin: runEnv.margin, plateWidthRatio: runEnv.plateWidthRatio,
      plateHeightRatio: runEnv.plateHeightRatio,
    },
    why: borrowed.length
      ? 'The reference set states too few distinct values to separate ' + count +
        ' variants. Reference-stated measures stay locked on all ' + count +
        '; these axes were widened to the corpus: ' + borrowed.map(b => b.axis).join(', ') + '.'
      : null,
  };
}

function distinctness(vs) {
  const axes = ['archetype', 'lockupVariant', 'accent', 'copySide', 'cropWindow', 'capHeight'];
  const pairs = [], tooClose = [];
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
    const d = axes.filter(k => vs[i][k] !== vs[j][k]);
    pairs.push({ pair: [vs[i].index, vs[j].index], differsOn: d });
    if (d.length < 2) tooClose.push([vs[i].index, vs[j].index]);
  }
  return { pairs, tooClose, ok: tooClose.length === 0 };
}

// Resolve a format-dependent measure, widening to the pool when the references
// contain nothing at that size.
function forFormat(runEnv, size, metric) {
  const k = Array.isArray(size) ? size.join('x') : size;
  const pf = runEnv.perFormat && runEnv.perFormat[k];
  if (pf && pf[metric]) return { value: pf[metric], source: k, widened: false, n: pf[metric].n };
  const pooled = runEnv[metric];
  return pooled
    ? { value: pooled, source: 'pooled', widened: true, n: pooled.n,
        why: 'No reference board at ' + k + '. Widened across every measured format.' }
    : { value: null, source: 'none', widened: true };
}

// One variant per reference, each internally coherent. With fewer references
// than variants the list cycles and the repeats separate on the axes the
// reference leaves open.
function variantsPerReference(runEnv, count, size) {
  count = count || 3;
  const keys = runEnv.referenceKeys && runEnv.referenceKeys.length ? runEnv.referenceKeys : ['pooled'];
  const archAlt = ['full-bleed-subject-opposite', 'collage', 'band', 'saturated-field', 'flat-field-grain-type'];
  const out = [], usedArch = [];
  for (let i = 0; i < count; i++) {
    const b = bundleFor(runEnv, keys[i % keys.length], size);
    const repeat = Math.floor(i / keys.length) > 0;
    // Take the reference's own archetype first, then the first alternative no
    // earlier variant has used. Two variants sharing a layout is the failure
    // this guard exists to stop.
    let arch = b.archetype;
    if (usedArch.indexOf(arch) >= 0) arch = archAlt.find(a => usedArch.indexOf(a) < 0) || arch;
    usedArch.push(arch);
    out.push(Object.assign({}, b, {
      index: i + 1, archetype: arch, repeatOfReference: repeat,
      layoutSubstituted: arch !== b.archetype ? b.archetype : null,
    }));
  }
  // A variant that repeats a reference is meant to share that campaign's scale
  // and palette -- it is the same system in a different layout, not a near
  // duplicate. Judge repeats on layout alone; judge the rest on two axes.
  const rep = distinctness(out);
  const real = rep.tooClose.filter(([a, b]) => {
    const A = out[a - 1], B = out[b - 1];
    const sameRef = A.reference === B.reference;
    return !(sameRef && A.archetype !== B.archetype);
  });
  return {
    variants: out,
    distinctness: Object.assign({}, rep, { tooClose: real, ok: real.length === 0 }),
    sharedReferences: out.filter(v => v.repeatOfReference).map(v => 'v' + v.index + ' repeats ' + (v.referenceName || v.reference) + ' with a ' + v.archetype + ' layout'),
  };
}

module.exports = { parseRef, parseRefs, zoomForWindow, buildRunEnvelope, variantsFromReferences,
  forFormat, bundleFor, variantsPerReference };
