/** Product pictures from the Backcountry catalogue, by SKU.
 *
 *  The site's image server answers without a login at
 *  content.backcountry.com/images/items/1200/<first 3>/<style>/<colour>.jpg;
 *  1200 px is its largest size, and product pages turn scripts away, so this is
 *  the one way in. A SKU is STYLE-COLOUR-SIZE (ROSZ8HR-ONECOL-S180); a style
 *  alone (POCZ1RB) is tried as ONECOL. A vendor's own code (RAPMR03) looks
 *  the same and simply isn't there: those come back as missing, for Merch to
 *  turn into Backcountry SKUs. */
import { storeFile } from './gif/files.ts';
import type { Stored } from './media.ts';

export type Wanted = { sku: string; label?: string };

const parts = (sku: string) => {
  const [style, colour] = sku.trim().toUpperCase().split('-');
  return /^[A-Z]{3}[A-Z0-9]{4}$/.test(style ?? '') ? { style, colour: colour && /^[A-Z0-9]{2,10}$/.test(colour) ? colour : undefined } : null;
};

async function picture(style: string, colour: string): Promise<Buffer | null> {
  const r = await fetch(`https://content.backcountry.com/images/items/1200/${style.slice(0, 3)}/${style}/${colour}.jpg`,
    { headers: { 'user-agent': 'Mozilla/5.0 (CDP Studio)' } }).catch(() => null);
  if (!r?.ok || !/image\//.test(r.headers.get('content-type') ?? '')) return null;
  return Buffer.from(await r.arrayBuffer());
}

/** Each SKU's picture into the store, or why not. */
export async function fetchProducts(wanted: Wanted[], brand: string, campaign: string) {
  const found: Stored[] = [], missing: { sku: string; why: string }[] = [];
  const seen = new Set<string>();
  for (const { sku, label } of wanted.slice(0, 200)) {
    const p = parts(sku);
    if (!p) { missing.push({ sku, why: 'not a Backcountry style code' }); continue; }
    const colour = p.colour ?? 'ONECOL', key = `${p.style}-${colour}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const bytes = await picture(p.style, colour);
    if (!bytes) {
      missing.push({ sku, why: p.colour ? 'not in the catalogue (a vendor code, or a colour not on the site yet)'
        : 'no colour given, and none under ONECOL: add the colour code (STYLE-COLOUR)' });
      continue;
    }
    found.push({ kind: 'product', name: label ? `${label} (${key})` : key, file: storeFile(bytes).src,
      tags: [brand, campaign, 'sku', p.style.toLowerCase(), colour.toLowerCase(), 'from:catalogue'].filter(Boolean) });
  }
  return { found, missing };
}
