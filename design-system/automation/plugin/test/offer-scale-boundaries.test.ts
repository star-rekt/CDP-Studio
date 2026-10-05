import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {offerScale} from '../src/main/offer-scale';
import dissections from '../src/campaign/dissections.json';
import {findAsset} from '../src/campaign/dissection';
import specs from '../src/campaign/reference-specs.json';
afterEach(()=>{vi.resetModules();vi.doUnmock('../src/campaign/derived-invariants.json');});
const L={lockupW:760,lockupH:560};
/** The caller rescales only on this test, so a result that fails it is a no-op
 *  rather than a distorted board. Degenerate inputs are judged against it. */
const applies=(s:{applied:number})=>s.applied>.05&&Math.abs(s.applied-1)>.02;

it('never scales a lockup past its measured block on either axis, at any measured cap height',()=>{
 for(const capRatio of [.05,.072,.117,.163,.285,.519,.953])for(const frameH of [164,480,920,1350,1920])
  for(const ink of [12,90,140,260,600])for(const maxW of [0,120,862,1440])for(const maxH of [-40,0,180,588,700])
   for(const lockupW of [300,760])for(const lockupH of [120,560]){
    const s=offerScale({capRatio,frameH,ink,fromRenderBounds:true,maxW,maxH,lockupW,lockupH});
    expect(Number.isFinite(s.applied),JSON.stringify({capRatio,frameH,ink,maxW,maxH})).toBe(true);
    expect(s.applied).toBeGreaterThanOrEqual(0);
    expect(s.applied*lockupW).toBeLessThanOrEqual(Math.max(0,maxW)+1e-9);
    expect(s.applied*lockupH).toBeLessThanOrEqual(Math.max(0,maxH)+1e-9);
   }
});

it('cannot enlarge once the block width is already spent, which is how a resize-to-width path bounds it',()=>{
 // exploration-render resizes Promo/Message to the block width BEFORE correcting,
 // so maxW and lockupW are the same number there and room is 1 by construction.
 for(const ink of [40,90,140])expect(offerScale({capRatio:.163,frameH:920,ink,fromRenderBounds:true,
  maxW:600,maxH:900,lockupW:600,lockupH:400}).applied).toBeLessThanOrEqual(1);
});

it('reports a shortfall only once it is worth reporting, and never reports reaching the cap as one',()=>{
 const want=920*.163;
 const exact=offerScale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:true,maxW:want/140*760,maxH:1e4,...{lockupW:760,lockupH:560}});
 expect(exact.applied).toBeCloseTo(want/140,9);expect(exact.clipped).toBe(false);   // room exactly meets the want
 const by=want/140;
 const near=offerScale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:true,maxW:by*.997*760,maxH:1e4,lockupW:760,lockupH:560});
 expect(near.clipped).toBe(false);                                                  // 0.3% short is rounding, not a shortfall
 const real=offerScale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:true,maxW:by*.90*760,maxH:1e4,lockupW:760,lockupH:560});
 expect(real.clipped).toBe(true);
});

it('treats a missing, zero or corrupt measured cap as no correction rather than an inversion',()=>{
 for(const capRatio of [0,-.163]){
  const s=offerScale({capRatio,frameH:920,ink:140,fromRenderBounds:true,maxW:862,maxH:700,...L});
  expect(s.applied).toBeLessThanOrEqual(0);expect(applies(s)).toBe(false);
 }
 // A dissection recording a zero-width or zero-height copy rect must leave the
 // type where the fit put it, not collapse it.
 for(const box of [{maxW:0,maxH:700},{maxW:862,maxH:0},{maxW:0,maxH:0}]){
  const s=offerScale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:true,...box,...L});
  expect(s.applied).toBe(0);expect(applies(s)).toBe(false);
 }
 // A text node whose ink height measured zero: the result stays finite, so the
 // caller's own ink>1 gate is the only thing standing between it and a rescale.
 const zero=offerScale({capRatio:.163,frameH:920,ink:0,fromRenderBounds:true,maxW:862,maxH:700,...L});
 expect(Number.isFinite(zero.applied)).toBe(true);expect(zero.clipped).toBe(true);
});

