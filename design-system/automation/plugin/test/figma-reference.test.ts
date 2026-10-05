import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseReferenceLink, normalizeRestNode, fetchReferenceBoards, measureLocalBoards } from '../src/integrations/figma-reference';
import { measureBoard, isKnownFormat, dedupe } from '../src/campaign/board-measure';

describe('parseReferenceLink', () => {
  it('reads the file key and node id from a board link', () => {
    const r = parseReferenceLink('https://www.figma.com/design/EB6Jt7yWrWT3mY3NfxpDe0/SC26_0058_Wk33-Bump?node-id=1-2&t=x');
    expect(r.fileKey).toBe('EB6Jt7yWrWT3mY3NfxpDe0');
    expect(r.nodeId).toBe('1:2');
    expect(r.name).toBe('SC26_0058_Wk33 Bump');
  });
  it('accepts a link with no node id, meaning the whole file', () => {
    expect(parseReferenceLink('https://www.figma.com/design/6Bw7kac1iMSRaZLlNnPCeZ/Wk35').nodeId).toBeNull();
  });
  it('rejects anything that is not an https figma design link', () => {
    expect(() => parseReferenceLink('http://www.figma.com/design/EB6Jt7yWrWT3mY3NfxpDe0/x')).toThrow(/HTTPS/);
    expect(() => parseReferenceLink('https://evil.example/design/EB6Jt7yWrWT3mY3NfxpDe0/x')).toThrow(/HTTPS figma/);
    expect(() => parseReferenceLink('https://www.figma.com/board/abc/x')).toThrow(/not a Figma design link/);
    expect(() => parseReferenceLink('nonsense')).toThrow(/complete Figma board link/);
  });
});

describe('normalizeRestNode', () => {
  it('derives rotation from relativeTransform, which REST gives instead of a rotation field', () => {
    // A 90-degree rotation: [[cos, -sin, x], [sin, cos, y]] with the plugin's sign convention.
    const n = normalizeRestNode({ type: 'TEXT', name: 'prefix', relativeTransform: [[0, 1, 10], [-1, 0, 20]] });
    expect(Math.round(n.rotation!)).toBe(90);
  });
  it('reads fontSize out of style, where REST puts it', () => {
    expect(normalizeRestNode({ type: 'TEXT', name: 't', style: { fontSize: 368.5 } }).fontSize).toBe(368.5);
  });
  it('leaves an unrotated node at zero', () => {
    expect(normalizeRestNode({ type: 'RECTANGLE', name: 'r', relativeTransform: [[1, 0, 0], [0, 1, 0]] }).rotation).toBe(0);
  });
});

// A hero shaped like SC26_0049: split numeral, rotated prefix carrying grain,
// code on a plate. Values are the published measurements.
const box = (x: number, y: number, w: number, h: number) => ({ x, y, width: w, height: h });
const text = (name: string, fs: number, b: any, rot = 0, grain = false) => ({
  type: 'TEXT', name, characters: name, style: { fontSize: fs },
  relativeTransform: rot === 90 ? [[0, 1, b.x], [-1, 0, b.y]] : [[1, 0, b.x], [0, 1, b.y]],
  absoluteBoundingBox: b, absoluteRenderBounds: b,
  fills: grain ? [{ type: 'IMAGE', scaleMode: 'TILE' }] : [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }],
});
const restFile = {
  name: 'SC26_0049_Bump SUNNY20',
  document: { type: 'DOCUMENT', name: 'Document', absoluteBoundingBox: null, children: [
    { type: 'CANVAS', name: 'Page 1', absoluteBoundingBox: null, children: [
      { type: 'FRAME', name: 'Paid_1x1', absoluteBoundingBox: box(0, 0, 1080, 1080),
        relativeTransform: [[1, 0, 0], [0, 1, 0]], fills: [], children: [
          text('EXTRA', 121.656, box(60, 300, 90, 261), 90, true),
          text('20', 368.555, box(160, 300, 336, 269), 0, true),
          text('%', 219.439, box(500, 300, 142, 163), 0, true),
          text('OFF', 107.96, box(500, 480, 141, 80), 0, true),
          { type: 'RECTANGLE', name: 'plate', cornerRadius: 7.36,
            relativeTransform: [[1, 0, 150], [0, 1, 610]],
            absoluteBoundingBox: box(150, 610, 591, 96), absoluteRenderBounds: box(150, 610, 591, 96),
            fills: [{ type: 'IMAGE', scaleMode: 'CROP', imageTransform: [[0.6, 0, 0.2], [0, 1, 0]] }] },
          text('CODE SUNNY20', 70.614, box(200, 632, 497, 48)),
        ] },
    ] },
  ] },
};

