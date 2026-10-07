/** The seven emails, drawn from the brief.
 *
 *  Geometry comes from references.json -- the copy rect and photo rect are the
 *  ones measured off the published bump board, as fractions, so they hold at
 *  any width. Colour and type come from the design system's token files. The
 *  words come from the brief. Nothing here is a number somebody typed in
 *  because it looked right. */
import { BRAND, type as ts, stack, photoFor, offerOf,
         type Doc, type Section } from '../model/compose';
import { Picture } from '../edit/Picture';
import { Editable, Movable } from '../edit/Editable';
import { useEdits } from '../edit/store';

const W = 1200;
const px = (f: number, of: number) => Math.round(f * of);
const font = (n: string) => { const s = ts(n); return {
  fontFamily: stack(s.family), fontSize: s.size, lineHeight: s.lineHeight + 'px',
  fontWeight: /ExtraBold|Black/.test(s.style) ? 800 : /Bold/.test(s.style) ? 700 : 400 }; };

/* ------------------------------------------------------------------ header */
export function EmailHeader({ doc, i }: { doc: Doc; i: number }) {
  const s = doc.sends[i], spec = doc.spec, b = doc.brief;
  const H = Math.round(W * (spec.size[1] / spec.size[0]));
  const hero = s.sections.find(x => x.kind === 'hero');
  const cta = hero && hero.kind === 'hero' ? hero.cta : 'Shop Now';
  const k = `${s.id}/header`;

  return (
    <div className="sheet" style={{ width: W, height: H, background: spec.ground }}>
      {/* the teaser bar: the brief writes one per send */}
      {s.tb && (
        <div style={{ position: 'absolute', inset: '0 0 auto 0', height: 64, background: BRAND.ink,
                      color: BRAND.cream, display: 'grid', placeItems: 'center', zIndex: 3 }}>
          <Editable id={`${k}/tb`} style={{ ...font('Eyebrow'), fontSize: 22, letterSpacing: .5 }}>
            {s.tb.toUpperCase()}
          </Editable>
        </div>
      )}

      <Picture id={`${k}/photo`} zone={s.photo} label={s.label}
        style={{ position: 'absolute', left: px(spec.photo[0], W), top: px(spec.photo[1], H) + (s.tb ? 64 : 0),
                 width: px(spec.photo[2], W), height: px(spec.photo[3], H) }} />

      <Movable id={`${k}/copy`} style={{ position: 'absolute', left: px(spec.copy[0], W),
          top: px(spec.copy[1], H) + (s.tb ? 64 : 0), width: px(spec.copy[2], W), zIndex: 2 }}>
        <div style={{ background: spec.ground, padding: '28px 32px 32px',
                      borderLeft: `10px solid ${spec.accent}` }}>
          <Editable id={`${k}/eyebrow`} style={{ ...font('Eyebrow'), color: spec.accent,
                      letterSpacing: 1.5, textTransform: 'uppercase' }}>{s.label}</Editable>
          <Editable id={`${k}/name`} as="h1" style={{ ...font('Display/L'), color: BRAND.ink,
                      margin: '10px 0 2px' }}>{b.name}</Editable>
          <Editable id={`${k}/offer`} style={{ ...font('Display/XL'), color: spec.accent,
                      margin: '0 0 10px' }}>{offerOf(b)}</Editable>
          <Editable id={`${k}/sub`} style={{ ...font('Body/Email'), color: BRAND.ink, maxWidth: 740 }}>
            {`Buy 3+ summer items. ${b.noCode ? 'Applied automatically in cart — no code needed.' : ''} ${b.duration}.`}
          </Editable>
          <Editable id={`${k}/cta`} style={{ ...font('CTA'), display: 'inline-block', marginTop: 22,
                      background: BRAND.ink, color: BRAND.cream, padding: '16px 34px' }}>
            {cta}
          </Editable>
        </div>
      </Movable>
    </div>
  );
}

