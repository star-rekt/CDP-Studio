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
const mk = (tag) => ({ tag, children: [], style: {}, classList: { add() {} },
  set textContent(v) { this._t = v }, get textContent() { return this._t },
  set className(v) { this._c = v }, get className() { return this._c },
  set innerHTML(v) { this.children = [] }, get innerHTML() { return '' },
  append(...k) { this.children.push(...k) }, prepend(...k) { this.children.unshift(...k) },
  appendChild(k) { this.children.push(k) }, onclick: null, onchange: null });
const root = mk('div');
const doc = { getElementById: () => root, createElement: (t) => mk(t) };

try {
  new Function('document', 'window', 'parent', 'createImageBitmap', 'Blob', m[1])(
    doc, { onmessage: null }, { postMessage: (x) => sent.push(x) }, () => {}, function () {});
} catch (e) {
  console.error('ui-check: the panel threw on load —', e.message);
  process.exit(1);
}

const all = [];
(function walk(n) { all.push(n); (n.children || []).forEach(walk); })(root);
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
console.log(`ui-check: ${buttons.length} button(s) clicked, ${sent.length} message(s) sent — ` +
  sent.map(x => x.pluginMessage.type).join(', '));
