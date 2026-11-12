/** The brand page's shared content ids (Cplp.tsx draws them, edit/feed.ts finds their plan):
 *  `cplp/<scope>/<module>/<slot>`, module one of billboard, callout-N, card-N, page. */
// The scope only ("all", a category): a second callout's id has no phase in it, the first's does.
export const cplpRoot = (assetId: string) => `cplp/${assetId.split('/')[1] ?? 'all'}`;
export const cplpIndex = (assetId: string) => Number(/\/v(\d+)(?:\/|$)/.exec(assetId)?.[1] ?? 1);
/** The module an asset is, from its id (whose first segment is its format). */
export const cplpModule = (assetId: string) => {
  const format = assetId.split('/')[0];
  return format === 'brand-billboard' ? 'billboard' : /^cplp-callout/.test(format) ? `callout-${cplpIndex(assetId)}`
    : format === 'cplp-card' ? `card-${cplpIndex(assetId)}` : /^lp-/.test(format) ? 'page' : undefined;
};
export const CPLP_FORMATS = new Set(['brand-billboard', 'cplp-callout', 'cplp-callout-mobile', 'cplp-card', 'brand-logo']);