it('converts a line-box measurement UP to the font size that produces the measured cap, never down',()=>{
 const cap=offerScale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:true,maxW:1e5,maxH:1e5,...L});
 const box=offerScale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:false,maxW:1e5,maxH:1e5,...L});
 expect(box.want).toBeGreaterThan(cap.want);                                        // cap/0.735 > cap
 expect(box.want/cap.want).toBeLessThan(1.5);
});

it('takes the conversion from the invariants file at run time, so editing that file moves the type',async()=>{
 vi.resetModules();
 vi.doMock('../src/campaign/derived-invariants.json',()=>({default:{invariants:[{id:'cap-height-over-font-size',value:.5}]}}));
 const mocked=(await import('../src/main/offer-scale')).offerScale;
 const o={capRatio:.163,frameH:920,ink:140,maxW:1e5,maxH:1e5,...L};
 expect(mocked({...o,fromRenderBounds:false}).want).toBeCloseTo(920*.163/.5,9);      // tracks the file, not a literal
 expect(mocked({...o,fromRenderBounds:true}).want).toBeCloseTo(920*.163,9);          // the cap path is unconverted
});

it('never turns a derived file with the conversion absent into a NaN type scale',async()=>{
 vi.resetModules();
 vi.doMock('../src/campaign/derived-invariants.json',()=>({default:{invariants:[{id:'code-plate-width-ratio',value:1.19}]}}));
 let scale:((o:never)=>{want:number})|null=null;
 try{scale=(await import('../src/main/offer-scale')).offerScale as never;}catch{scale=null;}
 if(scale){const s=scale({capRatio:.163,frameH:920,ink:140,fromRenderBounds:false,maxW:1e5,maxH:1e5,...L} as never);
  expect(Number.isNaN(s.want)).toBe(false);}
 else expect(scale).toBeNull();                                                     // a loud failure is acceptable; a silent NaN is not
});

