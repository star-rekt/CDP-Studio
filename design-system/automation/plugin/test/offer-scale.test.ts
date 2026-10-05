import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {offerScale} from '../src/main/offer-scale';
import derived from '../src/campaign/derived-invariants.json';
const CAP_OVER_FONT=derived.invariants.find(i=>i.id==='cap-height-over-font-size')!.value as number;
// SC26_0058's hero exactly as measured: a 1440x920 frame, the offer cap at 0.163
// of frame height, the copy block 0.599 of frame width. A lockup fitted to that
// block sets the offer at a fraction of 0.163, which is the gap being closed.
const HERO={capRatio:.163,frameH:920,maxW:1440*.599,maxH:700};
const L={lockupW:760,lockupH:560,fromRenderBounds:true},WANT=HERO.frameH*HERO.capRatio;
it('enlarges a fitted lockup toward the measured cap height instead of only ever shrinking',()=>{
 const s=offerScale({...HERO,...L,ink:140});
 expect(s.want).toBeCloseTo(WANT,6);expect(s.applied).toBeCloseTo(WANT/140,6);expect(s.applied).toBeGreaterThan(1);expect(s.clipped).toBe(false);
});
it('never exceeds the measured block width or the frame, and reports where it stopped short',()=>{
 const s=offerScale({...HERO,...L,ink:90});
 expect(s.applied).toBeCloseTo(HERO.maxW/L.lockupW,6);expect(s.applied*L.lockupW).toBeLessThanOrEqual(HERO.maxW+1e-9);expect(s.clipped).toBe(true);
 const tall=offerScale({...HERO,...L,ink:90,maxH:588});
 expect(tall.applied).toBeCloseTo(588/L.lockupH,6);expect(tall.applied*L.lockupH).toBeLessThanOrEqual(588+1e-9);
 expect(offerScale({...HERO,...L,ink:140,maxH:0}).applied).toBe(0);
});
it('still reduces where the reference sets the offer smaller than the fit did',()=>{
 const s=offerScale({...HERO,...L,ink:260});
 expect(s.applied).toBeCloseTo(WANT/260,6);expect(s.clipped).toBe(false);
});
it('converts a cap-height target into line-box units with the measured constant, never a literal',()=>{
 const cap=offerScale({...HERO,...L,ink:140}),box=offerScale({...HERO,...L,fromRenderBounds:false,ink:140});
 expect(box.want).toBeCloseTo(cap.want/CAP_OVER_FONT,6);expect(CAP_OVER_FONT).toBeGreaterThan(.7);expect(CAP_OVER_FONT).toBeLessThan(.8);
 expect(readFileSync('src/main/offer-scale.ts','utf8')).not.toMatch(/0\.735/);
});
const finished=readFileSync('src/main/finished-render.ts','utf8'),exploration=readFileSync('src/main/exploration-render.ts','utf8');
it('no longer clamps the correction shut, invents a caption reserve or re-centres flush type',()=>{
 expect(finished).not.toMatch(/max\*1\.0/);                                    // the clamp that was 1.0 by construction
 expect(finished).not.toMatch(/mobile\?58:105/);                               // the reserve the measured block already held
 expect(finished).toMatch(/captionH=caption\.height\+gap/);
 const correction=finished.slice(finished.indexOf('const capRatio='),finished.indexOf('caption.x=target.x'));
 expect(correction).not.toMatch(/target\.x\+\(target\.width-lockup\.width\)\/2/);
 expect(correction).toMatch(/place\(\)/);
});
it('takes the dissection capHeight on both render paths, so a token-less reference sets type scale',()=>{
 // Asserted as a CHAIN rather than one expression. The variant's own moved
 // cap height now leads -- that is what makes three variants differ in offer
 // scale -- but the two fallbacks this test was written to protect must both
 // survive it: the live board measurement, and the dissection's own value for
 // a token-less reference.
 for(const src of [finished,exploration]){
  expect(src).toMatch(/bundle\.rv\?bundle\.rv\.capHeight:null/);
  expect(src).toMatch(/bundle\.capHeight/);
  expect(src).toMatch(/sc\?sc\.capHeight:null/);
  expect(src).toMatch(/offerScale\(\{/);
 }
});
