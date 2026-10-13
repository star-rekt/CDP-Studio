import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildSheet, sendsOf } from '../src/sheet/build';
import { compose } from '../src/model/compose';
import { TEMPLATES, templateById } from '../src/templates/registry';
import { specById } from '../src/templates/spec';
import { One } from '../src/render/One';
import { Ctx, EMPTY, type Api } from '../src/edit/store';
import { LibraryPanel } from '../src/edit/Media';
import { PositionRow } from '../src/edit/Controls';
import type { UserMedia } from '../src/model/userMedia';

const preview: Api = {
  edits: EMPTY, mode: 'preview', selected: null, library: [],
  select: () => {}, setText: () => {}, nudge: () => {}, resize: () => {},
  setPic: () => {}, setPaint: () => {}, reset: () => {}, resetAll: () => {},
  addLibrary: async () => { throw new Error('preview is read only'); },
  retagLibrary: async () => {}, removeLibrary: async () => {},
  addGraphic: () => '', removeGraphic: () => {},
};

assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'),
  /<title>SAC Studio<\/title>/);
assert.match(readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8'),
  /<strong>SAC Studio<\/strong>/);

const brief = 'Launch: Extra 20% off select outdoor gear. Email x1. Paid Social x1. Campaign Banner x1.';
const upload: UserMedia = {
  id: 'user-00000000-0000-4000-8000-000000000000', kind: 'photo',
  name: 'Trail socks', file: 'data:image/png;base64,AAAA', vector: false,
  tags: ['trail', 'socks'], userAdded: true, addedAt: '2026-10-13T00:00:00Z',
};
for (const selected of TEMPLATES) {
  const template = templateById(selected.id);
  const outlook = specById(selected.id);
  assert.ok(template && outlook, `${selected.id}: missing registry or design spec`);
  const sheet = buildSheet(brief, selected.id, 'Three-board smoke test', undefined,
    undefined, { formats: template.formats.map(format => format.format) });
  const doc = compose(sheet.brief.text, sendsOf(sheet));
  const rendered = new Set<string>();
  for (const asset of sheet.assets) {
    const html = renderToStaticMarkup(
      <Ctx.Provider value={preview}>
        <One asset={asset} doc={doc} template={template} outlook={outlook} />
      </Ctx.Provider>);
    assert.ok(html.length > 50, `${selected.id}/${asset.format}: empty render`);
    rendered.add(asset.format);
  }
  for (const format of template.formats)
    assert.ok(rendered.has(format.format), `${selected.id}/${format.format}: not rendered`);
  const libraryHtml = renderToStaticMarkup(
    <Ctx.Provider value={{ ...preview, library: [upload] }}>
      <LibraryPanel selected={null} assets={sheet.assets.slice(0, 1).map(asset =>
        ({ id: asset.id, label: asset.label, size: asset.size }))} />
    </Ctx.Provider>);
  assert.match(libraryHtml, /Trail socks/);
  assert.match(libraryHtml, /trail, socks/);
  assert.equal((libraryHtml.match(/Remove upload/g) ?? []).length, 1,
    `${selected.id}: only user-added media may be removed`);
  assert.match(libraryHtml, /Add to/,
    `${selected.id}: library cannot add a graphic to the board`);
  const first = sheet.assets[0];
  const withGraphic = renderToStaticMarkup(
    <Ctx.Provider value={{ ...preview, edits: { ...EMPTY, graphics: {
      [first.id]: [{ id: 'test-graphic', src: '/graphics/bolt.svg', name: 'Bolt',
        left: 40, top: 40, width: 120, height: 120 }],
    } } }}>
      <One asset={first} doc={doc} template={template} outlook={outlook} />
    </Ctx.Provider>);
  assert.match(withGraphic, /\/graphics\/bolt\.svg/,
    `${selected.id}: added graphic is not rendered`);
  assert.match(withGraphic, /test-graphic\/mark/,
    `${selected.id}: added graphic is not an editable media slot`);
  const firstText = withGraphic.match(/class="ed[^"]*" data-id="([^"]+)"/)?.[1];
  assert.ok(firstText, `${selected.id}: no editable type to position`);
  const moved = { ...preview, edits: { ...EMPTY, move: {
    [firstText]: { dx: 17, dy: 23 },
  } } };
  const movedHtml = renderToStaticMarkup(<Ctx.Provider value={moved}>
    <One asset={first} doc={doc} template={template} outlook={outlook} />
  </Ctx.Provider>);
  assert.match(movedHtml, /translate\(17px, 23px\)/,
    `${selected.id}: text offset was not applied inside the component`);
  const controls = renderToStaticMarkup(<Ctx.Provider value={moved}>
    <PositionRow id={firstText} />
  </Ctx.Provider>);
  assert.match(controls, /X offset \(px\)/);
  assert.match(controls, /Y offset \(px\)/);
  console.log(`${selected.id}: ${rendered.size} formats rendered`);
}
