import PROMOTION_COPY from './promotion-copy.json';

/** The promotion types the renderer can build.
 *
 *  The dissected reference corpus covers bumps, flash sales and named sales,
 *  so the brief parser accepts all three. Each carries the structural rule that
 *  distinguishes it, because the difference is not cosmetic: on a bump the offer
 *  leads, on a named sale the sale name leads, and a flash sale leads with the
 *  offer but carries the sale name close behind.
 */
export type CampaignKind = 'bump' | 'flash-sale' | 'named-sale' | 'spend-save';

// The authored slot list is the authority, not one type's template block, so a
// slot only some promotions need stays declarable.
export type CopySlot = keyof typeof PROMOTION_COPY.slots;

/** Promotion phrasing, resolved from the authored templates in
 *  promotion-copy.json. The planner used to hold the bump wording as literals,
 *  which wrote "Extra 25% Off" over a named sale and "Extra SPEND $100 SAVE $25
 *  Off" over a Spend & Save. The phrasing is a design decision, so it is data.
 *
 *  An unlisted type, or a listed type missing a slot, borrows the declared
 *  fallback rather than returning nothing: a new campaignType degrades to bump
 *  wording instead of rendering an empty headline. */
export function promotionCopy(
  type: CampaignKind | undefined, slot: CopySlot, values: Record<string, string>,
): string {
  const types = PROMOTION_COPY.types as Record<string, {
    templates: Record<string, string>; templatesWithCode?: Record<string, string>;
  }>;
  const fallback = types[PROMOTION_COPY.fallbackType].templates;
  const entry = type ? types[type] : undefined;
  // A code the brief supplied has to reach the shopper even where the lockup
  // carries none: the affiliate link and the ad are where it gets redeemed.
  // Dropping it there deletes the discount, so the alternate wording is
  // authored per type rather than assembled here.
  const withCode = values.code?.trim() ? entry?.templatesWithCode?.[slot] : undefined;
  const template = withCode ?? entry?.templates[slot] ?? fallback[slot] ?? '';
  // An unsupplied value leaves its own placeholder visible, so a reviewer can
  // see which field the brief did not carry.
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/** The hero support line a closing-phase send carries when the brief wrote none
 *  of its own. Keyed by phase rather than by slot because the sentence is about
 *  the window closing, not about the promotion.
 *
 *  The planner held the three phases as literals and concatenated the coupon into
 *  the Final one, so a promotion that expects no code rendered the sentence with a
 *  doubled space and no object. The no-code wording is authored, so the sentence
 *  reads whole instead of being assembled around a hole. A phase this does not
 *  recognise answers nothing and leaves the caller's own copy standing. */
export function phaseSupportCopy(phase: string, values: Record<string, string>): string {
  const key = /final/i.test(phase) ? 'final'
    : /tomorrow|tmr/i.test(phase) ? 'tomorrow'
    : /today|tdy/i.test(phase) ? 'today' : '';
  const entry = key
    ? (PROMOTION_COPY.phaseSupport as Record<string, { text: string; withCode?: string }>)[key]
    : undefined;
  if (!entry) return '';
  const template = (values.code?.trim() && entry.withCode) || entry.text;
  return template.replace(/\{(\w+)\}/g, (whole, k: string) => values[k] ?? whole);
}

export type Support = {
  /** Removed: there is no longer an unsupported promotion type. Every return
   *  path classifies the brief and, where the offer cannot be set in the lockup,
   *  carries a placeholderOffer instead of refusing. The flag was always true
   *  and three branches tested it. */
  kind: string;
  /** The dissection type to ground against, when supported. */
  campaignType?: CampaignKind;
  /** Whether the sale name or the offer carries the composition. */
  leadsWith?: 'offer' | 'sale-name';
  /** Whether a coupon code is expected in the artwork. */
  expectsCode?: boolean;
  /** Set when the offer cannot be set in the lockup as written, so the artwork
   *  carries a visible placeholder for a designer to replace. */
  placeholderOffer?: { reason: string; shows: string };
  message: string;
};

const KINDS: Array<{
  test: RegExp; kind: string; campaignType: CampaignKind;
  leadsWith: 'offer' | 'sale-name'; expectsCode: boolean;
}> = [
  // Order matters: "Labor Day Weekend Flash Sale" is a flash sale, not a named
  // sale, so the flash test runs first.
  { test: /\bflash\s*sale\b/i, kind: 'Flash Sale', campaignType: 'flash-sale',
    leadsWith: 'offer', expectsCode: false },
  { test: /\bbump\b/i, kind: 'Bump', campaignType: 'bump',
    leadsWith: 'offer', expectsCode: true },
  // A named sale is identified by a holiday or an event in the sale type, since
  // "Memorial Day Sale" and "LDS Campaign" share no single keyword.
  { test: /\b(memorial|labor|labour|presidents?|independence|columbus|veterans?|thanksgiving|black\s*friday|cyber\s*monday|christmas|boxing|new\s*year|anniversary|lds|holiday)\b/i,
    kind: 'Named Sale', campaignType: 'named-sale', leadsWith: 'sale-name', expectsCode: false },
  { test: /\bsale\b/i, kind: 'Named Sale', campaignType: 'named-sale',
    leadsWith: 'sale-name', expectsCode: false },
];

/** Classify the primary promotion, not a discount mentioned in a later email. */
export function campaignSupport(brief: string): Support {
  const clean = brief.replace(/\*\*/g, '').replace(/^\s*#{1,6}\s*/gm, '').replace(/\r/g, '');
  const declared = clean.match(/^\s*Sale Type\s*(?::[ \t]*(.+)|\n\s*([^\n]+))/im);
  const candidate = (declared?.[1] ?? declared?.[2] ?? '').trim();
  // A field label on the next line means Sale Type was left blank.
  const saleType = /^(Offer|Code|Dates|Categories|Brands|Sale Name|Site Assets)\s*:?$/i.test(candidate) ? '' : candidate;

  // Spend & Save asks for a dollar threshold and a dollar saving, which the
  // offer lockup expresses as a percentage and so cannot set as written. That
  // is a reason for a placeholder, not a reason to refuse: a board with visible
  // placeholder copy is reviewable and tells the author what to supply, while
  // an error wastes the whole run.
  // Briefs write the pair either way round: "Spend $100, Save $25" and "Save $25
  // when you spend $100" are one promotion. The reverse form allows no dollar
  // figure between the two amounts, so the gap cannot swallow an unrelated price.
  const forward = clean.match(/spend\s*\$\s*(\d[\d,.]*)\s*[,—–-]?\s*save\s*\$\s*(\d[\d,.]*)/i);
  const reverse = forward ? null : clean.match(/\bsave\s*\$\s*(\d[\d,.]*)[^.\n$]*?\bspend\s*\$\s*(\d[\d,.]*)/i);
  const spend = /spend\s*(?:&|and|\/)\s*save/i.test(saleType) || !!forward || !!reverse;
  const amount = (v: string) => v.replace(/[.,]+$/, '');
  if (spend) {
    const pair = forward ? [forward[1], forward[2]] : reverse ? [reverse[2], reverse[1]] : null;
    const shows = pair ? `SPEND $${amount(pair[0])} SAVE $${amount(pair[1])}` : 'SPEND $TK SAVE $TK';
    return { kind: 'Spend & Save', campaignType: 'spend-save',
      leadsWith: 'offer', expectsCode: true,
      placeholderOffer: {
        reason: 'The offer lockup sets a percentage, so a spend threshold and a dollar saving cannot be set in it.',
        shows },
      message: `Spend & Save: the offer is built as a placeholder reading "${shows}". Replace it with artwork set for a dollar amount, or confirm the lockup should carry it.` };
  }

  // A dollar-off offer hits the same wall: the lockup sets a percentage, so the
  // amount becomes placeholder copy. The promotion type is untouched -- a
  // dollar-off bump is still a bump -- so this only annotates the offer.
  // Read it from the declared Offer only, and only when that line carries no
  // percentage, so "Extra 20% off orders over $200" is still a plain bump.
  const offerField = (clean.match(/^\s*Offer\s*(?::[ \t]*(.+)|\n\s*([^\n]+))/im) || []);
  const offerLine = (offerField[1] ?? offerField[2] ?? '').trim();
  // "$50 off orders over $200" and "Save $50 on orders over $200" are the same
  // offer; the second names the saving before the amount.
  const dollarOff = /\d\s*%/.test(offerLine) ? null
    : offerLine.match(/\$\s*(\d[\d,.]*)\s*(?:off|discount)\b/i) || offerLine.match(/\bsave\s*\$\s*(\d[\d,.]*)/i);
  const minimum = dollarOff ? offerLine.match(/(?:over|above|orders?\s+of|min(?:imum)?(?:\s+of)?)\s*\$\s*(\d[\d,.]*)/i) : null;
  const dollarOffer = dollarOff ? {
    reason: 'The offer lockup sets a percentage, so a dollar-off amount cannot be set in it.',
    shows: `$${amount(dollarOff[1])} OFF${minimum ? ` $${amount(minimum[1])}+` : ''}`,
  } : undefined;
  const dollarMessage = dollarOffer
    ? `Dollar-off offer: the offer is built as a placeholder reading "${dollarOffer.shows}". Replace it with artwork set for a dollar amount, or confirm the lockup should carry it.`
    : '';

  // Look in the declared Sale Type first, then the sale name, then the brief.
  const saleName = (clean.match(/^\s*Sale Name\s*(?::[ \t]*(.+)|\n\s*([^\n]+))/im) || []);
  const nameText = (saleName[1] ?? saleName[2] ?? '').trim();
  // The field labels themselves contain "Sale", so scanning the raw body made
  // every brief with a blank Sale Type look like a named sale.
  const body = clean.slice(0, 1600)
    .replace(/^\s*Sale\s+(?:Type|Name)\s*:?.*$/gim, '')
    .replace(/\bSale\s+(?:Type|Name)\b/gi, '');
  for (const source of [saleType, nameText, body]) {
    if (!source) continue;
    const hit = KINDS.find(k => k.test.test(source));
    if (hit) return { kind: hit.kind, campaignType: hit.campaignType,
      leadsWith: hit.leadsWith, expectsCode: hit.expectsCode,
      ...(dollarOffer ? { placeholderOffer: dollarOffer } : {}), message: dollarMessage };
  }

  // Nothing identified it. A percentage offer with a code is a bump by default,
  // and saying so beats refusing to build.
  return { kind: 'Bump', campaignType: 'bump',
    leadsWith: 'offer', expectsCode: true,
    ...(dollarOffer ? { placeholderOffer: dollarOffer } : {}),
    message: ['No promotion type named in the brief; built as a Bump. Add a Sale Type line to change this.', dollarMessage].filter(Boolean).join(' ') };
}
