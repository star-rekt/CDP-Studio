/** The seven emails, drawn the way Blake's reference emails draw them.
 *
 *  Read off two references in the design-system file rather than inferred:
 *
 *    284:6172  SAC Email Basic Layout   the shell -- metadata block, nav,
 *                                       orange teaser bar, hero, body and its
 *                                       charcoal pill, orange section bands,
 *                                       the 2x2 product grid, footer
 *    290:6620  Email Hero               the hero -- a cropped marquee of the
 *                                       urgency line, the orange ticket with a
 *                                       hole punched out of its corner, and
 *                                       the brand strip along the bottom
 *
 *  The ticket is solid orange. It read as rose in the plugin's output because
 *  a photograph was being swapped into it, which is the bug fixed in 54370c6.
 */
import { BRAND, type as ts, stack, photoFor, offerOf,
         type Doc, type Section } from '../model/compose';
import { Picture } from '../edit/Picture';
import { Editable, Movable } from '../edit/Editable';
import { useEdits } from '../edit/store';

const W = 1200;
const GUT = 64;
const ORANGE = BRAND.orange;          // #F14222 — the teaser bar, the bands, the ticket
const GREEN = BRAND.green;            // #79AC41 — 'Shop All' in the nav, and only there
const CHAR = '#2B2B2B';               // the pill
const PAPER = '#F2F0ED';

const font = (n: string, over: Partial<React.CSSProperties> = {}) => {
  const s = ts(n);
  return { fontFamily: stack(s.family), fontSize: s.size, lineHeight: s.lineHeight + 'px',
    fontWeight: /ExtraBold|Black/.test(s.style) ? 800 : /Bold/.test(s.style) ? 700 : 400,
    ...over } as React.CSSProperties;
};

/** The reference uses one button: a charcoal pill with white bold type. */
const Pill = ({ id, children, size = 1 }: { id: string; children: string; size?: number }) => (
  <Editable id={id} style={font('CTA', { fontSize: 30 * size, lineHeight: 'normal',
    display: 'inline-block', color: BRAND.white, background: CHAR,
    padding: `${18 * size}px ${52 * size}px`, borderRadius: 999 })}>{children}</Editable>
);

/* ------------------------------------------------------------- the shell */
function Metadata({ s, name }: { s: Doc['sends'][number]; name: string }) {
  const row = (label: string, id: string, v: string) => (
    <div style={{ marginBottom: 14 }}>
      <div style={font('Documentation/Heading', { fontSize: 24, color: BRAND.ink })}>{label}</div>
      <Editable id={id} style={font('Documentation/Body', { fontSize: 20, color: BRAND.ink })}>{v}</Editable>
    </div>
  );
  return (
    <div style={{ width: W, background: BRAND.white, padding: `30px ${GUT}px 22px`,
                  boxSizing: 'border-box', textAlign: 'left' }}>
      {row('Sender Name', `${s.id}/sender`, 'Steep & Cheap')}
      {row('Subject Line', `${s.id}/subject`, `${name} — ${s.label}`)}
      {row('Preview', `${s.id}/preview`, s.tb || `${s.label}. Shop now.`)}
    </div>
  );
}

const Nav = () => (
  <div style={{ width: W, background: BRAND.white, padding: `18px ${GUT}px 22px`,
                boxSizing: 'border-box', display: 'flex', alignItems: 'center',
                justifyContent: 'space-between' }}>
    <div style={{ textAlign: 'left' }}>
      <div style={font('Display/L', { fontSize: 30, lineHeight: '32px', color: BRAND.ink })}>
        steep<span style={{ color: GREEN }}>&amp;</span>cheap
      </div>
      <div style={font('Documentation/Label', { fontSize: 12, color: BRAND.ink, opacity: .75 })}>
        powered by <b>Backcountry</b>
      </div>
    </div>
    <div style={{ display: 'flex', gap: 38, ...font('Documentation/Heading', { fontSize: 19 }) }}>
      {['Men', 'Women', 'New Arrivals'].map(n => <span key={n} style={{ color: BRAND.ink }}>{n}</span>)}
      <span style={{ color: GREEN }}>Shop All</span>
    </div>
  </div>
);