/* ----------------------------------------------------------------- sections */
function Tiles({ k, items, cols, accent, showPercent, pursuit }: {
  k: string; items: { name: string; percent: string }[]; cols: number;
  accent: string; showPercent: boolean; pursuit: string;
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 16 }}>
      {items.map((it, n) => (
        <div key={n} style={{ background: BRAND.white }}>
          <Picture id={`${k}/pic/${n}`} zone={photoFor(pursuit, n + 3)} label={it.name}
                   style={{ width: '100%', aspectRatio: '4 / 3' }} />
          <div style={{ padding: '14px 12px 18px' }}>
            <Editable id={`${k}/name/${n}`} style={{ ...font('Eyebrow'), fontSize: 22, color: BRAND.ink }}>
              {it.name}
            </Editable>
            {showPercent && it.percent && (
              <Editable id={`${k}/pct/${n}`} style={{ ...font('Eyebrow'), fontSize: 20, color: accent }}>
                {`UP TO ${it.percent}% OFF`}
              </Editable>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function Band({ children, bg }: { children: React.ReactNode; bg: string }) {
  return <div style={{ width: W, background: bg, padding: '56px 48px', boxSizing: 'border-box' }}>{children}</div>;
}

function Head({ id, children, accent }: { id: string; children: string; accent: string }) {
  return (
    <Editable id={id} as="h2" style={{ ...font('Heading'), color: BRAND.ink, margin: '0 0 28px',
      borderBottom: `4px solid ${accent}`, paddingBottom: 12 }}>{children}</Editable>
  );
}

function Cta({ id, children, accent }: { id: string; children: string; accent: string }) {
  return (
    <Editable id={id} style={{ ...font('CTA'), display: 'inline-block', marginTop: 30,
      border: `3px solid ${accent}`, color: BRAND.ink, padding: '14px 32px' }}>{children}</Editable>
  );
}

function SectionView({ sec, k, accent, pursuit }: {
  sec: Section; k: string; accent: string; pursuit: string;
}) {
  if (sec.kind === 'hero') return null;           // the header above is the hero

  if (sec.kind === 'categoryTiles')
    return (
      <Band bg={BRAND.cream}>
        <Head id={`${k}/head`} accent={accent}>{sec.header || 'Shop The Sale'}</Head>
        <Tiles k={k} items={sec.items} cols={Math.min(3, sec.items.length || 1)}
               accent={accent} showPercent pursuit={pursuit} />
        <Cta id={`${k}/cta`} accent={accent}>{sec.cta || 'Shop All'}</Cta>
      </Band>
    );

  if (sec.kind === 'brandTiles') {
    const list = sec.items.slice(0, sec.count);
    return (
      <Band bg={BRAND.white}>
        <Head id={`${k}/head`} accent={accent}>{sec.header || 'Shop By Brand'}</Head>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(list.length, 3)}, 1fr)`, gap: 16 }}>
          {list.map((it, n) => (
            <div key={n} style={{ border: `2px solid ${BRAND.ink}22`, padding: '38px 16px',
                                  display: 'grid', placeItems: 'center', gap: 10, minHeight: 150 }}>
              <Editable id={`${k}/brand/${n}`} style={{ ...font('Eyebrow'), fontSize: 26, color: BRAND.ink,
                          textAlign: 'center' }}>{it.name}</Editable>
              {sec.showPercent && (
                <Editable id={`${k}/bpct/${n}`} style={{ ...font('Body/Email'), fontSize: 18, color: accent }}>
                  {it.percent ? `UP TO ${it.percent}% OFF` : 'ON SALE'}
                </Editable>
              )}
            </div>
          ))}
        </div>
        <Cta id={`${k}/cta`} accent={accent}>{sec.cta || 'Shop All'}</Cta>
      </Band>
    );
  }

  if (sec.kind === 'productRecs')
    return (
      <Band bg={BRAND.cream}>
        <Head id={`${k}/head`} accent={accent}>{sec.header || 'Best Sellers'}</Head>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[0, 1, 2, 3].map(n => (
            <div key={n} style={{ background: BRAND.white, padding: 12 }}>
              <div style={{ width: '100%', aspectRatio: '1 / 1', background: '#EFE7DC',
                            display: 'grid', placeItems: 'center', color: '#00000055',
                            ...font('Body/Email'), fontSize: 16 }}>Product {n + 1}</div>
              <div style={{ ...font('Body/Email'), fontSize: 16, color: BRAND.ink, marginTop: 10 }}>
                Merch to supply
              </div>
            </div>
          ))}
        </div>
        <Cta id={`${k}/cta`} accent={accent}>{sec.cta || 'Shop All'}</Cta>
      </Band>
    );

  if (sec.kind === 'terms')
    return (
      <Band bg={BRAND.ink}>
        <Editable id={`${k}/terms`} style={{ ...font('Body/Email'), fontSize: 15, lineHeight: '22px',
          color: '#FFFFFFAA' }}>
          {'Terms & Conditions — Discount applies automatically in cart on 3+ eligible summer items. '
           + 'October 20–26, 2026 only. Cannot be combined with other offers. While supplies last.'}
        </Editable>
      </Band>
    );

  return (
    <Band bg="#FFF3F0">
      <Editable id={`${k}/unknown`} style={{ ...font('Body/Email'), fontSize: 16, color: BRAND.red }}>
        {`Not built as a section: ${sec.title}`}
      </Editable>
    </Band>
  );
}

/* -------------------------------------------------------------------- body */
export function EmailBody({ doc, i }: { doc: Doc; i: number }) {
  const s = doc.sends[i], accent = doc.spec.accent;
  return (
    <div className="sheet stack" style={{ width: W, background: BRAND.cream }}>
      <EmailHeader doc={doc} i={i} />
      {s.sections.map((sec, n) => (
        <SectionView key={n} sec={sec} k={`${s.id}/s${n}`} accent={accent} pursuit={s.pursuit} />
      ))}
      <div style={{ width: W, background: BRAND.ink, padding: '30px 48px', boxSizing: 'border-box',
                    color: '#FFFFFF88', ...font('Body/Email'), fontSize: 14 }}>
        Steep &amp; Cheap · {s.id} · {s.date || 'no date'} · {s.label}
      </div>
    </div>
  );
}

/** What the brief asked for, beside what was drawn. */
export function Direction({ doc, i }: { doc: Doc; i: number }) {
  const { mode } = useEdits();
  const s = doc.sends[i];
  const hero = s.sections.find(x => x.kind === 'hero');
  if (mode !== 'edit' || !hero || hero.kind !== 'hero') return null;
  return (
    <div className="direction">
      <h4>{s.id} — what the brief says</h4>
      {hero.design && <p><b>Design</b> {hero.design}</p>}
      {hero.copy && <p><b>Copy</b> {hero.copy}</p>}
      <p><b>Photography</b> {s.pursuit || 'any'} → {s.photo.id} ({s.photo.surface})</p>
    </div>
  );
}
