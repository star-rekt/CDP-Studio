/** Runs the built panel against a stub DOM and clicks every button.
 *
 *  The panel is the one part of this plugin that no type check used to see, and
 *  three separate changes shipped that silently did nothing: a name that was
 *  never declared threw a ReferenceError inside a click handler, the handler
 *  died, and the button looked fine and did nothing. ui.ts is now TypeScript,
 *  which catches the declaration; this catches everything that only shows up
 *  when the thing is actually clicked.
 */
import { readFileSync } from 'node:fs';

const html = readFileSync('dist/ui.html', 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('ui-check: no script in dist/ui.html'); process.exit(1); }

const sent = [];
const mk = (tag) => ({ tag, children: [], style: {}, value: '', checked: false,
  attrs: {}, contentEditable: 'inherit',
  setAttribute(k, v) { this.attrs[k] = v }, getAttribute(k) { return this.attrs[k] },
  classList: { add() {} },
  set textContent(v) { this._t = v }, get textContent() { return this._t },
  set className(v) { this._c = v }, get className() { return this._c },
  set innerHTML(v) { this._h = v; this.children = [] }, get innerHTML() { return this._h || '' },
  // The brief field is read through both of these and they are not
  // interchangeable: innerText keeps the line breaks the rendered text has,
  // textContent does not. The panel used to read textContent.
  set innerText(v) { this._i = v }, get innerText() { return this._i },
  append(...k) { this.children.push(...k) }, prepend(...k) { this.children.unshift(...k) },
  appendChild(k) { this.children.push(k) }, onclick: null, onchange: null });
const win = { onmessage: null };
const root = mk('div');
const doc = { getElementById: () => root, createElement: (t) => mk(t) };

try {
  new Function('document', 'window', 'parent', 'createImageBitmap', 'Blob', m[1])(
    doc, win, { postMessage: (x) => sent.push(x) }, () => {}, function () {});
} catch (e) {
  console.error('ui-check: the panel threw on load —', e.message);
  process.exit(1);
}

const all = [];
(function walk(n) { all.push(n); (n.children || []).forEach(walk); })(root);

// The paste path, which is where a brief asking for seven emails became one.
// The field is a contenteditable; a pasted brief has markup (Wrike bolds every
// label) AND line breaks, and the rules need both. Reading one or the other
// loses whichever is not read, so the panel must send both.
{
  const field = all.find(n => n.contentEditable === 'true');
  if (!field) { console.error('ui-check: no brief field on the brief screen'); process.exit(1); }
  field.innerHTML = '<b>CPLP Tiles:</b><div>E1: 10/20 \u2014 Launch</div><div>E2: 10/21 \u2014 Sustain</div>';
  field.innerText = "CPLP Tiles:\nE1: 10/20 \u2014 Launch\nE2: 10/21 \u2014 Sustain";
  field.textContent = 'CPLP Tiles:E1: 10/20 \u2014 LaunchE2: 10/21 \u2014 Sustain';
  const build = all.find(n => n.tag === 'button' && /^Build from this brief$/.test(n.textContent));
  if (!build) { console.error('ui-check: no Build button'); process.exit(1); }
  sent.length = 0;
  build.onclick();
  const bm = sent.length && sent[sent.length - 1].pluginMessage;
  const bad = [];
  if (!bm || bm.type !== 'build') bad.push('Build sent ' + JSON.stringify(bm));
  else {
    if (!/<b>/i.test(bm.text || '')) bad.push('the markup was not sent, so the bold labels are lost');
    if (!/\n/.test(bm.plain || '')) bad.push('the rendered text was not sent with its line breaks, '
      + 'so every list rule reads one line');
    if ((bm.plain || '').split('\n').length < 3) bad.push('the rendered text arrived as '
      + `${(bm.plain || '').split('\n').length} line(s), expected 3`);
  }
  if (bad.length) { for (const b of bad) console.error('ui-check: ' + b); process.exit(1); }
}
const buttons = all.filter(n => n.tag === 'button' && typeof n.onclick === 'function');
if (!buttons.length) { console.error('ui-check: the panel rendered no buttons'); process.exit(1); }