/** The orange teaser bar. The brief writes one per send. */
const TeaserBar = ({ id, text }: { id: string; text: string }) => {
  const [lead, ...rest] = text.split(/\s*(?:>>|\|)\s*/);
  return (
    <div style={{ width: W, background: ORANGE, height: 76, display: 'flex',
                  alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <Editable id={id} style={font('Documentation/Heading', { fontSize: 26, color: BRAND.white })}>
        {rest.length ? lead : text}
      </Editable>
      {rest.length > 0 && <>
        <span style={{ color: '#FFFFFF99', fontSize: 24 }}>|</span>
        <Editable id={id + '/b'} style={font('Display/L', { fontSize: 26, lineHeight: 'normal',
          color: BRAND.white })}>{rest.join(' ')}</Editable>
      </>}
      <span style={{ color: BRAND.white, fontSize: 28, marginLeft: 10 }}>&#8594;</span>
    </div>
  );
};

/* -------------------------------------------------------------- the hero */
export function EmailHeader({ doc, i, bare = false }: { doc: Doc; i: number; bare?: boolean }) {
  const s = doc.sends[i], b = doc.brief;
  const H = 826;                                   // 290:6620, measured
  const k = `${s.id}/header`;

  const offer = offerOf(b);
  const cut = offer.search(/[\d$]/);
  const lead = cut > 0 ? offer.slice(0, cut).trim() : 'EXTRA';
  const rest = cut > 0 ? offer.slice(cut).trim() : offer;
  const urgency = (s.label.toUpperCase().includes('END') ? s.label : b.duration || s.label)
    .toUpperCase();
  const code = b.noCode ? 'NO CODE NEEDED' : `CODE ${b.code || 'XXXXXX'}`;

  return (
    <div className="sheet" style={{ width: W, height: H, background: BRAND.ink }}>
      <Picture id={`${k}/photo`} zone={s.photo} label={s.label}
               style={{ position: 'absolute', inset: 0 }} />
      {/* the scrim the reference lays under the brand strip */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
        background: 'linear-gradient(180deg,#00000040 0%,#0000 26%,#0000 58%,#0000007A 100%)' }} />

      {/* the urgency line runs across the top and is cropped by the frame */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 18, overflow: 'hidden',
                    whiteSpace: 'nowrap', zIndex: 2, pointerEvents: 'none' }}>
        <div style={font('Display/L', { fontSize: 66, lineHeight: '74px', color: BRAND.white,
              letterSpacing: -1, marginLeft: -40, textShadow: '0 2px 12px #0005' })}>
          {Array.from({ length: 4 }, () => urgency).map((t, n) => (
            <span key={n}>{t}<span style={{ opacity: .6, margin: '0 26px' }}>|</span></span>
          ))}
        </div>
      </div>

      {/* the ticket: solid orange, tilted, with a hole punched out of a corner */}
      <Movable id={`${k}/ticket`} style={{ position: 'absolute', left: 318, top: 196, zIndex: 3 }}>
        <div style={{ width: 640, background: ORANGE, borderRadius: 26, padding: '34px 44px 30px',
          transform: 'rotate(-2.2deg)', boxShadow: '0 18px 44px #0000003D',
          WebkitMaskImage: 'radial-gradient(circle 23px at calc(100% - 48px) 38px, transparent 99%, #000 100%)',
          maskImage: 'radial-gradient(circle 23px at calc(100% - 48px) 38px, transparent 99%, #000 100%)' }}>
          <Editable id={`${k}/lead`} style={font('Display/XL', { fontSize: 104, lineHeight: '98px',
                      color: BRAND.white, letterSpacing: -2 })}>{lead}</Editable>
          <Editable id={`${k}/offer`} as="h1" style={font('Display/XL', { fontSize: 104,
                      lineHeight: '98px', color: BRAND.white, letterSpacing: -2, margin: '0 0 14px' })}>
            {rest}
          </Editable>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, whiteSpace: 'nowrap' }}>
            <Editable id={`${k}/code`} style={font('CTA', { fontSize: 27, lineHeight: 'normal',
                        color: BRAND.white, letterSpacing: 1.2 })}>{code}</Editable>
            <span style={{ color: '#FFFFFFAA', fontSize: 28 }}>|</span>
            <Editable id={`${k}/cta`} style={font('CTA', { fontSize: 27, lineHeight: 'normal',
                        color: BRAND.white, letterSpacing: 1.2 })}>SHOP NOW &gt;</Editable>
          </div>
        </div>
      </Movable>

      {/* the brand strip along the bottom */}
      {!bare && (
        <div style={{ position: 'absolute', left: GUT, right: GUT, bottom: 44, zIndex: 2,
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {[['THE NORTH FACE', ''], ['patagonia', 'Past season styles'],
            ['MOUNTAIN HARD WEAR', '']].map(([n, sub], x) => (
            <div key={x} style={{ textAlign: 'center' }}>
              <Editable id={`${k}/logo/${x}`} style={font('Display/L', { fontSize: 28,
                lineHeight: '30px', color: BRAND.white, letterSpacing: 1,
                textShadow: '0 2px 10px #0007' })}>{n}</Editable>
              {sub && <div style={font('Documentation/Label', { fontSize: 13, color: '#FFFFFFCC' })}>{sub}</div>}
            </div>
          ))}
          <Editable id={`${k}/more`} style={font('Display/L', { fontSize: 28, lineHeight: '30px',
            color: BRAND.white, textShadow: '0 2px 10px #0007' })}>&amp; More</Editable>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- bands */
/** A section heading is a full-width orange band with white type on it. */
const BandHead = ({ id, children }: { id: string; children: string }) => (
  <div style={{ width: W, background: ORANGE, padding: '26px 0' }}>
    <Editable id={id} as="h2" style={font('Display/L', { fontSize: 44, lineHeight: '50px',
      color: BRAND.white, margin: 0, textAlign: 'center' })}>{children}</Editable>
  </div>
);

const White = ({ children, pad = 48, bg = BRAND.white }: {
  children: React.ReactNode; pad?: number; bg?: string;
}) => (
  <div style={{ width: W, background: bg, padding: `${pad}px ${GUT}px`, boxSizing: 'border-box',
                textAlign: 'center' }}>{children}</div>
);

function ProductGrid({ k, cta }: { k: string; cta: string }) {
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px 60px',
                    maxWidth: 900, margin: '0 auto' }}>
        {[0, 1, 2, 3].map(n => (
          <div key={n}>
            <div style={{ aspectRatio: '1 / 1', background: '#F6F4F1', borderRadius: 4,
              display: 'grid', placeItems: 'center',
              ...font('Documentation/Body', { fontSize: 15, color: '#00000038' }) }}>
              Merch to supply
            </div>
            <div style={font('Documentation/Heading', { fontSize: 17, marginTop: 14 })}>Brand Name</div>
            <div style={font('Documentation/Body', { fontSize: 16 })}>Product Name</div>
            <div style={font('Documentation/Heading', { fontSize: 16, marginTop: 4 })}>
              $(Sale Price) <span style={{ fontWeight: 400, textDecoration: 'line-through',
                color: '#00000077' }}>$(Original Price)</span>
            </div>
            <div style={font('Documentation/Body', { fontSize: 15, marginTop: 4,
              textDecoration: 'underline' })}>Shop Now</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 40 }}><Pill id={`${k}/cta`}>{cta}</Pill></div>
    </>
  );
}

/** A lifestyle tile: the photograph carries its percentage and its own pill. */
function Tile({ k, name, percent, cta, zone, h = 320 }: {
  k: string; name: string; percent: string; cta: string;
  zone: ReturnType<typeof photoFor>; h?: number;
}) {
  return (
    <div style={{ position: 'relative', width: '100%', height: h, overflow: 'hidden',
                  borderRadius: 6, marginBottom: 18 }}>
      <Picture id={`${k}/pic`} zone={zone} label={name} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', inset: 0,
        background: 'linear-gradient(90deg,#00000066 0%,#0000 52%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: 32, top: 28, textAlign: 'left', zIndex: 2 }}>
        {percent && <>
          <Editable id={`${k}/upto`} style={font('Eyebrow', { fontSize: 19, color: BRAND.white,
            letterSpacing: 1.2 })}>UP TO</Editable>
          <Editable id={`${k}/pct`} style={font('Display/L', { fontSize: 58, lineHeight: '58px',
            color: BRAND.white })}>{percent + '% OFF'}</Editable>
        </>}
        <Editable id={`${k}/name`} style={font('Display/L', { fontSize: 30, lineHeight: '34px',
          color: BRAND.white, marginTop: percent ? 6 : 0 })}>{name}</Editable>
      </div>
      <div style={{ position: 'absolute', left: 32, bottom: 28, zIndex: 2 }}>
        <Pill id={`${k}/cta`} size={0.5}>{cta}</Pill>
      </div>
    </div>
  );
}

function SectionView({ sec, k, pursuit }: { sec: Section; k: string; pursuit: string }) {
  if (sec.kind === 'hero')
    return (
      <White pad={46}>
        <Editable id={`${k}/body`} style={font('Body/Email', { fontSize: 24, lineHeight: '36px',
          color: BRAND.ink, maxWidth: 820, margin: '0 auto 28px' })}>
          {'A little extra goes a long way. Buy 3 or more summer items and an extra 20% comes off '
           + 'automatically in cart — no code needed. October 20–26 only.'}
        </Editable>
        <Pill id={`${k}/cta2`}>{sec.cta || 'Shop Now'}</Pill>
      </White>
    );

  if (sec.kind === 'productRecs')
    return (
      <>
        <BandHead id={`${k}/head`}>{sec.header || 'Your Top Picks'}</BandHead>
        <White pad={46}><ProductGrid k={k} cta={sec.cta || 'See More'} /></White>
      </>
    );

  if (sec.kind === 'categoryTiles')
    return (
      <>
        <BandHead id={`${k}/head`}>{sec.header || 'Shop The Sale'}</BandHead>
        <White pad={40}>
          {sec.items.map((it, n) => (
            <Tile key={n} k={`${k}/t${n}`} name={it.name} percent={it.percent}
                  cta={sec.cta || 'Shop Now'} zone={photoFor(pursuit, n + 2)} />
          ))}
        </White>
      </>
    );

  if (sec.kind === 'brandTiles') {
    const list = sec.items.slice(0, sec.count);
    return (
      <>
        <BandHead id={`${k}/head`}>{sec.header || 'Shop By Brand'}</BandHead>
        <White pad={40}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
            {list.map((it, n) => (
              <Tile key={n} k={`${k}/b${n}`} name={it.name}
                    percent={sec.showPercent ? it.percent : ''}
                    cta={sec.cta || 'Shop Now'} zone={photoFor('product-gear', n)} h={240} />
            ))}
          </div>
        </White>
      </>
    );
  }

  if (sec.kind === 'terms')
    return (
      <White bg={PAPER} pad={32}>
        <Editable id={`${k}/terms`} style={font('Documentation/Body', { fontSize: 14,
          lineHeight: '22px', color: '#00000099', maxWidth: 900, margin: '0 auto' })}>
          {'Terms & Conditions — Discount applies automatically in cart on 3+ eligible summer '
           + 'items. October 20–26, 2026 only. Cannot be combined with other offers. '
           + 'While supplies last.'}
        </Editable>
      </White>
    );

  return (
    <White bg="#FFF3F0" pad={26}>
      <Editable id={`${k}/unknown`} style={font('Documentation/Body', { fontSize: 15, color: BRAND.red })}>
        {`Not built as a section: ${sec.title}`}
      </Editable>
    </White>
  );
}

const Footer = () => (
  <div style={{ width: W, background: PAPER, padding: `34px ${GUT}px 28px`, boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ textAlign: 'left' }}>
        <div style={font('Display/L', { fontSize: 34, lineHeight: '36px', color: BRAND.ink })}>
          steep<span style={{ color: GREEN }}>&amp;</span>cheap
        </div>
        <div style={{ borderTop: '1px solid #00000022', margin: '6px 0 5px', width: 190 }} />
        <div style={font('Documentation/Label', { fontSize: 14, color: BRAND.ink })}>
          powered by <b>Backcountry</b>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        {['f', '▣'].map((g, n) => (
          <div key={n} style={{ width: 30, height: 30, borderRadius: 999, background: BRAND.ink,
            color: BRAND.white, display: 'grid', placeItems: 'center', fontSize: 15 }}>{g}</div>
        ))}
      </div>
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 26,
                  ...font('Documentation/Label', { fontSize: 12, color: '#00000099' }) }}>
      <div style={{ textAlign: 'left' }}>
        2607 South 3200 West, Suite A, Salt Lake City, UT<br />
        © 2026 SteepandCheap.com. All rights reserved
      </div>
      <div style={{ textAlign: 'right', textDecoration: 'underline' }}>
        Unsubscribe<br />Talk to a Gearhead
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ body */
export function EmailBody({ doc, i }: { doc: Doc; i: number }) {
  const s = doc.sends[i];
  return (
    <div className="sheet stack" style={{ width: W, background: BRAND.white }}>
      <Metadata s={s} name={doc.brief.name} />
      <Nav />
      {s.tb && <TeaserBar id={`${s.id}/tb`} text={s.tb} />}
      <EmailHeader doc={doc} i={i} />
      {s.sections.map((sec, n) => (
        <SectionView key={n} sec={sec} k={`${s.id}/s${n}`} pursuit={s.pursuit} />
      ))}
      <Footer />
    </div>
  );
}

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
