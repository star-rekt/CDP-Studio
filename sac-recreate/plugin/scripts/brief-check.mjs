/** Checks that a brief is read by keyword and always yields a match.
 *
 *  Two standing rules are under test. Recognise by keyword, never by shape:
 *  the briefs below use different wording, punctuation and ordering, and none
 *  of them is written to suit the parser. And missing information becomes a
 *  placeholder, never a blocker: the vague brief must still come back with a
 *  grounded board and a list of what was filled in.
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const out = '/tmp/brief-check.mjs';
execFileSync('npx', ['esbuild', 'src/brief.ts', '--bundle', '--format=esm',
  '--outfile=' + out, '--log-level=warning'], { stdio: 'inherit' });
const { readBrief, matchBoard, BOARDS, labelled } = await import(out);
rmSync(out, { force: true });

const fail = [];
if (BOARDS.length < 16) fail.push(`only ${BOARDS.length} reference boards embedded, expected 16`);

// Real brief text, as pasted on SC26_0021's own board — no headings the parser
// relies on, bullets written with 'o', an en dash, and inline category lists.
const REAL = `Email 1 – April 4th – Launch Hero: - Spring Flash Sale - Up To 70% Off
 - Brand Logos: La Sportiva, OR, MH, Osprey - CTA: Shop Now Category Drop Down
 Banners: - Men's Apparel - Women's Apparel - Footwear Top Sale Picks - Bluecore
 SKUs CTA: Shop The Sale Secondary 1: - Rainwear On Sale o Shop Now`;

const cases = [
  { label: 'real flash-sale brief', text: REAL,
    type: 'flash-sale', offer: 'UP TO 70% OFF' },
  { label: 'bump with a code', type: 'bump', offer: 'EXTRA 20% OFF', code: 'CHILLY20',
    duration: '4 DAYS ONLY',
    text: 'Wk35-36 Bump. Extra 20% off with code CHILLY20. 4 days only. HP hero, CPLP tiles, square, 4:5 and story.' },
  { label: 'spend-save', type: 'spend-save',
    text: 'Spend $300 Save $75 promotion, June. Launch and ends today. Hero desktop, PLP badging, square and story.' },
  { label: 'named sale', type: 'named-sale',
    text: 'Memorial Day Sale. Up to 50% off sitewide. Hero and square.' },
];

for (const c of cases) {
  const b = readBrief(c.text);
  for (const k of ['type', 'offer', 'code', 'duration'])
    if (c[k] !== undefined && b[k] !== c[k])
      fail.push(`${c.label}: ${k} read as ${JSON.stringify(b[k])}, expected ${JSON.stringify(c[k])}`);
  const m = matchBoard(b);
  if (!m.board) { fail.push(`${c.label}: no board matched`); continue; }
  if (m.board.type !== b.type)
    fail.push(`${c.label}: read as ${b.type} but grounded in a ${m.board.type} board`);
  if (!m.why || m.why.length < 20) fail.push(`${c.label}: match gave no readable reason`);
}

// A brief with almost nothing in it must still produce a match and say what it
// invented — refusing to run is the failure mode this rules out.
const vague = readBrief('We need creative for the April sale.');
if (vague.placeholders.length < 4)
  fail.push(`a near-empty brief reported only ${vague.placeholders.length} placeholder(s)`);
if (!matchBoard(vague).board) fail.push('a near-empty brief produced no match at all');
if (!readBrief('').type) fail.push('an empty brief threw or returned nothing');

// Every linked board must be reachable for the formats it claims, and every
// brief must resolve to a link rather than falling through to storage.
const LINKS = JSON.parse(await (await import('node:fs')).promises.readFile('src/links.json', 'utf8'));
if (!LINKS.boards.length) fail.push('links.json has no boards — nothing can be linked');
const keys = new Set();
for (const b of LINKS.boards) {
  if (!b.campaign || !b.type || !b.fileKey) fail.push(`a linked board is missing campaign, type or fileKey`);
  for (const a of b.assets) {
    if (!/^[0-9a-f]{40}$/.test(a.key)) fail.push(`${b.campaign}/${a.format}: "${a.key}" is not a component key`);
    if (keys.has(a.key)) fail.push(`${b.campaign}/${a.format}: key is a duplicate of another asset`);
    keys.add(a.key);
  }
}
for (const type of ['bump', 'flash-sale', 'named-sale', 'spend-save'])
  if (!LINKS.boards.some(b => b.type === type)) fail.push(`no linked board of type ${type}`);
// The formats a brief asks for by default must be linked somewhere.
const linked = new Set(LINKS.boards.flatMap(b => b.assets.map(a => a.format)));
for (const f of ['hero-desktop', 'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16'])
  if (!linked.has(f)) fail.push(`no linked board carries ${f}, which every brief asks for by default`);

// The real thing: SC26_0065, read out of Wrike. Everything above is a brief
// written to suit the parser; this one was not.
const REAL065 = await (await import('node:fs')).promises.readFile('test/brief-SC26_0065.txt', 'utf8');
{
  const b = readBrief(REAL065);
  const want = {
    // Its own ERP code reads ..._Bump_BUY3SAVE20SUMMER: the mechanic is a bump,
    // whatever the campaign is called.
    type: 'bump',
    offer: 'EXTRA 20% OFF',
    name: 'END-OF-SEASON BLOWOUT',   // the overlay the brief asks for in quotes
    duration: 'OCTOBER 20–26',       // 'Use dates (October 20-26) in all site assets'
    noCode: true,                    // 'no promo code required', said four times
    pursuit: 'hike',                 // hiking, climbing, biking, camping; avoid snow
  };
  for (const [k, v] of Object.entries(want))
    if (b[k] !== v) fail.push(`SC26_0065: ${k} read as ${JSON.stringify(b[k])}, expected ${JSON.stringify(v)}`);
  for (const f of ['hero-desktop', 'gt', 'cb', 'cplp-tile', 'plp-badging-mock', 'pdp-badging-mock'])
    if (!b.formats.includes(f)) fail.push(`SC26_0065: did not ask for ${f}, which the brief lists`);
  for (const p of ['Launch', 'Ends Today'])
    if (!b.phases.includes(p)) fail.push(`SC26_0065: missed the ${p} phase`);
  if (b.sends.length !== 7) fail.push(`SC26_0065: ${b.sends.length} sends, expected E1-E7`);
  const m = matchBoard(b);
  if (m.board.type !== 'bump') fail.push(`SC26_0065: grounded in a ${m.board.type} board`);
  // Its ERP code reads _Bump_, and its email section lists per-category
  // maximums up to 70% — neither of which is the headline offer.
  if (b.offer !== 'EXTRA 20% OFF')
    fail.push(`SC26_0065: offer read as ${JSON.stringify(b.offer)} — an email section's `
      + 'per-category maximum, not the headline');
  if (!b.placeholders.some(p => /ERP code/i.test(p)))
    fail.push('SC26_0065: the ERP code was not used to settle the campaign type');
  if (b.concepts.length !== 2)
    fail.push(`SC26_0065: ${b.concepts.length} paid-social concepts, expected 2`);
  // 'PLP Card' is the PLP badging mock; there is no separate asset for it.
  if (!b.formats.includes('plp-badging-mock'))
    fail.push('SC26_0065: PLP Card did not resolve to the PLP badging mock');
}

// Two more real briefs, pasted out of Wrike by the author. Between them they
// cover a bump with a code and a spend-save without one, and both list the
// category tiles a CPLP run has to cover.
for (const [file, want] of [
  ['test/brief-SC26_CHILLY20.txt', { type: 'bump', offer: 'EXTRA 20% OFF', code: 'CHILLY20',
    name: 'CHILLY20 BUMP', noCode: false, cats: 9, sends: 4 }],
  ['test/brief-SC26_SPEND300.txt', { type: 'spend-save', offer: 'SPEND $300 SAVE $75', code: '',
    name: 'PRESEASON SKI - SPEND AND SAVE', noCode: true, cats: 10, sends: 5 }],
]) {
  const b = readBrief(await (await import('node:fs')).promises.readFile(file, 'utf8'));
  for (const k of ['type', 'offer', 'code', 'name', 'noCode'])
    if (b[k] !== want[k]) fail.push(`${file}: ${k} read as ${JSON.stringify(b[k])}, expected ${JSON.stringify(want[k])}`);
  if (want.sends !== undefined && b.sends.length !== want.sends)
    fail.push(`${file}: ${b.sends.length} email sends, expected ${want.sends} — `
      + b.sends.map(x => x.id).join(','));
  if (b.sends.some(x => /section|^tb\b|^cta\b/i.test(x.label)))
    fail.push(`${file}: a section heading was read as a send — ${b.sends.map(x => x.label)}`);
  if (b.categories.length !== want.cats)
    fail.push(`${file}: ${b.categories.length} categories, expected ${want.cats} — ${b.categories.slice(0, 3)}`);
  if (b.categories.some(c => /section|^e\d|cta|:/i.test(c)))
    fail.push(`${file}: a brief heading was read as a category — ${b.categories.filter(c => /section|^e\d|cta|:/i.test(c))}`);
  for (const f of ['hero-desktop', 'cplp-tile', 'gt', 'cb'])
    if (!b.formats.includes(f)) fail.push(`${file}: did not ask for ${f}`);
  const m = matchBoard(b);
  if (m.board.type !== want.type) fail.push(`${file}: grounded in a ${m.board.type} board`);
}

// A brief pasted with its formatting intact. Every label in a Wrike brief is
// bold, and reading them is structure the author gave rather than inferred.
{
  const html = await (await import('node:fs')).promises.readFile('test/brief-wrike-html.txt', 'utf8');
  const marks = labelled(html);
  for (const l of ['sale type', 'offer', 'code', 'sale name', 'dates'])
    if (!marks[l]) fail.push(`wrike html: no '${l}' label was read`);
  const b = readBrief(html);
  if (b.type !== 'spend-save') fail.push(`wrike html: type read as ${b.type} from a 'Spend & Save' label`);
  if (b.name !== 'PRESEASON SKI - SPEND AND SAVE') fail.push(`wrike html: name read as ${JSON.stringify(b.name)}`);
  if (!b.noCode) fail.push('wrike html: "No coupon code - auto applies at cart" did not read as no-code');
  if (b.categories.length !== 3)
    fail.push(`wrike html: ${b.categories.length} categories from a 3-item list — ${b.categories}`);
  if (!b.sends.length) fail.push('wrike html: the E1 send was not read');
  // Markup must not leak into any value.
  for (const v of [b.name, b.offer, b.code, b.duration, ...b.categories])
    if (/[<>]|&[a-z]+;/i.test(v)) fail.push(`wrike html: markup leaked into ${JSON.stringify(v)}`);
}

// Phases: a brief asking for a hero at Launch and at Ends Today must be able
// to place both, not one. The two bump boards publish both.
{
  const LINKS2 = JSON.parse(await (await import('node:fs')).promises.readFile('src/links.json', 'utf8'));
  const phaseOf = (a) => a.phase || 'Launch';
  for (const b of LINKS2.boards)
    for (const a of b.assets)
      if (!['Launch', 'Ends Today'].includes(phaseOf(a)))
        fail.push(`${b.campaign}/${a.format}: unknown phase ${JSON.stringify(a.phase)}`);
  const ends = LINKS2.boards.flatMap(b => b.assets.filter(a => a.phase === 'Ends Today')
    .map(a => `${b.campaign.split(' ')[0]}/${a.format}`));
  for (const want of ['SC26_0060/hero-desktop', 'SC26_0060/gt', 'SC26_0060/cb',
                      'SC26_0058/hero-desktop', 'SC26_0058/gt', 'SC26_0058/cb'])
    if (!ends.includes(want)) fail.push(`no Ends Today component linked for ${want}`);
  // Several components may serve one format and phase -- nine category tiles,
  // five emails, two social concepts are the point. What must not repeat is a
  // key: the same component listed twice would place the same frame twice.
  const keys = new Set();
  for (const b of LINKS2.boards)
    for (const a of b.assets) {
      if (keys.has(a.key)) fail.push(`${a.key.slice(0, 8)} is listed more than once`);
      keys.add(a.key);
    }
  if (keys.size < 240) fail.push(`only ${keys.size} components linked; the library holds far more`);
}

// Sends must survive a paste that loses its line breaks, which is how a brief
// asking for E1 to E7 came back with one email hero.
for (const [label, text, want] of [
  ['line breaks', 'E1: 10/20 — Launch\nE2: 10/21 — Spotlight\nE7: 10/26 — Ends Tdy', ['E1', 'E2', 'E7']],
  ['run together', 'Email E1: 10/20 — Launch TB: Free Shipping Section 1 - Hero '
    + 'E2: 10/21 — Spotlight Section 1 - Hero E7: 10/26 — Ends Tdy', ['E1', 'E2', 'E7']],
  ['dash form', 'E1 - 10/2: Launch TB: 4 Days Only E2 - 10/3: Sustain E3 - 10/4: Ends Tmr '
    + 'E4 - 10/5: Final Hrs', ['E1', 'E2', 'E3', 'E4']],
  ['none', 'Hero x2 Launch Ends Today. CPLP Tiles: Skis, Snowboards.', []],
]) {
  const got = readBrief(text).sends;
  if (got.map(s => s.id).join(',') !== want.join(','))
    fail.push(`sends/${label}: got ${got.map(s => s.id).join(',') || 'none'}, expected ${want.join(',') || 'none'}`);
  if (got.some(s => s.label.length > 40 || /\bE\d{1,2}\s*[:\-–—]/.test(s.label)))
    fail.push(`sends/${label}: a label swallowed the next send — ${JSON.stringify(got.map(s => s.label))}`);
}

// Coverage is the first rule: every campaign gets the standard deliverables
// whether or not the brief names them, including a brief that says almost
// nothing. Chasing each brief's phrasing is how a run came back with seven
// formats out of eleven.
{
  const STANDARD = ['hero-desktop', 'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16',
                    'cplp-tile', 'gt', 'cb', 'plp-badging-mock', 'pdp-badging-mock',
                    'text-link', 'email-hero', 'email-body'];
  for (const text of ['Summer sale. 20% off.', '', 'Bump. Code CHILLY20.',
                      await (await import('node:fs')).promises.readFile('test/brief-SC26_0065.txt', 'utf8')]) {
    const got = readBrief(text).formats;
    const absent = STANDARD.filter(f => !got.includes(f));
    if (absent.length)
      fail.push(`"${text.slice(0, 24)}…" did not request ${absent.join(', ')}`);
  }
}

// Parsing decides how MANY, and the standard set only guarantees that a format
// is present at all. These counts are what the briefs actually ask for.
for (const [file, cats, sends, concepts] of [
  ['test/brief-SC26_0065.txt', 9, 7, 2],
  ['test/brief-SC26_CHILLY20.txt', 9, 4, 0],
  ['test/brief-SC26_SPEND300.txt', 10, 5, 0],
]) {
  const b = readBrief(await (await import('node:fs')).promises.readFile(file, 'utf8'));
  if (b.categories.length !== cats)
    fail.push(`${file}: ${b.categories.length} categories, expected ${cats} — ${b.categories.slice(0, 3)}`);
  if (b.sends.length !== sends) fail.push(`${file}: ${b.sends.length} sends, expected ${sends}`);
  if (b.concepts.length !== concepts) fail.push(`${file}: ${b.concepts.length} concepts, expected ${concepts}`);
  // A category is a category, not a line of a brief.
  for (const c of b.categories)
    if (/%|up to|section|merch|^e\d/i.test(c)) fail.push(`${file}: "${c}" is not a category`);
}

// An email's sections are not site assets. All three briefs describe brand
// tiles and category tiles inside their sends; none of them asks for a brand
// tile as a deliverable, and reading one produced a row of identical ones.
for (const file of ['test/brief-SC26_0065.txt', 'test/brief-SC26_CHILLY20.txt',
                    'test/brief-SC26_SPEND300.txt']) {
  const b = readBrief(await (await import('node:fs')).promises.readFile(file, 'utf8'));
  for (const f of b.formats)
    if (f.startsWith('brand-'))
      fail.push(`${file}: asked for ${f}, which is only ever an email section here`);
  // And cutting the email plan must not take the site assets listed with it.
  for (const f of ['hero-desktop', 'cplp-tile', 'email-hero'])
    if (!b.formats.includes(f)) fail.push(`${file}: lost ${f} when the email plan was removed`);
  if (!b.sends.length) fail.push(`${file}: no sends after the email plan was identified`);
  // The brief numbers its own sends, so the parse is marked against them
  // rather than against a number written here. E1..Ex declared must be E1..Ex
  // read -- if it is not, an email somebody asked for will not be built.
  if (b.sendsMissing.length)
    fail.push(`${file}: declares ${b.sendsDeclared} send(s) but did not read `
      + `${b.sendsMissing.join(', ')}`);
  if (b.sendsDeclared !== b.sends.length)
    fail.push(`${file}: declares E1-E${b.sendsDeclared} but parsed ${b.sends.length}`);
  // Each send's own Design: line is what tells seven emails apart. Losing it
  // is how seven sends came out as seven copies of one board. Not every send
  // carries one -- SC26_0065's E2 lists only its sections -- so what is
  // checked is that the block under a send is being read at all, and that
  // nothing is read for a send whose block says nothing.
  const withDirection = b.sends.filter(sd => sd.design || sd.tb).length;
  if (b.sends.length && !withDirection)
    fail.push(`${file}: ${b.sends.length} send(s) and not one design direction or teaser bar `
      + 'between them — the block under each send is not being read');
}

// SC26_0065 angles its sends by hand: E1 asks for hiking imagery, E4 for fall
// camping. Those have to reach the build or every email draws from the same
// cluster.
{
  const b = readBrief(await (await import('node:fs')).promises.readFile(
    'test/brief-SC26_0065.txt', 'utf8'));
  const by = Object.fromEntries(b.sends.map(sd => [sd.id, sd.pursuit]));
  if (by.E1 !== 'hike') fail.push(`SC26_0065: E1 asks for hiking imagery, read as ${JSON.stringify(by.E1)}`);
  if (by.E4 !== 'camp') fail.push(`SC26_0065: E4 asks for fall camping, read as ${JSON.stringify(by.E4)}`);
  // A send that says 'same build as the launch' states no pursuit of its own
  // and must fall back rather than guess one.
  if (by.E6) fail.push(`SC26_0065: E6 says 'same build as the launch' and was given ${by.E6}`);
  const tb = b.sends.find(sd => sd.id === 'E7');
  if (!/ends today/i.test(tb.tb)) fail.push(`SC26_0065: E7's teaser bar read as ${JSON.stringify(tb.tb)}`);
}

// The paste path. `textContent` on the panel's field concatenates the text
// nodes with nothing between them, so the whole brief arrives as one line and
// every rule anchored to a line reads nothing: this is how a brief asking for
// seven emails and nine CPLP tiles built one of each. The panel now sends the
// rendered text alongside the markup; this is the net under that.
for (const file of ['test/brief-SC26_0065.txt', 'test/brief-SC26_CHILLY20.txt',
                    'test/brief-SC26_SPEND300.txt']) {
  const raw = await (await import('node:fs')).promises.readFile(file, 'utf8');
  const flat = readBrief(raw.replace(/\n/g, ''));
  const kept = readBrief(raw);
  // It must not read a flattened brief as a complete one...
  if (flat.sends.length && flat.sends.length < kept.sends.length
      && !flat.placeholders.some(p => /not read|line breaks/i.test(p)))
    fail.push(`${file}: a flattened paste lost sends without saying so`);
  if (!flat.sends.length && !flat.placeholders.some(p => /line breaks/i.test(p)))
    fail.push(`${file}: a flattened paste read zero sends and did not name the cause`);
  // ...and the markup path must reach the same counts as the rendered text,
  // since the panel sends both and the rules read the rendered one.
  const viaBoth = readBrief('<div>x</div>', '', raw);
  if (viaBoth.sends.length !== kept.sends.length)
    fail.push(`${file}: ${viaBoth.sends.length} sends when the text is passed as `
      + `the rendered reading, ${kept.sends.length} when it is the only argument`);
}

if (fail.length) { for (const f of fail) console.error('brief-check: ' + f); process.exit(1); }
console.log(`brief-check: ${BOARDS.length} boards embedded, ${LINKS.boards.length} linked by key `
  + `(${keys.size} components across ${linked.size} formats), ${cases.length} written briefs plus `
  + `3 real Wrike briefs read by keyword `
  + `and grounded in a board of their own type, near-empty brief still matched with `
  + `${vague.placeholders.length} placeholders`);
