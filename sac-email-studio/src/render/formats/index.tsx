/** Formats authored against their published reference, rather than derived.
 *
 *  Deriving a layout from measured rects gives a wireframe: the right boxes in
 *  the right places with none of the decisions that make it a SAC board. The
 *  rendered references say what those decisions are, so these are built
 *  against them and the derived renderer is only the fallback for a format
 *  nobody has authored yet.
 */
import { BRAND } from '../../model/compose';
import { stack } from '../../fonts';
import { Picture } from '../../edit/Picture';
import { Editable } from '../../edit/Editable';
import { ZONE_LIST, pursuitOf } from '../../model/compose';
import type { FormatSpec } from '../../templates/registry';
import type { SheetAsset } from '../../sheet/types';
import { Grain, CodeLine, Pill, SteppedWindow, Wordmark, INK } from './parts';

const byId = new Map(ZONE_LIST.map(z => [z.id, z]));
const zoneAt = (photo: string | undefined, n: number) => {
  const base = photo && byId.get(photo);
  const pool = base ? ZONE_LIST.filter(z => pursuitOf(z.id) === pursuitOf(base.id)) : ZONE_LIST;
  const use = pool.length > 1 ? pool : ZONE_LIST;
  const at = base ? use.findIndex(z => z.id === base.id) : 0;
  return use[((at + n) % use.length + use.length) % use.length];
};

export type FormatProps = { spec: FormatSpec; asset: SheetAsset };

/* ---------------------------------------------------------------- CPLP tile
 * An accent field with grain and the category centred over it in white
 * display caps. No photograph -- the measured 'photo-bleed' belongs to a
 * different tile on the board. */
function CplpTile({ spec, asset }: FormatProps) {
  const [W, H] = spec.size;
  const label = (asset.copy.offer ?? asset.label).toUpperCase();
  const px = Math.round(H * (label.length > 16 ? 0.19 : 0.26));
  return (
    <div className="sheet" style={{ width: W, height: H, background: BRAND.orange,
      display: 'grid', placeItems: 'center' }}>
      <Grain opacity={0.22} />
      <Editable id={`${asset.id}/offer`} style={{ fontFamily: stack('Quiet Sans'), fontWeight: 800,
        fontSize: px, lineHeight: 1.04, color: BRAND.white, textAlign: 'center',
        letterSpacing: -1, zIndex: 2, maxWidth: W * 0.8 }}>{label}</Editable>
    </div>
  );
}

/* -------------------------------------------------------------- hero desktop
 * Cream with grain. Copy top-left: urgency in orange, the offer on ONE line,
 * the code line beneath at about half, then a charcoal pill. Photographs fill
 * the rest as an asymmetric collage with rounded corners. */