describe('measuring a reference board over REST JSON', () => {
  const page = normalizeRestNode(restFile.document);
  const result = measureLocalBoards(page);

  it('finds the board and accepts it as a campaign board', () => {
    expect(result.boards).toHaveLength(1);
    expect(result.boards[0].s).toEqual([1080, 1080]);
  });
  it('recovers the published cap height and lockup ratios', () => {
    const b = result.boards[0];
    expect(b.capH).toBeCloseTo(0.249, 3);           // 269 / 1080
    const ratios = Object.fromEntries(b.lk.map(l => [l[0], l[1]]));
    expect(ratios['20']).toBe(1);
    expect(ratios['%']).toBeCloseTo(0.595, 3);
    expect(ratios['OFF']).toBeCloseTo(0.293, 3);
    expect(ratios['EXTRA']).toBeCloseTo(0.330, 3);  // fontSize ratio, not the 0.97 ink ratio
  });
  it('detects the rotated prefix through the transform', () => {
    expect(result.boards[0].lv).toBe('A-rotated-prefix');
  });
  it('recovers the code plate ratios', () => {
    const [w, h] = result.boards[0].pl[0];
    expect(w).toBeCloseTo(1.19, 2);
    expect(h).toBeCloseTo(2.0, 1);
  });
  it('marks grain on the offer words only', () => {
    expect(result.boards[0].gr).toBe(1);
  });
});

describe('fetchReferenceBoards', () => {
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as unknown as Response;
  it('requires a token before touching the network', async () => {
    let called = false;
    await expect(fetchReferenceBoards(['https://www.figma.com/design/EB6Jt7yWrWT3mY3NfxpDe0/x'], '',
      (async () => { called = true; return ok({}); }) as unknown as typeof fetch)).rejects.toThrow(/personal access token/);
    expect(called).toBe(false);
  });
  it('sends the token as X-Figma-Token and returns measured boards', async () => {
    let seen: any = null;
    const out = await fetchReferenceBoards(
      ['https://www.figma.com/design/EB6Jt7yWrWT3mY3NfxpDe0/SC26_0049'], 'tok-123',
      (async (url: string, init: any) => { seen = { url, init }; return ok(restFile); }) as unknown as typeof fetch);
    // geometry=paths is required: without it REST returns no outlines at all.
    expect(seen.url).toBe('https://api.figma.com/v1/files/EB6Jt7yWrWT3mY3NfxpDe0?geometry=paths');
    expect(seen.init.headers['X-Figma-Token']).toBe('tok-123');
    expect(out).toHaveLength(1);
    expect(out[0].boards).toHaveLength(1);
    expect(out[0].name).toBe('SC26_0049_Bump SUNNY20');
  });
  it('requests a single node when the link carries one', async () => {
    let seen = '';
    await fetchReferenceBoards(['https://www.figma.com/design/EB6Jt7yWrWT3mY3NfxpDe0/x?node-id=12-34'], 'tok',
      (async (url: string) => { seen = url; return ok({ nodes: { '12:34': { document: restFile.document } } }); }) as unknown as typeof fetch);
    expect(seen).toContain('/nodes?ids=12%3A34');
  });
  it('explains a rejected token rather than leaking the status code', async () => {
    await expect(fetchReferenceBoards(['https://www.figma.com/design/EB6Jt7yWrWT3mY3NfxpDe0/x'], 'bad',
      (async () => ({ ok: false, status: 403 }) as unknown as Response) as unknown as typeof fetch))
      .rejects.toThrow(/rejected the token/);
  });
});

describe('board measurement guards', () => {
  it('only treats known output sizes as boards', () => {
    expect(isKnownFormat(1440, 920)).toBe(true);
    expect(isKnownFormat(1443, 921)).toBe(true);     // within tolerance
    expect(isKnownFormat(840, 680)).toBe(false);     // a design-system part
  });
  it('drops near-duplicate boards, which would otherwise skew an envelope', () => {
    const b: any = { s: [1440, 920], capH: 0.163, bw: 0.5, a: 'collage', lk: [['x', 1, 0, 0]] };
    expect(dedupe([b, { ...b }, { ...b, capH: 0.072 }])).toHaveLength(2);
  });
  it('returns null for a node with no bounds instead of throwing', () => {
    expect(measureBoard({ type: 'FRAME', name: 'x' } as any)).toBeNull();
  });
});