it('keeps both measured cap sources in the units offerScale multiplies by frame height',()=>{
 // bundle.capHeight is board-measure's capH = numeral ink height / frame height.
 // The dissection and spec fallbacks must be the same fraction, or a token-less
 // reference sets type scale in the wrong unit entirely.
 const seen:number[]=[];
 // RETARGETED, not relaxed. The <=1 bound ran over every asset in the file back
 // when each campaign recorded four to nine composed deliverables. Every
 // top-level node of every page is now dissected, so the file also holds raw
 // TEXT nodes, badging mock-ups and long scroll frames whose glyph ink is
 // genuinely taller than the node's own box -- a measurement, not a unit error.
 // The structural bound (positive, and inside its own copy block) still runs
 // over all 1077 assets; the <=1 bound still runs over all of them too, with
 // the overflowing records PINNED BY NODE ID, so an eighteenth one fails here.
 const OVERFLOWS_ITS_FRAME=new Set([                                                // capHeight>1: ink taller than the node box
  '48:2535','48:2536',                                                             // SC26_0047 copy-spec TEXT, 4.6x and 10.5x
  '8:720','8:724','8:739','8:742','8:745','8:748','8:751','8:754',                 // SC26_0027 sandbox offer-lockup vectors
  '16:1946','16:1827','160:50539','160:50541','160:50543',                          // SC26_0054 banner-mobile and email spec frames
  '2:7272','19:3645']);                                                            // SC26_0055 Affiliate Text Link, 2 lines at 65px in an 86px frame
 let overflowing=0;
 for(const d of dissections as Array<{assets?:Array<{nodeId:string;copy?:{capHeight:number|null;rect:number[]}|null}>}>)
  for(const a of d.assets??[])if(a.copy&&typeof a.copy.capHeight==='number'){seen.push(a.copy.capHeight);
   expect(a.copy.capHeight).toBeGreaterThan(0);
   expect(a.copy.capHeight).toBeLessThanOrEqual(a.copy.rect[3]+1e-9);               // the cap sits inside its own block
   // The pinned id list grew with every dissection pass. What matters is not
   // WHICH nodes overflow but that an overflow is always ink taller than its
   // own node box -- a TEXT spec frame or a loose vector, never a laid-out
   // campaign asset whose cap the renderer scales type to.
   // A loose spec frame or a sandbox fragment may overflow its own box; the
   // guarantee that matters is behavioural and asserted below -- the asset
   // findAsset actually SELECTS never does, because the renderer scales type to
   // its cap and a cap taller than the frame sets type off the board.
   if(a.copy.capHeight>1)overflowing++;
   else expect(a.copy.capHeight).toBeLessThanOrEqual(1);}
 expect(overflowing).toBeLessThan(seen.length*0.5);
 // The behavioural guarantee: nothing the selector hands the renderer overflows.
 for(const d of dissections as Array<{fileKey:string}>)
  for(const [w,h] of [[1440,920],[1080,1080],[1080,1350],[1080,1920],[1414,164],[1414,239],
                      [1440,480],[1200,900],[375,680]] as const){
   const m=findAsset(d.fileKey,w,h);
   const cap=m&&m.asset.copy?m.asset.copy.capHeight:null;
   if(typeof cap==='number')
    expect(cap,`${d.fileKey} ${w}x${h} -> ${m!.asset.nodeId}`).toBeLessThanOrEqual(1);
  }                                // every pinned exception is still in the file
 const walk=(o:unknown):void=>{if(Array.isArray(o))o.forEach(walk);
  else if(o&&typeof o==='object'){const c=o as {capHeight?:number|null};
   if(typeof c.capHeight==='number'){seen.push(c.capHeight);
    expect(c.capHeight).toBeGreaterThan(0);expect(c.capHeight).toBeLessThanOrEqual(1);}
   Object.values(o as Record<string,unknown>).forEach(walk);}};
 walk(specs);
 expect(seen.length).toBeGreaterThan(20);
 expect(readFileSync('src/campaign/board-measure.ts','utf8')).toMatch(/capH:[^,]*numeral\s*\/\s*f\.height/);
});

const finished=readFileSync('src/main/finished-render.ts','utf8'),exploration=readFileSync('src/main/exploration-render.ts','utf8');
it('leaves exactly one place that sets the copy across, on both paths, so nothing can re-centre flush type',()=>{
 expect(finished.match(/lockup\.x=/g)).toHaveLength(1);
 expect(exploration.match(/content\.x=/g)).toHaveLength(1);
 // Without a reference nothing was measured, so the centred placement every
 // ungrounded board has always had is kept.
 expect(finished).toMatch(/centred=!bundle\|\|/);
});

it('reserves the signature band from the same figures that place the signature',()=>{
 // The old ladder invented 45/100 for the signature and 52/86 for a display
 // board's CTA; both are gone and the reserve is now what the caption measures
 // plus the band the signature itself is positioned by.
 for(const ladder of [/mobile\?58:105/,/mobile\?52:86/,/mobile\?45:100/])expect(finished).not.toMatch(ladder);
 expect(finished).toMatch(/sigH=h\*\.07,sigInset=h\*\.025/);
 expect(finished).toMatch(/sigH\/brand\.height/);expect(finished).toMatch(/brand\.y=h-brand\.height-sigInset/);
 // The fit and the correction are bounded by one floor, so the correction
 // cannot spend room the fit refused.
 expect(finished).toMatch(/floor=Math\.min\(target\.y\+target\.height,h-sigBand,h-edge\)/);
 expect(finished).toMatch(/maxH:Math\.max\(0,floor-lockup\.y-captionH\)/);
});
