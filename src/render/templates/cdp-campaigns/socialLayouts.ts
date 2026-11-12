/** CDP's social layouts and formats (Social.tsx draws them), apart from the drawing so the
 *  pickers (variants.ts) can list them without loading the editor. */
export const SOCIAL_FORMATS = new Set(['paid-social-story', 'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16']);

export const SOCIAL_LAYOUTS = [
  { id: 'layout-1', name: 'Full-bleed photo, caption, link' },
  { id: 'layout-2', name: 'Framed photo' },
  { id: 'layout-3', name: 'Headline over a photo' },
  { id: 'layout-4', name: 'Product on a light photo' },
  { id: 'layout-5', name: 'Product on torn paper' },
] as const;

/** The brand page's module layouts (Cplp.tsx). */
export const CPLP_LAYOUTS = [
  { id: 'cplp-right', name: 'Brand page · Card Hero, image right' },
  { id: 'cplp-left', name: 'Brand page · Card Hero, image left' },
  { id: 'cplp-billboard', name: 'Brand page · Brand Billboard' },
] as const;
