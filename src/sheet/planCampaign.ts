/** Planning a campaign, start to end, in the studio: the brief's files read (Claude, cached per
 *  file), the plan asked, checked (plan.ts) and put on the sheet. Used when a campaign is created
 *  and by the Plan screen's Re-plan. */
import type { FileRead, Sheet } from './types';
import type { UserMedia } from '../model/userMedia';
import { understandFiles, askPlan } from '../ai/client';
import { readCdpBrief } from '../model/cdpBrief';
import { planOptions } from '../render/templates/cdp-campaigns/slots';
import { applyPlan, checkPlan, planAssets, planFiles } from './plan';

export async function planCampaign(sheet: Sheet, library: UserMedia[], say: (step: string) => void = () => {}): Promise<Sheet> {
  const facts = readCdpBrief(sheet.brief.text, sheet.name);
  const mine = library.filter(m => (sheet.media ?? []).includes(m.id));
  say(`Looking at the brief's ${mine.length} file${mine.length === 1 ? '' : 's'}…`);
  const products = [...facts.blocks.map(b => b.title), ...facts.skus.map(s => s.label ?? s.sku)].filter(Boolean);
  const u = mine.length ? await understandFiles(mine.map(m => ({ id: m.id, file: m.file, name: m.name })), products) : { reads: [] };
  const reads: Record<string, FileRead> = Object.fromEntries(u.reads.map(r => [r.id, r]));
  say('Planning every asset from the brief…');
  const formats = [...new Set(sheet.assets.map(a => a.format))];
  const r = await askPlan({ brief: sheet.brief.text, brand: facts.brand, assets: planAssets(sheet),
    options: Object.fromEntries(formats.map(f => [f, planOptions(f)])), files: planFiles(sheet, library, reads) });
  const plan = checkPlan(r.plan, sheet, reads, facts.brand);
  if ('failed' in u && u.failed) plan.warnings.unshift(`Some files weren't looked at: ${u.failed}`);
  return applyPlan(sheet, plan);
}
