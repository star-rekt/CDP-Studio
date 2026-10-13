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
import type { AiParse } from '../src/ai/types';
import { matchImage } from '../src/model/matchImage';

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
const counted: AiParse = {
  name: 'BUNDLE DEALS', type: 'bump', offer: 'Buy 3+, Save an Extra 20%',
  percent: '20', code: '', noCode: true, duration: '', pursuit: '',
  categories: [], phases: [], concepts: [], sends: [{
    id: 'E1', label: 'Launch', angle: 'launch', leadOn: '', uptoPercent: '',
    showStack: false, pursuit: '', because: 'Launch email',
    copy: { headline: 'Buy 3+ Socks, Save an Extra 20%',
      body: 'Add three eligible socks and your extra 20% applies in cart.',
      subject: 'Socks are better in threes', preview: 'Save on every sock drawer', cta: 'Shop Socks' },
  }],
  assets: ['cb', 'email-hero', 'email-body', 'text-link', 'paid-social-1x1'],
  deliverables: [
    { format: 'cb', count: 3, evidence: 'Campaign Banner x3',
      messages: ['Buy 3+ Socks, Save 20%', 'Buy 3+ Kids Items, Save 20%',
        'Buy 3+ Hats, Save 20%'] },
    { format: 'email-body', count: 3, evidence: '3x Secondaries' },
    { format: 'email-hero', count: 1, evidence: 'Email launch' },
    { format: 'text-link', count: 3, evidence: '1 text link per offer' },
    { format: 'paid-social-1x1', count: 1, evidence: 'Paid Social',
      messages: ['Trail socks'] },
  ],
};
for (const selected of TEMPLATES) {
  const template = templateById(selected.id);
  const outlook = specById(selected.id);
  assert.ok(template && outlook, `${selected.id}: missing registry or design spec`);
  const countedSheet = buildSheet('Campaign Banner x3. 3x Secondaries. 1 text link per offer.',
    selected.id, undefined, undefined, counted);
  for (const format of ['cb', 'email-body', 'text-link'])
    assert.equal(countedSheet.assets.filter(asset => asset.format === format).length, 3,
      `${selected.id}/${format}: Claude count not respected`);
  assert.deepEqual(countedSheet.assets.filter(asset => asset.format === 'cb')
    .map(asset => asset.copy.body), counted.deliverables![0].messages,
    `${selected.id}: offer text not scoped to counted banners`);
  const bannerHtml = renderToStaticMarkup(<Ctx.Provider value={preview}>
    <One asset={countedSheet.assets.find(asset => asset.format === 'cb')!}
      doc={compose(countedSheet.brief.text, sendsOf(countedSheet))}
      template={template} outlook={outlook} />
  </Ctx.Provider>);
  assert.match(bannerHtml, /Buy 3\+ Socks, Save 20%/,
    `${selected.id}: banner did not render the exact brief offer`);
  assert.doesNotMatch(bannerHtml, /Select Gear|3 Days Only/,
    `${selected.id}: banner retained unrelated template copy`);
  const emailHero = countedSheet.assets.find(asset => asset.format === 'email-hero')!;
  const emailDoc = compose(countedSheet.brief.text, sendsOf(countedSheet));
  const emailHtml = renderToStaticMarkup(<Ctx.Provider value={preview}>
    <One asset={emailHero} doc={emailDoc} template={template} outlook={outlook} />
  </Ctx.Provider>);
  assert.match(emailHtml, /Buy 3\+ Socks, Save an Extra 20%/,
    `${selected.id}: email did not render Claude's brief headline`);
  assert.doesNotMatch(emailHtml, /Summer is not done/,
    `${selected.id}: email retained old campaign copy`);
  const social = countedSheet.assets.find(asset => asset.format === 'paid-social-1x1')!;
  assert.equal(matchImage(social, [upload]), upload.file,
    `${selected.id}: matching tagged upload not selected`);
  assert.equal(matchImage(social, []), undefined,
    `${selected.id}: unmatched library image must preserve template photo`);
  const matchedHtml = renderToStaticMarkup(<Ctx.Provider value={{ ...preview, library: [upload] }}>
    <One asset={social} doc={compose(countedSheet.brief.text, sendsOf(countedSheet))}
      template={template} outlook={outlook} />
  </Ctx.Provider>);
  assert.match(matchedHtml, /data:image\/png;base64,AAAA/,
    `${selected.id}: matched photo not rendered`);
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