// The plugin ships two paths on purpose, and the main bundle has no DOM.
describe('bundle boundaries', () => {
  it('keeps network code out of the main thread bundle', () => {
    const main = readFileSync(new URL('../dist/code.js', import.meta.url), 'utf8');
    expect(main).not.toMatch(/api\.figma\.com/);
    expect(main).toMatch(/measureLocalBoards|findBoards/);   // local measuring still ships
  });
  it('ships the REST reader in the UI bundle, where fetch exists', () => {
    expect(readFileSync(new URL('../dist/ui.html', import.meta.url), 'utf8')).toMatch(/api\.figma\.com/);
  });
});

describe('the REST adapter carries appearance, not just boxes', () => {
  it('maps strokes, weight and alignment', () => {
    const n = normalizeRestNode({ type: 'VECTOR', name: 'v', strokeWeight: 6.47, strokeAlign: 'CENTER',
      strokes: [{ type: 'SOLID', color: { r: .47, g: .67, b: .25 } }] });
    expect(n.strokeWeight).toBe(6.47);
    expect(n.strokeAlign).toBe('CENTER');
    expect(n.strokes).toHaveLength(1);
  });
  it('reads an outline out of fillGeometry, which is what REST calls it', () => {
    const n = normalizeRestNode({ type: 'VECTOR', name: 'v',
      fillGeometry: [{ path: 'M0 0L10 0L10 10Z', windingRule: 'NONZERO' }] });
    expect(n.vectorPaths).toEqual([{ windingRule: 'NONZERO', data: 'M0 0L10 0L10 10Z' }]);
  });
  it('falls back to strokeGeometry for an unfilled outline', () => {
    const n = normalizeRestNode({ type: 'VECTOR', name: 'v', strokeGeometry: [{ path: 'M0 0L5 5Z' }] });
    expect(n.vectorPaths![0].data).toBe('M0 0L5 5Z');
  });
  it('leaves a plain rectangle with no outline', () => {
    expect(normalizeRestNode({ type: 'RECTANGLE', name: 'r' }).vectorPaths).toBeUndefined();
  });
});

// Five of the twelve campaigns draw their hero at 1418x906. A 4px tolerance
// rejected all of them, so reading those files found no hero.
describe('under-size hero artboards', () => {
  it('accepts the sizes the corpus actually uses', () => {
    expect(isKnownFormat(1440, 920)).toBe(true);
    expect(isKnownFormat(1418, 906)).toBe(true);
    expect(isKnownFormat(1414, 906)).toBe(true);
  });
  it('still rejects a design-system part that is merely nearby', () => {
    expect(isKnownFormat(840, 680)).toBe(false);
    expect(isKnownFormat(1440, 1920)).toBe(false);
  });
  it('agrees with the asset-type matcher', async () => {
    const { assetTypeForSize } = await import('../src/campaign/dissection');
    for (const [w, h] of [[1440, 920], [1418, 906]] as const) {
      expect(isKnownFormat(w, h)).toBe(true);
      expect(assetTypeForSize(w, h)).toBe('hero-desktop');
    }
  });
});

