/* SAC native Figma Plugin API module. Uses the variant-grid pattern from
 * figma-generate-library/scripts/createComponentWithVariants.js, adapted to
 * clone a property-wired base and preserve a transparent artwork component. */
const OFFER_AMOUNT_NAME = 'SC/v1/Offer/Amount';
const OFFER_AMOUNT_AXES = { Size: ['L', 'XL'], Tone: ['Ink', 'Cream'] };

async function offerAmountContext(figma) {
  const variables = await figma.variables.getLocalVariablesAsync();
  const styles = await figma.getLocalTextStylesAsync();
  const variable = name => {
    const v = variables.find(v => v.name === name && v.variableCollectionId === 'VariableCollectionId:157:3');
    if (!v) throw Error('Missing SAC semantic variable: ' + name);
    return v;
  };
  const style = name => {
    const s = styles.find(s => s.name === 'SAC v1/' + name);
    if (!s) throw Error('Missing SAC text style: ' + name);
    return s;
  };
  for (const name of ['Display/L', 'Display/XL', 'Documentation/Title', 'Documentation/Body', 'Documentation/Label']) {
    await figma.loadFontAsync(style(name).fontName);
  }
  // Resolve all dependencies before making document changes.
  ['text/ink', 'text/cream', 'surface/ink', 'surface/cream', 'spacing/0', 'spacing/16', 'spacing/24', 'spacing/32', 'spacing/48', 'corner/0'].forEach(variable);
  const paint = name => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', variable(name));
  function layout(node, { direction = 'HORIZONTAL', padding = 0, gap = 0 } = {}) {
    node.layoutMode = direction;
    node.primaryAxisSizingMode = 'AUTO'; node.counterAxisSizingMode = 'AUTO';
    node.fills = []; node.strokes = []; node.clipsContent = false;
    for (const field of ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight']) node.setBoundVariable(field, variable('spacing/' + padding));
    node.setBoundVariable('itemSpacing', variable('spacing/' + gap));
    for (const field of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) node.setBoundVariable(field, variable('corner/0'));
    return node;
  }
  async function text(name, content, styleName, tone = 'Ink') {
    const node = figma.createText(); node.name = name;
    await node.setTextStyleIdAsync(style(styleName).id);
    node.characters = content; node.textAutoResize = 'WIDTH_AND_HEIGHT';
    node.fills = [paint('text/' + tone.toLowerCase())];
    return node;
  }
  return { figma, variable, style, paint, layout, text };
}

async function createOfferAmountMasters(ctx, page) {
  const { figma, layout, text, style, paint } = ctx;
  const existing = page.findOne(n => n.type === 'COMPONENT_SET' && n.name === OFFER_AMOUNT_NAME);
  if (existing) return existing;
  const base = layout(figma.createComponent());
  base.counterAxisAlignItems = 'BASELINE';
  const valueKey = base.addComponentProperty('Value', 'TEXT', '20');
  const unitKey = base.addComponentProperty('Unit', 'TEXT', '%');
  const showUnitKey = base.addComponentProperty('Show unit', 'BOOLEAN', true);
  const value = await text('Value', '20', 'Display/L');
  const unit = await text('Unit', '%', 'Display/L');
  base.appendChild(value); base.appendChild(unit);
  value.componentPropertyReferences = { characters: valueKey };
  unit.componentPropertyReferences = { characters: unitKey, visible: showUnitKey };
  const variants = [];
  for (const Size of OFFER_AMOUNT_AXES.Size) for (const Tone of OFFER_AMOUNT_AXES.Tone) {
    const c = variants.length ? base.clone() : base;
    c.name = `Size=${Size}, Tone=${Tone}`;
    for (const t of c.children) {
      await t.setTextStyleIdAsync(style('Display/' + Size).id);
      t.fills = [paint('text/' + Tone.toLowerCase())];
      t.textAutoResize = 'WIDTH_AND_HEIGHT';
    }
    page.appendChild(c); variants.push(c);
  }
  const set = figma.combineAsVariants(variants, page);
  set.name = OFFER_AMOUNT_NAME; set.fills = []; set.strokes = [];
  set.description = 'Editable offer value and suffix unit. Transparent, horizontal baseline alignment, content-hugging. Value and Unit are independent TEXT properties; Show unit controls visibility. L/XL use linked SAC Quiet Sans styles; Ink/Cream use semantic color variables. Use inside an Offer Lockup. Draft v0.1; inline grammar only; currency prefixes and multi-line units require another reviewed composition.';
  // Canvas specimen positioning is documentation geometry, not artwork spacing.
  variants.forEach((c, i) => { c.x = 32 + (i % 2) * 420; c.y = 32 + Math.floor(i / 2) * 200; });
  set.resizeWithoutConstraints(840, 420); set.x = 1500; set.y = 320;
  return set;
}

/** Actual instance API intended for a later Code Connect mapping. */
async function createOfferAmountInstance(ctx, componentSet, options = {}) {
  const p = { value: '20', unit: '%', showUnit: true, size: 'L', tone: 'Ink', ...options };
  if (!OFFER_AMOUNT_AXES.Size.includes(p.size) || !OFFER_AMOUNT_AXES.Tone.includes(p.tone)) throw Error('Unsupported Offer Amount size or tone');
  if (typeof p.value !== 'string' || !p.value.trim() || /[\r\n]/.test(p.value)) throw Error('Value must be non-empty, single-line text');
  if (typeof p.unit !== 'string' || /[\r\n]/.test(p.unit) || typeof p.showUnit !== 'boolean') throw Error('Unit must be single-line text and showUnit must be boolean');
  if (componentSet.type !== 'COMPONENT_SET' || componentSet.name !== OFFER_AMOUNT_NAME) throw Error('Expected SAC Offer Amount component set');
  const master = componentSet.children.find(c => c.variantProperties.Size === p.size && c.variantProperties.Tone === p.tone);
  if (!master) throw Error('Required Offer Amount variant is missing');
  await ctx.figma.loadFontAsync(ctx.style('Display/' + p.size).fontName);
  const keys = Object.keys(componentSet.componentPropertyDefinitions);
  const key = label => { const k = keys.find(k => k.split('#')[0] === label); if (!k) throw Error('Missing property: ' + label); return k; };
  const props = { [key('Value')]: p.value, [key('Unit')]: p.unit, [key('Show unit')]: p.showUnit };
  const instance = master.createInstance(); instance.setProperties(props);
  return instance;
}

async function buildOfferAmountReview(ctx, page, set) {
  const { figma, layout, text, paint } = ctx;
  const existing = page.findOne(n => n.name === 'Offer Amount / Review');
  if (existing) return existing;
  const board = layout(figma.createFrame(), { direction: 'VERTICAL', padding: 48, gap: 24 });
  board.name = 'Offer Amount / Review'; board.x = 80; board.y = 80;
  board.fills = [paint('surface/cream')];
  async function paragraph(content, styleName = 'Documentation/Body') {
    const n = await text(content.slice(0, 55), content, styleName);
    n.resize(1184, 1); n.textAutoResize = 'HEIGHT'; board.appendChild(n);
    n.layoutSizingHorizontal = 'FIXED'; n.layoutSizingVertical = 'HUG'; return n;
  }
  await paragraph('SAC DESIGN SYSTEM / COMPONENT 01 / DRAFT v0.1', 'Documentation/Label');
  await paragraph('Offer Amount', 'Documentation/Title');
  await paragraph('One component. Two editable text layers. Four variants. The offer number and its unit can change independently while preserving SAC typography and alignment.');
  async function specimenRow(size) {
    const row = layout(figma.createFrame(), { gap: 24 }); row.name = size + ' / Ink and Cream'; board.appendChild(row);
    for (const tone of ['Ink', 'Cream']) {
      const card = layout(figma.createFrame(), { direction: 'VERTICAL', padding: 32, gap: 16 });
      card.name = size + ' / ' + tone; card.fills = [paint(tone === 'Ink' ? 'surface/cream' : 'surface/ink')];
      card.resize(580, 200); card.counterAxisSizingMode = 'FIXED'; row.appendChild(card);
      card.appendChild(await text('Variant label', 'Size ' + size + ' · ' + tone, 'Documentation/Label', tone));
      card.appendChild(await createOfferAmountInstance(ctx, set, { size, tone }));
    }
  }
  await specimenRow('L'); await specimenRow('XL');
  await paragraph('Property checks', 'Documentation/Label');
  const examples = layout(figma.createFrame(), { gap: 32 }); examples.name = 'Property change specimens'; board.appendChild(examples);
  for (const example of [
    { label: 'Value = 12.5', value: '12.5' },
    { label: 'Value = 100 · Unit = pts', value: '100', unit: 'pts' },
    { label: 'Value = 5 · Show unit = false', value: '5', showUnit: false }
  ]) {
    const cell = layout(figma.createFrame(), { direction: 'VERTICAL', gap: 16 }); cell.name = example.label;
    examples.appendChild(cell); cell.appendChild(await text('Test label', example.label, 'Documentation/Label'));
    const { label, ...props } = example; cell.appendChild(await createOfferAmountInstance(ctx, set, props));
  }
  await paragraph('Contract: Value (text), Unit (text), Show unit (boolean), Size (L / XL), Tone (Ink / Cream). Transparent background. Baseline alignment. Width hugs content. No campaign-specific wording is baked into the master.');
  await paragraph('Grounding: CHILLY20 bold numeric offer + SAC foundation type and color styles. The component structure is a proposed reusable abstraction. Code Connect publishing and parent lockup compositions are later steps.');
  figma.viewport.scrollAndZoomIntoView([board]);
  return board;
}

if (typeof module !== 'undefined') module.exports = { offerAmountContext, createOfferAmountMasters, createOfferAmountInstance, buildOfferAmountReview };
