/** Flash2 email template: last-chance flash sale with outline effect hero and
 *  product grids. Transcribed from Figma board SC26_0060 Wk35-36 Bump. */
import type { Doc } from '../../model/compose';
import { BRAND, stack } from '../../model/compose';
import { copyFor } from '../../model/copy';
import { Editable, Ground } from '../../edit/Editable';
import { Picture } from '../../edit/Picture';
import { Media } from '../../edit/Media';
import { useEdits, textOf } from '../../edit/store';
import { ZONE_LIST } from '../../model/compose';

const W = 1200;
const GREEN = '#79AC41';
const INK = '#333';
const CREAM = '#F5ECDF';

const flashTrim = { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' } as React.CSSProperties;

/** Email metadata section: sender name, subject line, preview text. */
function EmailMetadata({ doc, i }: { doc: Doc; i: number }) {
  const s = doc.sends[i];
  const copy = copyFor(s, doc.brief);
  return (
    <div style={{ width: W, background: BRAND.white, padding: '50px 46px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
        <Editable id={`${s.id}/meta/sender-label`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700, fontSize: 70,
            lineHeight: '88.95px', color: INK, letterSpacing: -0.7, textAlign: 'center' }}>
          Sender Name
        </Editable>
        <Editable id={`${s.id}/meta/sender`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400, fontSize: 50,
            lineHeight: 'normal', color: INK, letterSpacing: -0.5 }}>
          {doc.brief.sender || 'Steep &amp; Cheap'}
        </Editable>
        <Editable id={`${s.id}/meta/subject-label`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700, fontSize: 70,
            lineHeight: '88.95px', color: INK, letterSpacing: -0.7, textAlign: 'center' }}>
          Subject Line
        </Editable>
        <Editable id={`${s.id}/meta/subject`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400, fontSize: 50,
            lineHeight: 'normal', color: INK, letterSpacing: -0.5, maxWidth: 1063 }}>
          {s.assetCopy?.subject || copy.subject}
        </Editable>
        <Editable id={`${s.id}/meta/preview-label`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700, fontSize: 70,
            lineHeight: '88.95px', color: INK, letterSpacing: -0.7, textAlign: 'center' }}>
          Preview
        </Editable>
        <Editable id={`${s.id}/meta/preview`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400, fontSize: 50,
            lineHeight: 'normal', color: INK, letterSpacing: -0.5 }}>
          {s.assetCopy?.preview || copy.preview}
        </Editable>
      </div>
    </div>
  );
}

/** Navigation bar with logo and menu links. */
function Nav() {
  return (
    <div style={{ width: W, height: 170, background: BRAND.white, position: 'relative' }}>
      <Media id="flash2/nav/logo" src="/logos/sac-logo-light.svg"
        alt="Steep &amp; Cheap"
        style={{ position: 'absolute', left: 92, top: 29.86, width: 219.8, height: 100 }} />
      <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -5.14px)',
        display: 'flex', gap: 77, fontFamily: stack('Quiet Sans'), fontWeight: 600,
        fontSize: 30, whiteSpace: 'nowrap' }}>
        <Editable id="flash2/nav/men" style={{ color: INK }}>Men</Editable>
        <Editable id="flash2/nav/women" style={{ color: INK }}>Women</Editable>
        <Editable id="flash2/nav/new" style={{ color: INK }}>New Arrivals</Editable>
        <Editable id="flash2/nav/shopall" style={{ color: GREEN }}>Shop All</Editable>
      </div>
    </div>
  );
}

