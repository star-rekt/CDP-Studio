import {it,expect,vi} from 'vitest';
import {referencePaints} from '../src/library/reference-paints';
const photo={type:'IMAGE',imageHash:'photo-hash',scaleMode:'CROP',imageTransform:[[.5,0,.25],[0,1,0]],filters:{contrast:.12},opacity:.85,blendMode:'MULTIPLY'} as ImagePaint;
it('retains real photography when Figma rejects dimension decoding',async()=>{
 const read=vi.fn().mockRejectedValue(new Error('Image dimensions not available'));
 const result=await referencePaints([photo],375,440,read);
 expect(result.fills).toEqual([{type:'IMAGE',imageHash:'photo-hash',scaleMode:'FILL',filters:{contrast:.12},opacity:.85,blendMode:'MULTIPLY'}]);
 expect(result.fallbackHashes).toEqual(['photo-hash']);expect(photo.imageTransform).toBeDefined();
});
it('preserves layered paints and treats invalid dimensions as unavailable',async()=>{
 const solid={type:'SOLID',color:{r:1,g:1,b:1}} as SolidPaint;
 for(const size of [{width:0,height:10},{width:NaN,height:10}]){const result=await referencePaints([solid,photo],1440,800,async()=>size);expect(result.fills[0]).toEqual(solid);expect((result.fills[1] as ImagePaint).scaleMode).toBe('FILL');}
});
it('uses focal cropping when dimensions are available and preserves effects',async()=>{
 const result=await referencePaints([photo],400,400,async()=>({width:1600,height:800}));
 expect(result.fallbackHashes).toEqual([]);
 const out=result.fills[0] as ImagePaint;
 // effects, hash and blending survive the recrop
 expect(out.imageHash).toBe('photo-hash');
 expect(out.scaleMode).toBe('CROP');
 expect(out.filters).toEqual({contrast:.12});
 expect(out.opacity).toBe(.85);
 expect(out.blendMode).toBe('MULTIPLY');
 // the sampled region must match the target aspect, or the photo is distorted
 const [[sw],[,sh]]=out.imageTransform as number[][];
 expect((1600*sw)/(800*sh)).toBeCloseTo(400/400,5);
});
