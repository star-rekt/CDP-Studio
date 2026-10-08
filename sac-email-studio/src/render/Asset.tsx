/** Any asset type, drawn from its measured geometry.
 *
 *  The reference boards speak a small, closed vocabulary -- five element
 *  roles, three grounds, three alignments, two tones, two registers -- so one
 *  component can draw all sixteen formats rather than sixteen components each
 *  inventing their own numbers. Everything here comes off the FormatSpec; the
 *  only thing this file decides is how a role is painted.
 *
 *    ground    photo-bleed | texture | accent-field
 *    elements  photo-tile | photo-bleed | texture | plate | accent-field
 *
 *  Rects are fractions, so the same spec holds at any render size.
 *
 *  email-hero and email-body do NOT come through here -- they have a bespoke
 *  renderer built against Blake's references, which is better than anything
 *  this could derive, and it stays.
 */
import { BRAND, type as ts } from '../model/compose';
import { stack } from '../fonts';
import { ZONE_LIST, pursuitOf } from '../model/compose';
import type { FormatSpec, Element, Rect } from '../templates/registry';
import type { SheetAsset } from '../sheet/types';
import { Picture } from '../edit/Picture';
import { Editable } from '../edit/Editable';
import { AUTHORED, AUTHORED_BY_TEMPLATE } from './formats';

const byId = new Map(ZONE_LIST.map(z => [z.id, z]));

/** The nth photograph of the same cluster as the asset's own. */
function tileZone(photo: string | undefined, n: number): string {
  const base = photo && byId.get(photo);
  if (!base) return ZONE_LIST[n % ZONE_LIST.length].id;
  if (n === 0) return base.id;
  const pool = ZONE_LIST.filter(z => pursuitOf(z.id) === pursuitOf(base.id));
  const use = pool.length > 1 ? pool : ZONE_LIST;
  return use[(use.findIndex(z => z.id === base.id) + n + use.length) % use.length].id;
}

const pc = (r: Rect) => ({
  left: `${r[0] * 100}%`, top: `${r[1] * 100}%`,
  width: `${r[2] * 100}%`, height: `${r[3] * 100}%`,
});

/** Cap height is a fraction of FRAME height; a face's cap is roughly 0.7 of
 *  its em, so the type size is the cap divided back out.
 *
 *  Where the board never recorded a usable cap height, the fallback sizes off
 *  the COPY BLOCK rather than the frame -- a tall thin block on a badging mock
 *  and a wide shallow one on a banner want very different type, and a fraction
 *  of frame height gives both the same. */
const fromCap = (capHeight: number | undefined, frameH: number, blockH: number) =>
  capHeight
    ? Math.max(9, Math.round((capHeight * frameH) / 0.7))
    : Math.max(11, Math.round(blockH * 0.34));

const toneOf = (spec: FormatSpec) =>
  spec.copy?.toneHex ?? (spec.copy?.tone === 'cream' ? BRAND.cream : BRAND.ink);

/** Does the copy block sit on top of photography?
 *
 *  A measured tone of 'ink' was recorded against whatever that asset's copy
 *  actually sat on. Dropped onto a format whose photograph covers 94% of the
 *  frame it is unreadable, so the block gets the scrim the boards use for
 *  exactly this -- that is what the 'plate' role is. */
function overPhoto(spec: FormatSpec): boolean {
  const r = spec.copy?.rect;
  if (!r) return false;
  if (spec.ground.role === 'photo-bleed') return true;
  const area = r[2] * r[3];
  for (const e of spec.elements) {
    if (!/^photo/.test(e.role)) continue;
    const ox = Math.max(0, Math.min(r[0] + r[2], e.rect[0] + e.rect[2]) - Math.max(r[0], e.rect[0]));
    const oy = Math.max(0, Math.min(r[1] + r[3], e.rect[1] + e.rect[3]) - Math.max(r[1], e.rect[1]));
    if (area > 0 && (ox * oy) / area > 0.35) return true;
  }
  return false;
}