/** Hero section with outline effect, offer, and CTA button. */
function Hero({ doc, i }: { doc: Doc; i: number }) {
  const s = doc.sends[i];
  const copy = copyFor(s, doc.brief);
  const { edits } = useEdits();

  const percent = doc.brief.percent || '20';
  const code = doc.brief.code || 'CHILLY20';
  const urgency = /\bENDS|FINAL|LAST\b/i.test(copy.marquee) ? copy.marquee : 'ENDS TODAY';

  return (
    <div style={{ width: W, height: 1329, position: 'relative', overflow: 'hidden',
      background: CREAM }}>
      {/* Grain texture overlay */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', inset: 0, background: CREAM }} />
        <Media id={`${s.id}/hero/grain`} src="/Topo.png" alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%',
            mixBlendMode: 'screen', objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, opacity: 0.32,
          backgroundImage: `url(/Topo.png)`, backgroundSize: '785px 523px',
          backgroundPosition: 'top left', mixBlendMode: 'darken' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(245,236,223,0.22)',
          mixBlendMode: 'multiply' }} />
      </div>

      {/* LAST CHANCE label */}
      <Editable id={`${s.id}/hero/label`}
        style={{ position: 'absolute', left: 724, top: 88,
          fontFamily: stack('Quiet Sans'), fontWeight: 800, fontSize: 52.168,
          color: GREEN, letterSpacing: 5.7964, whiteSpace: 'nowrap' }}>
        LAST CHANCE
      </Editable>

      {/* Main offer text */}
      <div style={{ position: 'absolute', left: 83, top: 353 }}>
        <Editable id={`${s.id}/hero/urgency`}
          style={{ position: 'absolute', left: 83, top: 736,
            fontFamily: stack('Quiet Sans'), fontWeight: 800, fontSize: 52.168,
            color: INK, letterSpacing: 5.7964, whiteSpace: 'nowrap' }}>
          {urgency}
        </Editable>
        <div style={{ position: 'absolute', left: 83, top: 353 }}>
          <Editable id={`${s.id}/hero/lead`}
            style={{ position: 'absolute', fontFamily: stack('Quiet Sans'), fontWeight: 800,
              fontSize: 162.3, lineHeight: '68.37%', color: INK,
              letterSpacing: -1.4491, whiteSpace: 'nowrap' }}>
            EXTRA
          </Editable>
          <Editable id={`${s.id}/hero/offer`}
            style={{ position: 'absolute', left: 0, top: 120,
              fontFamily: stack('Quiet Sans'), fontWeight: 800,
              fontSize: 162.3, lineHeight: '68.37%', color: INK,
              letterSpacing: -1.4491, whiteSpace: 'nowrap' }}>
            {percent}% OFF
          </Editable>
        </div>
        <div style={{ position: 'absolute', left: 83, top: 620.27, width: 732 }}>
          <Editable id={`${s.id}/hero/code-label`}
            style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400,
              fontSize: 100.309, lineHeight: 'normal', color: INK }}>
            CODE{' '}
          </Editable>
          <Editable id={`${s.id}/hero/code`}
            style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700,
              fontSize: 100.309, lineHeight: 'normal', color: GREEN }}>
            {code}
          </Editable>
        </div>
      </div>

      {/* Outline effect SVG - simplified version */}
      <svg className="hero-outline"
        style={{ position: 'absolute', left: 57, top: 57, width: 1086.5, height: 1215,
          mixBlendMode: 'multiply', pointerEvents: 'none' }}
        viewBox="0 0 1086.5 1215"
        preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="outlineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#79AC41" />
            <stop offset="100%" stopColor="#F2D9A3" />
          </linearGradient>
        </defs>
        {/* Simplified outline rings - represents the stepped window shape */}
        <path d="M 100 100 L 1000 100 L 1000 200 L 900 200 L 900 300 L 800 300 L 800 400 L 700 400 L 700 500 L 600 500 L 600 600 L 500 600 L 500 700 L 400 700 L 400 800 L 300 800 L 300 900 L 200 900 L 200 1000 L 100 1000 Z"
          fill="none" stroke="url(#outlineGradient)" strokeWidth="10" opacity="0.8" />
        <path d="M 120 120 L 980 120 L 980 220 L 880 220 L 880 320 L 780 320 L 780 420 L 680 420 L 680 520 L 580 520 L 580 620 L 480 620 L 480 720 L 380 720 L 380 820 L 280 820 L 280 920 L 180 920 L 180 1020 L 120 1020 Z"
          fill="none" stroke="url(#outlineGradient)" strokeWidth="10" opacity="0.75" />
        <path d="M 140 140 L 960 140 L 960 240 L 860 240 L 860 340 L 760 340 L 760 440 L 660 440 L 660 540 L 560 540 L 560 640 L 460 640 L 460 740 L 360 740 L 360 840 L 260 840 L 260 940 L 160 940 L 160 1040 L 140 1040 Z"
          fill="none" stroke="url(#outlineGradient)" strokeWidth="10" opacity="0.7" />
      </svg>

      {/* Shop Now button */}
      <div style={{ position: 'absolute', left: 644, top: 1120.6, width: 470, height: 120,
        background: INK, borderRadius: 30 }}>
        <Editable id={`${s.id}/hero/cta`}
          style={{ position: 'absolute', left: '50%', top: 39, transform: 'translateX(-50%)',
            fontFamily: stack('Quiet Sans'), fontWeight: 700, fontSize: 64,
            color: BRAND.white, textAlign: 'center', letterSpacing: -0.64 }}>
          Shop Now
        </Editable>
      </div>
    </div>
  );
}