function HeroDesktop({ spec, asset }: FormatProps) {
  const [W, H] = spec.size;
  const c = asset.copy;
  const offer = [c.lead, c.markdown ?? c.offer].filter(Boolean).join(' ');
  const offerPx = Math.round(H * 0.105);
  const tiles = spec.elements.filter(e => /^photo/.test(e.role)).slice(0, 4);
  return (
    <div className="sheet" style={{ width: W, height: H, background: BRAND.cream }}>
      <Grain />
      {tiles.map((e, n) => (
        <Picture key={n} id={`${asset.id}/el/${n}`} zone={zoneAt(asset.media.photo, n)}
          style={{ position: 'absolute', left: `${e.rect[0] * 100}%`, top: `${e.rect[1] * 100}%`,
            width: `${e.rect[2] * 100}%`, height: `${e.rect[3] * 100}%`,
            borderRadius: 14, overflow: 'hidden', zIndex: 1 }} />
      ))}
      <div style={{ position: 'absolute', left: W * 0.035, top: H * 0.04, zIndex: 3,
                    width: W * 0.52 }}>
        {c.eyebrow && (
          <Editable id={`${asset.id}/eyebrow`} style={{ fontFamily: stack('Quiet Sans'),
            fontWeight: 800, fontSize: offerPx * 0.34, lineHeight: 1.1, letterSpacing: 3,
            color: BRAND.orange, textTransform: 'uppercase' }}>{c.eyebrow}</Editable>
        )}
        <Editable id={`${asset.id}/offer`} style={{ fontFamily: stack('Quiet Sans'),
          fontWeight: 800, fontSize: offerPx, lineHeight: 1.02, color: INK,
          letterSpacing: -2, whiteSpace: 'nowrap', margin: `${offerPx * 0.1}px 0` }}>
          {offer}
        </Editable>
        <CodeLine id={`${asset.id}/codeline`}
                  code={c.code ? `CODE ${c.code}` : (c.qualifier ?? 'NO CODE NEEDED')}
                  px={offerPx * 0.5} />
        <div style={{ marginTop: offerPx * 0.42 }}>
          <Pill id={`${asset.id}/cta`} px={offerPx * 0.38}>{c.cta ?? 'Shop Now'}</Pill>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- paid social
 * Full-bleed photograph, the stepped window outlined in green holding the
 * copy, the wordmark bottom-left, and the green keyline around the frame. */
function PaidSocial({ spec, asset }: FormatProps) {
  const [W, H] = spec.size;
  const c = asset.copy;
  // The shape spans the whole frame; the dark panel it leaves on the left is
  // roughly the first 56% of the width, and the copy lives inside that.
  const panelW = W * 0.56;
  const px = Math.round(panelW * 0.21);
  return (
    <div className="sheet" style={{ width: W, height: H, background: BRAND.ink }}>
      <Picture id={`${asset.id}/photo`}
               zone={(asset.media.photo && byId.get(asset.media.photo)) || ZONE_LIST[0]}
               style={{ position: 'absolute', inset: 0 }} />
      <SteppedWindow w={W} h={H} />
      <div style={{ position: 'absolute', left: W * 0.06, top: H * 0.25, zIndex: 3,
                    width: panelW * 0.86 }}>
        {c.eyebrow && (
          <Editable id={`${asset.id}/eyebrow`} style={{ fontFamily: stack('Quiet Sans'),
            fontWeight: 800, fontSize: px * 0.36, lineHeight: 1.1, letterSpacing: 3,
            color: BRAND.green, textTransform: 'uppercase' }}>{c.eyebrow}</Editable>
        )}
        {/* the board sets EXTRA over the number, not on one line */}
        {c.lead && (
          <Editable id={`${asset.id}/lead`} style={{ fontFamily: stack('Quiet Sans'),
            fontWeight: 800, fontSize: px, lineHeight: 0.98, color: BRAND.white,
            letterSpacing: -2 }}>{c.lead}</Editable>
        )}
        <Editable id={`${asset.id}/offer`} style={{ fontFamily: stack('Quiet Sans'),
          fontWeight: 800, fontSize: px, lineHeight: 0.98, color: BRAND.white,
          letterSpacing: -2, marginBottom: px * 0.12 }}>{c.markdown ?? c.offer ?? ''}</Editable>
        <CodeLine id={`${asset.id}/codeline`}
                  code={c.code ? `CODE ${c.code}` : (c.qualifier ?? 'NO CODE NEEDED')}
                  px={px * 0.44} color={BRAND.white} />
        <div style={{ marginTop: px * 0.36 }}>
          <Pill id={`${asset.id}/cta`} px={px * 0.34}>{c.cta ?? 'Shop Now'}</Pill>
        </div>
      </div>
      <div style={{ position: 'absolute', left: W * 0.055, bottom: H * 0.045, zIndex: 3 }}>
        <Wordmark w={W * 0.19} onDark />
      </div>
    </div>
  );
}

/** Which formats are authored. Anything absent falls through to the derived
 *  renderer, and the panel says which it got. */
export const AUTHORED: Record<string, (p: FormatProps) => JSX.Element> = {
  'cplp-tile': CplpTile,
  'hero-desktop': HeroDesktop,
  'paid-social-1x1': PaidSocial,
  'paid-social-4x5': PaidSocial,
  'paid-social-9x16': PaidSocial,
};