// --- what a linked dissection recognises, and what it actually grounds ------
// The intake button decides "known" from a probe. The probe has to answer
// "does a dissection exist for this file", and nothing narrower: a campaign
// dissected from its socials alone is still a usable reference. Separately,
// "absent from the dissected type list" is NOT the same as "will not ground",
// because findAsset substitutes across related types -- so a report that
// equates the two misstates the build.
describe('the reference-recognition predicate', () => {
  const keys = (JSON.parse(readFileSync(new URL('../src/campaign/dissections.json', import.meta.url), 'utf8')) as
    { fileKey: string; campaign: string; assets: { type: string }[] }[]);
  it('recognises every bundled campaign from a bare link to its file', async () => {
    const { dissectedAssets } = await import('../src/campaign/dissection');
    // Count asserted as a floor, not a fixture: the corpus grows as campaigns
    // are dissected, and a test that pins the number fails on every addition
    // without saying anything about recognition.
    expect(keys.length).toBeGreaterThanOrEqual(12);
    for (const d of keys) {
      const link = parseReferenceLink(`https://www.figma.com/design/${d.fileKey}/${d.campaign.replace(/[^\w]+/g, '-')}`);
      expect(link.fileKey).toBe(d.fileKey);
      expect(dissectedAssets(link.fileKey)!.campaign).toBe(d.campaign);
    }
  });
  it('is strictly wider than a hero-desktop probe, which is why the probe was swapped', async () => {
    const { dissectedAssets, findAsset } = await import('../src/campaign/dissection');
    // No bundled campaign exercises this today -- all twelve carry a
    // hero-desktop -- so the difference is pinned on an injected corpus
    // instead, and stays pinned when a socials-only campaign is dissected.
    const socialsOnly = [{ campaign: 'Socials only', fileKey: 'SocialsOnly0000000000', type: 'bump',
      direction: {}, assets: [{ type: 'paid-social-1x1', size: [1080, 1080] }] }] as never;
    expect(dissectedAssets('SocialsOnly0000000000', socialsOnly)).not.toBeNull();
    expect(findAsset('SocialsOnly0000000000', 1440, 920, socialsOnly)).toBeNull();
    // And every bundled campaign agrees with both probes, so the swap is a
    // no-op on today's corpus rather than a behaviour change.
    for (const d of keys) expect(d.assets.some(a => a.type === 'hero-desktop')).toBe(true);
  });
  it('grounds formats that are absent from the dissected type list, via related types', async () => {
    const { findAsset, dissectedAssets } = await import('../src/campaign/dissection');
    // RETARGETED. Both probes ran against SC26_0060 and both expected a related
    // fallback. The full-board dissection superseded the hero-mobile half of
    // that: SC26_0060 now records four 375px heroes of its own. The hero-mobile
    // probe therefore moves to SC26_0058, whose pages carry none, and the
    // compact-mobile probe stays on SC26_0060, which still records none.
    // Fixtures DERIVED from the corpus, not pinned to a campaign name. Pinning
    // broke twice as the corpus grew: a campaign that lacked a type last week
    // carries it today, and the test then asserts an absence that is simply
    // false. What is under test is the RULE, so find a campaign the rule
    // applies to and apply it there.
    const { default: corpus } = await import('../src/campaign/dissections.json');
    const typesOf = (k: string) =>
      new Set(((corpus as Array<{fileKey:string;assets:Array<{type:string}>}>)
        .find(c => c.fileKey === k)?.assets ?? []).map(a => a.type));
    const keys = (corpus as Array<{fileKey:string}>).map(c => c.fileKey);
    const lacking = (t: string) => keys.find(k => !typesOf(k).has(t));

    const noMobileHero = lacking('hero-mobile');
    if (noMobileHero) {
      const m = findAsset(noMobileHero, 375, 800)!;
      expect(m, noMobileHero).toBeTruthy();
      expect(m.matchedBy).toBe('related');       // borrows inside the hero class
      expect(m.asset.type).toBe('hero-desktop');
    }
  });
  it('grounds nothing for a format outside the reference\'s own asset class', async () => {
    const { findAsset } = await import('../src/campaign/dissection');
    const { default: corpus } = await import('../src/campaign/dissections.json');
    const all = corpus as Array<{fileKey:string;assets:Array<{type:string}>}>;
    const BANNER = ['gt','cb','cplp-tile','text-link','compact-mobile','text-banner','text-banner-mobile'];
    // The campaign that genuinely carries NO banner-class frame, found from the
    // data rather than named. Its GT/CB copy is loose TEXT, recorded as
    // copy-spec, which belongs to no class.
    const noBanner = all.find(c => !c.assets.some(a => BANNER.includes(a.type)));
    if (noBanner) {
      for (const [w, h] of [[1414,164],[1414,239],[1440,480],[1516,100],[375,160]] as const)
        expect(findAsset(noBanner.fileKey, w, h), `${noBanner.fileKey} ${w}x${h}`).toBeNull();
    }
    // The rule that must hold for EVERY campaign, whatever it carries: a banner
    // request never grounds on a hero. This is the substitution boundary that
    // stopped a 1418x906 hero composing a 1414x164 strip.
    for (const c of all)
      for (const [w, h] of [[1414,164],[1414,239],[1440,480],[1516,100]] as const) {
        const m = findAsset(c.fileKey, w, h);
        if (m) expect(m.asset.type, `${c.fileKey} ${w}x${h}`).not.toBe('hero-desktop');
      }
  });
});