/** Section header with green background and white text. */
function SectionHeader({ id, children }: { id: string; children: string }) {
  const { edits } = useEdits();
  const live = textOf(edits, id, children);
  const fontSize = Math.min(85, Math.round(1000 / (live.length * 0.9)));

  return (
    <div style={{ width: W, height: 159, background: BRAND.white, position: 'relative' }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -9.38px)',
        width: 1199, height: 140, overflow: 'hidden', background: GREEN }}>
        <Media id={`${id}/grain`} src="/Topo.png" alt=""
          style={{ position: 'absolute', left: '2.09%', top: '-216.93%',
            width: '95.91%', height: '533.5%', mixBlendMode: 'screen', opacity: 0.2 }} />
        <Editable id={id}
          style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -28.25px)',
            width: 1035, fontFamily: stack('Quiet Sans'), fontWeight: 700,
            fontSize, lineHeight: '177.663px', color: BRAND.white,
            textAlign: 'center', whiteSpace: 'nowrap',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            background: `linear-gradient(0deg, ${BRAND.white} 0%, ${BRAND.white} 100%)`,
            backgroundClip: 'text' }}>
          {children}
        </Editable>
      </div>
    </div>
  );
}

/** Product card for the grid. */
function ProductCard({ index, brand, name, salePrice, originalPrice }: {
  index: number; brand: string; name: string; salePrice: string; originalPrice: string;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 30, alignItems: 'center',
      width: 475 }}>
      <div style={{ width: '100%', aspectRatio: '500/500' }}>
        <Media id={`product/${index}/image`}
          src={`/reference/flash-top-picks-${index + 1}.png`}
          alt={name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.5 }} />
      </div>
      <Editable id={`product/${index}/brand`}
        style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700,
          fontSize: 28, color: INK, textAlign: 'center' }}>
        {brand}
      </Editable>
      <Editable id={`product/${index}/name`}
        style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400,
          fontSize: 28, color: INK, textAlign: 'center' }}>
        {name}
      </Editable>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8,
        fontFamily: stack('Quiet Sans'), fontSize: 28, color: INK, textAlign: 'center' }}>
        <Editable id={`product/${index}/sale-price`} style={{ fontWeight: 700 }}>
          ${salePrice}
        </Editable>
        <Editable id={`product/${index}/original-price`}
          style={{ fontWeight: 400, textDecoration: 'line-through' }}>
          ${originalPrice}
        </Editable>
      </div>
      <Editable id={`product/${index}/shop`}
        style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400,
          fontSize: 28, color: INK, textDecoration: 'underline' }}>
        Shop Now
      </Editable>
    </div>
  );
}