/** Display type scaled so the whole stack fits the block it was given.
 *
 *  capHeight describes ONE line. Setting a lead and an offer both from it put
 *  1.6x the block's height of type into a 1080 square and cut 'OFF' off the
 *  bottom edge. Lines are estimated from the block's width rather than
 *  measured -- a bold display face runs about 0.54em per character -- which is
 *  close enough to decide a scale and costs no layout pass. */
function fitStack(lines: { text: string; rel: number }[], px: number,
                  blockW: number, blockH: number): number {
  const linesAt = (t: string, size: number) =>
    Math.max(1, Math.ceil((t.length * size * 0.54) / Math.max(1, blockW)));
  const total = (size: number) => lines.reduce((h, l) =>
    h + linesAt(l.text, size * l.rel) * size * l.rel * 0.98, 0);
  let size = px;
  for (let i = 0; i < 24 && total(size) > blockH; i++) size = Math.round(size * 0.92);
  return Math.max(10, size);
}

function Layer({ el, id, zone }: { el: Element; id: string; zone?: string }) {
  const base: React.CSSProperties = {
    position: 'absolute', ...pc(el.rect), borderRadius: el.radius ?? 0,
  };
  if (el.role === 'photo-tile' || el.role === 'photo-bleed') {
    const z = (zone && byId.get(zone)) || ZONE_LIST[0];
    return <Picture id={id} zone={z} style={{ ...base, overflow: 'hidden' }} />;
  }
  if (el.role === 'accent-field')
    return <div style={{ ...base, background: BRAND.orange }} />;
  if (el.role === 'plate')
    return <div style={{ ...base, background: BRAND.ink, opacity: 0.55 }} />;
  // texture: the cream paper the boards sit on
  return <div style={{ ...base, background: BRAND.cream }} />;
}

export function AssetView({ spec, asset, templateId }: {
  spec: FormatSpec; asset: SheetAsset; templateId: string;
}) {
  // Authored for THIS template first -- the bump board and the flash board
  // draw a hero completely differently -- then the format-wide one, then the
  // geometry-derived fallback.
  const Authored = AUTHORED_BY_TEMPLATE[templateId]?.[asset.format] ?? AUTHORED[asset.format];
  if (Authored) return <Authored spec={spec} asset={asset} />;
  return <Derived spec={spec} asset={asset} />;
}

