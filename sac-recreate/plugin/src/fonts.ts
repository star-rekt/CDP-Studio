/** Getting a board's type to load, even when a face is not installed.
 *
 *  A linked board carries whatever faces its designer used. PestoFresco
 *  Regular appears on two of these boards and is not installed here, and
 *  Figma refuses every write to a node set in a face it has not loaded -- so
 *  one missing display font silently cost the two formats that mattered, the
 *  hero and the story, and left a run showing only a category tile and an
 *  email. A missing face is now substituted and said out loud.
 */
const key = (f: FontName) => `${f.family}\u0000${f.style}`;

let available: FontName[] | null = null;
async function faces(): Promise<FontName[]> {
  if (!available) available = (await figma.listAvailableFontsAsync()).map(f => f.fontName);
  return available;
}

/** The nearest installed face to one that will not load.
 *
 *  Same family first, because a board using two weights of one family only
 *  needs the weight it is missing. Then a face of the same apparent weight in
 *  the fonts this file already has, so a display line does not come back in a
 *  book weight. */
async function nearest(want: FontName): Promise<FontName | null> {
  const all = await faces();
  const sameFamily = all.filter(f => f.family === want.family);
  if (sameFamily.length) {
    const exact = sameFamily.find(f => f.style === want.style);
    if (exact) return exact;
    return sameFamily.find(f => /regular|book/i.test(f.style)) ?? sameFamily[0];
  }
  const heavy = /black|heavy|extra ?bold|ultra/i.test(want.style);
  const bold = heavy || /bold|semi ?bold|medium/i.test(want.style);
  const italic = /italic|oblique/i.test(want.style);
  for (const family of ['Quiet Sans', 'Inter', 'Roboto', 'Arial', 'Helvetica']) {
    const fam = all.filter(f => f.family === family);
    if (!fam.length) continue;
    const want2 = (re: RegExp) => fam.find(f => re.test(f.style) && (italic === /italic/i.test(f.style)));
    const pick = (heavy && want2(/extra ?bold|black|heavy/i))
      || (bold && want2(/^bold|semi ?bold/i))
      || want2(/regular|book/i) || fam[0];
    if (pick) return pick;
  }
  return all[0] ?? null;
}

export type FontPlan = { loaded: number; substituted: string[]; failed: string[] };

/** Load every face a subtree uses, substituting the ones that will not load,
 *  and repoint the text at the substitute so it can actually be edited. */
export async function prepareFonts(root: SceneNode): Promise<FontPlan> {
  const texts: TextNode[] = [];
  (function walk(n: BaseNode) {
    if (n.type === 'TEXT') texts.push(n as TextNode);
    if ('children' in n) (n as ChildrenMixin).children.forEach(walk);
  })(root);

  const wanted = new Map<string, FontName>();
  for (const t of texts)
    for (const sg of t.getStyledTextSegments(['fontName']))
      wanted.set(key(sg.fontName as FontName), sg.fontName as FontName);

  const swap = new Map<string, FontName>();
  const substituted: string[] = [], failed: string[] = [];
  let loaded = 0;
  for (const f of wanted.values()) {
    try { await figma.loadFontAsync(f); loaded++; continue; } catch { /* not installed */ }
    const alt = await nearest(f);
    if (!alt) { failed.push(`${f.family} ${f.style}`); continue; }
    try { await figma.loadFontAsync(alt); }
    catch { failed.push(`${f.family} ${f.style}`); continue; }
    swap.set(key(f), alt);
    substituted.push(`${f.family} ${f.style} is not installed — set in ${alt.family} ${alt.style}`);
  }

  // Repoint before anything tries to write: Figma rejects a write to a range
  // still carrying the unloaded face, however the characters are changed.
  if (swap.size) for (const t of texts) {
    for (const sg of t.getStyledTextSegments(['fontName'])) {
      const alt = swap.get(key(sg.fontName as FontName));
      if (alt) try { t.setRangeFontName(sg.start, sg.end, alt); } catch { /* reported above */ }
    }
  }
  return { loaded, substituted, failed };
}