/** Product grid section. */
function ProductGrid({ id, title }: { id: string; title: string }) {
  const products = [
    { brand: 'Brand Name', name: 'Product Name', salePrice: 'Sale Price', originalPrice: 'Original Price' },
    { brand: 'Brand Name', name: 'Product Name', salePrice: 'Sale Price', originalPrice: 'Original Price' },
    { brand: 'Brand Name', name: 'Product Name', salePrice: 'Sale Price', originalPrice: 'Original Price' },
    { brand: 'Brand Name', name: 'Product Name', salePrice: 'Sale Price', originalPrice: 'Original Price' },
  ];

  return (
    <>
      <SectionHeader id={`${id}/title`}>{title}</SectionHeader>
      <div style={{ width: W, background: BRAND.white, padding: '0 100px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ height: 10 }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '100px 50px',
          maxWidth: 1000, justifyContent: 'center' }}>
          {products.map((p, n) => (
            <ProductCard key={n} index={n} {...p} />
          ))}
        </div>
      </div>
    </>
  );
}

/** CTA button section. */
function CtaSection({ id, text = 'See More' }: { id: string; text?: string }) {
  return (
    <div style={{ width: W, height: 250, background: BRAND.white,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '0 100px', boxSizing: 'border-box' }}>
      <div style={{ background: INK, padding: '40px 100px', borderRadius: 25 }}>
        <Editable id={`${id}/cta`}
          style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700,
            fontSize: 50, color: BRAND.white, textAlign: 'center', whiteSpace: 'nowrap' }}>
          {text}
        </Editable>
      </div>
    </div>
  );
}

/** Footer section. */
function Footer() {
  return (
    <div style={{ width: W, height: 460.839, background: '#F5F5F5',
      position: 'relative', overflow: 'hidden' }}>
      <Media id="footer/logo" src="/logos/sac-logo-light.svg"
        alt="Steep &amp; Cheap, powered by Backcountry"
        style={{ position: 'absolute', left: 65.32, top: 46.02, width: 395.015, height: 179.72 }} />
      <Media id="footer/facebook" src="/logos/social-facebook.png"
        alt="Facebook"
        style={{ position: 'absolute', left: 986.01, top: 45.44, width: 59.441, height: 59.203 }} />
      <Media id="footer/instagram" src="/logos/social-instagram.png"
        alt="Instagram"
        style={{ position: 'absolute', left: 1066.43, top: 45.32, width: 59.441, height: 59.441 }} />
      <Editable id="footer/address"
        style={{ position: 'absolute', left: 65.04, top: 329.23, width: 611.888,
          fontFamily: stack('Quiet Sans'), fontWeight: 600, fontSize: 25, color: INK }}>
        2607 South 3200 West, Suite A, Salt Lake City, UT
      </Editable>
      <Editable id="footer/copyright"
        style={{ position: 'absolute', left: 65.04, top: 363.5,
          fontFamily: stack('Quiet Sans'), fontWeight: 600, fontSize: 25, color: INK }}>
        {'©'} 2024 SteepandCheap.com. All rights reserved
      </Editable>
      <Editable id="footer/unsubscribe"
        style={{ position: 'absolute', left: 1153.26, top: 329.23, textAlign: 'right',
          fontFamily: stack('Quiet Sans'), fontWeight: 600, fontSize: 25, color: INK,
          textDecoration: 'underline', whiteSpace: 'nowrap' }}>
        Unsubscribe
      </Editable>
      <Editable id="footer/gearhead"
        style={{ position: 'absolute', left: 1153.05, top: 363.5, textAlign: 'right',
          fontFamily: stack('Quiet Sans'), fontWeight: 600, fontSize: 25, color: INK,
          textDecoration: 'underline', whiteSpace: 'nowrap' }}>
        Talk to a Gearhead
      </Editable>
    </div>
  );
}

/** Main Flash2 email component. */
export function Flash2Email({ doc, i }: { doc: Doc; i: number }) {
  const s = doc.sends[i];

  return (
    <div className="sheet stack" style={{ width: W, background: BRAND.white }}>
      <EmailMetadata doc={doc} i={i} />
      <Nav />
      <Hero doc={doc} i={i} />
      <ProductGrid id={`${s.id}/top-picks`} title="Extra 20% Off Your Top Picks" />
      <CtaSection id={`${s.id}/cta1`} text="See More" />
      <ProductGrid id={`${s.id}/bestsellers`} title="Extra 20% Off Bestsellers" />
      <CtaSection id={`${s.id}/cta2`} text="See More" />
      <Footer />
    </div>
  );
}