const broken = [];
for (const b of buttons) {
  try { b.onclick(); } catch (e) { broken.push(`${b.textContent}: ${e.message}`); }
}
if (broken.length) {
  console.error('ui-check: ' + broken.length + ' button(s) threw when clicked');
  for (const x of broken) console.error('  ' + x);
  process.exit(1);
}
// The home screen is one of three. Drive the scan screen too: its controls are
// built from data the plugin sends, and a control that is rendered but never
// read sends a rebuild with the field missing -- which looks exactly like a
// working panel.
if (typeof win.onmessage !== 'function') {
  console.error('ui-check: the panel never registered a message handler'); process.exit(1);
}
const PURSUIT = 'hike';
win.onmessage({ data: { pluginMessage: {
  type: 'scanned', page: 'TEST', pursuits: [{ id: PURSUIT, label: 'Hike', count: 6 }],
  found: [{ id: '1:1', name: 'frame', type: 'FRAME', w: 1080, h: 1080, nodes: 12 }],
} } });

const after = [];
(function walk(n) { after.push(n); (n.children || []).forEach(walk); })(root);
const sel = after.find(n => n.tag === 'select');
if (!sel) { console.error('ui-check: the scan screen rendered no pursuit control'); process.exit(1); }
const opts = sel.children.map(o => o.value);
if (!opts.includes('') || !opts.includes(PURSUIT)) {
  console.error(`ui-check: pursuit control offers ${JSON.stringify(opts)}, wanted '' and '${PURSUIT}'`);
  process.exit(1);
}
sel.value = PURSUIT;

const rebuild = after.find(n => n.tag === 'button' && /Rebuild/.test(n.textContent || ''));
if (!rebuild) { console.error('ui-check: no Rebuild button on the scan screen'); process.exit(1); }
sent.length = 0;
try { rebuild.onclick(); } catch (e) {
  console.error('ui-check: Rebuild threw —', e.message); process.exit(1);
}
const msg = sent.length && sent[sent.length - 1].pluginMessage;
if (!msg || msg.type !== 'rebuild') {
  console.error('ui-check: Rebuild sent ' + JSON.stringify(msg)); process.exit(1);
}
if (msg.pursuit !== PURSUIT) {
  console.error(`ui-check: Rebuild sent pursuit ${JSON.stringify(msg.pursuit)}, `
    + `but the control was set to '${PURSUIT}' — the panel is not reading it`);
  process.exit(1);
}
if (!(msg.ids || []).length) { console.error('ui-check: Rebuild sent no ids'); process.exit(1); }

// The brief screen is the third. It renders entirely from data the plugin
// sends, so a field renamed on one side and not the other throws here.
win.onmessage({ data: { pluginMessage: {
  type: 'briefRead',
  brief: { type: 'flash-sale', offer: 'UP TO 70% OFF', code: '', duration: '3 DAYS ONLY',
           phases: ['Launch'], formats: ['hero-desktop'], placeholders: ['duration — assumed'] },
  match: { campaign: 'SC26_0021 Flash Sale Apr 4', fileKey: 'x', boardType: 'flash-sale',
           assets: 42, score: 160, why: 'nearest board, carrying 1 of 1 format(s) asked for.',
           missing: ['gt'], runnersUp: [{ campaign: 'SC26_0047', score: 150 }],
           formats: ['hero-desktop', 'cplp-tile'] },
} } });
const briefScreen = [];
(function walk(n) { briefScreen.push(n); (n.children || []).forEach(walk); })(root);
if (!briefScreen.some(n => /SC26_0021/.test(n.textContent || '')))
  { console.error('ui-check: the brief screen did not render the matched board'); process.exit(1); }
if (!briefScreen.some(n => /duration/.test(n.textContent || '')))
  { console.error('ui-check: the brief screen did not render the placeholders'); process.exit(1); }

console.log(`ui-check: ${buttons.length} home button(s) clicked; brief screen rendered; scan screen offers `
  + `${opts.length} pursuit option(s) and rebuild carries pursuit='${msg.pursuit}', `
  + `${msg.ids.length} id(s)`);
