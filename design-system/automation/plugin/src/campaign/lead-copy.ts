// Which line leads a composition, and by how much.
//
// The brief states WHICH leads (campaignSupport returns it, and Grounding
// carries it). Published work states BY HOW MUCH. Neither renderer carries a
// role map or a ratio of its own: it asks here, and the answer is assembled
// from the authored role map and the measured corpus.

import derived from "./derived-invariants.json";
import authored from "./lead-copy.json";

export type LeadPlan = {
  /** Lockup role that takes the leading line. */ lead: string;
  /** The leading line itself — the sale name, or a visible placeholder. */ leadText: string;
  /** Role the demoted offer moves to, or null when the lockup exposes none. */ support: string | null;
  /** Measured size of the supporting line as a fraction of the leading one. */ supportRatio: number;
  /** Lockup props the named-sale form needs, e.g. a suppressed EXTRA prefix. */ props: Record<string, boolean>;
  notes: string[];
};

/** Sale name over offer. The authored 1.8 is recorded as disagreeing with the
 *  corpus, so the derived range is what is read; it is a range, so its midpoint
 *  is the single number taken from it. */
export function dominance(key: string = authored.dominanceFrom): { ratio: number; source: string; n: number } {
  const block = (derived as any).offerDominanceByCampaignType[key];
  const d = block && block.derived;
  const ratio = Array.isArray(d) ? (d[0] + d[d.length - 1]) / 2 : typeof d === "number" ? d : 1;
  return { ratio, source: "corpus/" + key, n: block ? block.n ?? 0 : 0 };
}

/** null means nothing is reassigned — the offer leads, which is every bump,
 *  flash sale and spend-and-save. A lockup the role map does not name also
 *  returns null, so an unmapped lockup degrades to the offer-led form rather
 *  than refusing to render. */
export function leadPlan(leadsWith: "offer" | "sale-name", lockup: string, name: string): LeadPlan | null {
  const lead = (authored.leads as Record<string, any>)[leadsWith];
  const map = lead && lead.lockups[lockup];
  if (!map) return null;
  const notes: string[] = [];
  const leadText = name.trim() || authored.placeholder;
  if (!name.trim()) notes.push("Brief named no sale, so the leading line of " + lockup + " is placeholder text.");
  if (!map.support) notes.push(lockup + " exposes no third text role; the offer sits under the sale name on the leading line at the same size, rather than in a supporting one.");
  return { lead: map.lead, leadText, support: map.support ?? null,
    supportRatio: 1 / dominance().ratio, props: map.props ?? {}, notes };
}

/** The binding the finished lockups are given. With no plan the offer-led
 *  values pass through untouched. */
export function applyLead(values: Record<string, string | false>, plan: LeadPlan | null, offerLine: string): Record<string, string | false> {
  if (!plan) return values;
  return { ...values,
    [plan.lead]: plan.support ? plan.leadText : plan.leadText + "\n" + offerLine,
    ...(plan.support ? { [plan.support]: offerLine } : {}) };
}