function Derived({ spec, asset }: { spec: FormatSpec; asset: SheetAsset }) {
  const [W, H] = spec.size;
  const c = asset.copy;
  const accent = spec.accent?.hue ?? BRAND.orange;
  const align = (spec.copy?.align === 'centre' ? 'center'
               : spec.copy?.align === 'right' ? 'right' : 'left') as 'left' | 'center' | 'right';
  const display = spec.copy?.register !== 'sentence';
  const blockH = (spec.copy?.rect[3] ?? 0.3) * H;
  const blockW = (spec.copy?.rect[2] ?? 0.6) * W;
  const scrim = overPhoto(spec);
  const rawPx = fromCap(spec.copy?.capHeight, H, blockH);
  // Everything the display stack has to hold, so it can be sized to fit it.
  const stack_ = [
    ...(c.lead ? [{ text: c.lead, rel: 0.62 }] : []),
    ...((c.markdown ?? c.offer) ? [{ text: (c.markdown ?? c.offer)!, rel: 1 }] : []),
  ];
  const offerPx = display && stack_.length
    ? fitStack(stack_, rawPx, blockW, blockH * 0.78)
    : rawPx;
  const small = Math.max(10, Math.round(offerPx * 0.22));
  const d = ts('Display/XL'), b = ts('Body/Email');

  const groundIsPhoto = spec.ground.role === 'photo-bleed';
  // Over a scrim the recorded tone does not apply -- it was measured against
  // whatever that asset's copy actually sat on.
  const tone = scrim ? BRAND.white : toneOf(spec);

  return (
    <div className="sheet" style={{ width: W, height: H,
      background: groundIsPhoto ? BRAND.ink
                : spec.ground.role === 'accent-field' ? accent
                : (spec.ground.fill ?? BRAND.cream) }}>

      {groundIsPhoto && (
        <Picture id={`${asset.id}/ground`} zone={(asset.media.photo && byId.get(asset.media.photo)) || ZONE_LIST[0]}
                 style={{ position: 'absolute', inset: 0 }} />
      )}

      {/* Each photo tile gets its own picture. Passing one id to all of them
          drew the same photograph four times in a collage, which is not a
          collage. The spread is by index through the pursuit's cluster, the
          same rule the rest of the studio uses. */}
      {spec.elements.map((el, n) => (
        <Layer key={n} el={el} id={`${asset.id}/el/${n}`}
               zone={/^photo/.test(el.role) ? tileZone(asset.media.photo, n) : undefined} />
      ))}

      {spec.copy && scrim && (
        <div style={{ position: 'absolute',
          left: `${(spec.copy.rect[0] - 0.025) * 100}%`, top: `${(spec.copy.rect[1] - 0.02) * 100}%`,
          width: `${(spec.copy.rect[2] + 0.05) * 100}%`, height: `${(spec.copy.rect[3] + 0.04) * 100}%`,
          background: 'linear-gradient(180deg,#00000000,#0000003D 18%,#00000052 82%,#00000000)',
          zIndex: 2, pointerEvents: 'none' }} />
      )}

      {spec.copy && (
        <div style={{ position: 'absolute', ...pc(spec.copy.rect), textAlign: align,
                      display: 'flex', flexDirection: 'column', zIndex: 3,
                      justifyContent: display ? 'flex-start' : 'center',
                      alignItems: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start' }}>
          {c.eyebrow && (
            <Editable id={`${asset.id}/eyebrow`} style={{ fontFamily: stack('Quiet Sans'),
              fontWeight: 700, fontSize: small, lineHeight: 1.1, letterSpacing: 1,
              color: accent, textTransform: 'uppercase' }}>{c.eyebrow}</Editable>
          )}
          {display ? (
            <>
              {c.lead && (
                <Editable id={`${asset.id}/lead`} style={{ fontFamily: stack(d.family),
                  fontWeight: 800, fontSize: Math.round(offerPx * 0.62), lineHeight: 0.95,
                  color: tone, letterSpacing: -1 }}>{c.lead}</Editable>
              )}
              {(c.markdown ?? c.offer) && (
                <Editable id={`${asset.id}/offer`} style={{ fontFamily: stack(d.family),
                  fontWeight: 800, fontSize: offerPx, lineHeight: 0.95, color: tone,
                  letterSpacing: -1 }}>{(c.markdown ?? c.offer)!}</Editable>
              )}
            </>
          ) : (
            c.body && (
              <Editable id={`${asset.id}/body`} style={{ fontFamily: stack(b.family),
                fontWeight: 400, fontSize: Math.max(12, Math.round(H * 0.035)),
                lineHeight: 1.45, color: tone }}>{c.body}</Editable>
            )
          )}
          {c.qualifier && (
            <Editable id={`${asset.id}/qualifier`} style={{ fontFamily: stack(b.family),
              fontWeight: 400, fontSize: small, lineHeight: 1.3, color: tone,
              marginTop: Math.round(small * 0.4), opacity: .9 }}>{c.qualifier}</Editable>
          )}
          {c.cta && (
            <Editable id={`${asset.id}/cta`} style={{ fontFamily: stack('Sofia Pro'),
              fontWeight: 700, fontSize: small, lineHeight: 1, color: BRAND.white,
              background: accent, borderRadius: 999, padding: `${small * 0.5}px ${small * 1.3}px`,
              marginTop: Math.round(small * 0.6), display: 'inline-block',
              alignSelf: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
            }}>{c.cta}</Editable>
          )}
        </div>
      )}

      {!spec.copy && (
        <div style={{ position: 'absolute', left: 12, bottom: 10, zIndex: 4,
          fontFamily: stack('Sofia Pro'), fontSize: 12, color: '#00000077' }}>
          no measured copy rect — placed as the board has it
        </div>
      )}
    </div>
  );
}
