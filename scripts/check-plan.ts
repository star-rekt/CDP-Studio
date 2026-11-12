/** The render plan's check (src/sheet/plan.ts): Claude's plan is never trusted as it comes.
 *  Invented words are dropped, a picture of the wrong kind is refused, finished creative is never
 *  placed, a product shot gets its clear band under the copy, and the plan replaces the build's copy. */
import assert from 'node:assert/strict';
import { checkPlan, applyPlan, fromBrief } from '../src/sheet/plan.ts';
import type { Sheet, FileRead } from '../src/sheet/types.ts';

const brief = 'Hero headline: "For Every Turn." Slide 2: "Soul 102 - Pure Soul, Every Turn." Button copy: Discover Rossignol’s new range.';
const sheet = { id: 't', v: 10, name: 't', createdAt: '', updatedAt: '', templateId: 'cdp_campaigns', brief: { text: brief },
  assets: [
    { id: 'email-body/e1/base', format: 'email-body', label: 'Email', size: [1200, 1800], scope: {}, variant: 'design-2', copy: {}, media: {}, because: '' },
    { id: 'paid-social-story/c1/base', format: 'paid-social-story', label: 'Story', size: [1080, 1920], scope: {}, variant: 'base', copy: {}, media: {}, because: '' },
  ],
  edits: { text: { 'email-body/e1/base/soul-102': 'old build copy', 'other/x': 'kept' }, paint: {}, move: {}, size: {}, pic: {} },
} as unknown as Sheet;
const files: Record<string, FileRead> = {
  life: { id: 'life', kind: 'lifestyle' }, ski: { id: 'ski', kind: 'product', product: 'Soul 102' },
  done: { id: 'done', kind: 'finished', about: 'an old email section' }, logo: { id: 'logo', kind: 'logo', tone: 'white' },
};
const plan = checkPlan({ assets: {
  'email-body/e1/base': { design: 'design-6', pictures: { 'primary-hero/primary-hero/photo': 'life', 'sku-6/photo': 'ski', 'sku-8/photo': 'done', 'brand/0': 'life' },
    texts: { 'soul-102': 'Soul 102', 'for-every-turn': 'For Every Turn.', 'vizion': 'Unstoppable Vizion power' } },
  'paid-social-story/c1/base': { design: 'layout-4', pictures: { 'product/photo': 'ski', 'brand/0': 'logo' }, texts: { headline: 'Soul 102 - Pure Soul, Every Turn.', cta: 'Shop Now' } },
} }, sheet, files, 'Rossignol');

const email = plan.assets['email-body/e1/base'], story = plan.assets['paid-social-story/c1/base'];
assert.equal(email.design, 'design-6');
assert.deepEqual(Object.keys(email.pictures).sort(), ['primary-hero/primary-hero/photo', 'sku-6/photo'], 'finished creative and a non-logo in a logo slot are refused');
assert.ok(plan.warnings.some(w => /finished creative/.test(w)) && plan.warnings.some(w => /brand\/0 wants logo/.test(w)));
assert.deepEqual(email.texts, { 'soul-102': 'Soul 102', 'for-every-turn': 'For Every Turn.' }, 'invented words are dropped');
assert.ok(plan.warnings.some(w => /Unstoppable Vizion power/.test(w)));
assert.ok(email.clear?.['sku-6/photo'], 'a product shot gets its clear band under the copy');
assert.deepEqual(story.texts, { headline: 'Soul 102 - Pure Soul, Every Turn.', cta: 'Shop Now' });
assert.ok(fromBrief('Discover Rossignol\'s new range', brief), 'quotes and a closing full stop are evened out');
assert.ok(!fromBrief('Grip, float, go', brief));

const applied = applyPlan(sheet, plan);
assert.equal(applied.assets[0].variant, 'design-6');
assert.deepEqual(applied.edits.text, { 'other/x': 'kept' }, "the build's copy goes where the plan writes words");
console.log('Render plan: invented copy dropped, wrong kinds refused, finished creative never placed, product bands, copy replaced');
