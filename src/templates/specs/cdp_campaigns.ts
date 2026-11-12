/** CDP Campaigns — Backcountry brand campaigns: emails, landing pages, PLP
 *  cards, stories and feed ads, several designs of each from five CDP boards
 *  (Picture Organic, Rossignol, Patagonia, POC, Cardiff).
 *
 *  Compiled by the template lab (template-lab/, outside the repo, with
 *  cdp-formats.json naming each frame's format): every frame drawn from its
 *  board (FigmaLayers), the parts a designer edits as slots. The frames live
 *  in src/render/templates/cdp-campaigns/ (designs.ts lists them); notes in
 *  docs/templates/cdp-campaigns.md. Dev only for now.
 *
 *  Formats the boards have no frame for borrow Bump 2's vocabulary, as Named
 *  Sale's do.
 */
import type { TemplateSpec } from '../schema';
import { CLASS_OF } from '../schema';
import { DESIGNS } from '../../render/templates/cdp-campaigns/designs';
import bump2 from './sc26_bump2';

const spec: TemplateSpec = {
  id: 'cdp_campaigns', name: 'CDP Campaigns', type: 'cdp',
  groundedIn: 'BC26_0377 CDP Picture Winter is better shared',
  figma: { fileKey: 'DsjO8k1F6V8TlVRlTOPYpp', nodeId: '1:5327' },
  why: 'A brand campaign: five CDP boards compiled whole, several designs per '
     + 'asset type, so a CDP brief picks designs, not a redraw.',
  accent: bump2.accent,
  classes: bump2.classes,
  formats: bump2.formats,
  // The boards' own deliverables, at the size of their first design.
  // (Not the section sources: an email takes those as sections, they're no asset of their own.)
  own: [...new Set(DESIGNS.map(d => d.format))].filter(f => !(f in CLASS_OF) && f !== 'email-section')
    .map(format => ({ format, size: DESIGNS.find(d => d.format === format)!.size.map(Math.round) as [number, number] }))
    // The homepage card: coded (HpCard.tsx), at the board's 2x1 card frame size.
    .concat([{ format: 'hp-card', size: [2628, 1314] }, { format: 'brand-billboard', size: [1440, 480] },
      { format: 'secondary-email', size: [1200, 665] },
      // The brand page's modules (Cplp.tsx), at ContentStack's sizes.
      { format: 'cplp-callout', size: [1400, 700] }, { format: 'cplp-callout-mobile', size: [360, 568] },
      { format: 'cplp-card', size: [1440, 480] }, { format: 'brand-logo', size: [320, 150] }]),
};

export default spec;
