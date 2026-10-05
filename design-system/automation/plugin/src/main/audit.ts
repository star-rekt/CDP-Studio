import {checkPlacement,type PlacedMark,type PlacedScene} from '../campaign/placement';
import type {Violation} from '../campaign/principles';
import {hex} from '../shared/measure';

/** Reads a built frame back off the canvas and checks its placement.
 *
 *  This runs on output rather than on a plan, so it cannot be wired into one
 *  renderer and missed on the other -- the failure that left the finished
 *  boards unchecked while the exploration boards were checked.
 */


const visiblePaints=(n:SceneNode)=>'fills'in n&&Array.isArray(n.fills)
 ?(n.fills as Paint[]).filter(f=>f.visible!==false):[];
const inkOf=(n:TextNode):string|null=>{
 const solid=visiblePaints(n).find(f=>f.type==='SOLID') as SolidPaint|undefined;
 return solid?hex(solid.color):null;
};

/** True when every ancestor up to `root` is visible. A hidden mark is not on
 *  the board and must not raise a violation. */
function shown(n:SceneNode,root:SceneNode):boolean{
 let p:BaseNode|null=n;
 while(p&&p!==root){if('visible'in p&&!(p as SceneNode).visible)return false;p=p.parent;}
 return true;
}

function kindOf(n:SceneNode):PlacedMark['kind']|null{
 if(n.type==='TEXT')return 'text';
 const paints=visiblePaints(n);
 if(paints.some(f=>f.type==='IMAGE'))return 'image';
 if(n.type==='VECTOR'||n.type==='BOOLEAN_OPERATION'||n.type==='STAR'||n.type==='POLYGON')
  return paints.length?'graphic':null;
 if((n.type==='RECTANGLE'||n.type==='ELLIPSE')&&paints.some(f=>f.type==='SOLID'||f.type.startsWith('GRADIENT')))
  return 'surface';
 return null;
}

/** The artwork frame inside a wrapper, at the asset's own size.
 *  A wrapper is an auto-layout column whose height is whatever it grew to, so
 *  measuring safe zones against it would use the wrong rectangle. */
export function artworkFrame(wrapper:FrameNode,w:number,h:number):FrameNode{
 const near=(n:SceneNode)=>Math.abs(n.width-w)<=2&&Math.abs(n.height-h)<=2;
 if(near(wrapper))return wrapper;
 const hit=wrapper.findOne(n=>n.type==='FRAME'&&near(n));
 return (hit as FrameNode|null)??wrapper;
}

/** Marks in `frame` coordinates, in paint order.
 *  Depth-first pre-order is paint order in Figma: a later sibling and its whole
 *  subtree paint above an earlier one. */
export function sceneFrom(frame:FrameNode):{scene:PlacedScene;texts:TextNode[]}{
 const root=frame.absoluteBoundingBox;
 const marks:PlacedMark[]=[];const texts:TextNode[]=[];
 let z=0;
 const walk=(n:SceneNode)=>{
  const here=z++;
  if(n!==frame&&shown(n,frame)){
   const kind=kindOf(n);
   const b=n.type==='TEXT'?(n.absoluteRenderBounds??n.absoluteBoundingBox):n.absoluteBoundingBox;
   if(kind&&b&&root){
    const box={x:b.x-root.x,y:b.y-root.y,width:b.width,height:b.height};
    if(kind==='text'&&(n as TextNode).characters.trim()===''){/* an empty slot is not a mark */}
    else{
     marks.push({id:n.name+'#'+here,role:n.name,box,z:here,kind,
      color:kind==='text'?inkOf(n as TextNode):null});
     if(kind==='text')texts.push(n as TextNode);
    }
   }
  }
  if('children'in n)for(const c of (n as ChildrenMixin).children as SceneNode[])walk(c);
 };
 walk(frame);
 return {scene:{width:frame.width,height:frame.height,marks},texts};
}

// --- luminance sampling, answered by the UI thread ---------------------------
type Sampled={id:string;luminance:number;sigma:number};
const pending=new Map<string,(r:Sampled[])=>void>();
let seq=0;
/** Routed straight from `figma.ui.onmessage`, ahead of the busy guard: a reply
 *  that arrives mid-build must not be rejected as a second request. */
export function resolveSample(id:string,results:Sampled[]){
 const done=pending.get(id);if(!done)return;
 pending.delete(id);done(results);
}
const SAMPLE_TIMEOUT=6000;

/** Mean luminance and luminance spread behind each piece of copy.
 *
 *  The type is hidden for one export so the measurement is of the background
 *  and not of the glyphs, and `clipsContent` is forced on so the bitmap is
 *  exactly the frame rectangle and the normalised boxes line up. */
export async function sampleBehind(frame:FrameNode,texts:TextNode[]):Promise<{
 behind:Map<string,{luminance:number;sigma:number}>;sampled:boolean;note?:string;
}>{
 const behind=new Map<string,{luminance:number;sigma:number}>();
 if(!texts.length)return {behind,sampled:true};
 const root=frame.absoluteBoundingBox;
 if(!root)return {behind,sampled:false,note:'frame has no bounds'};
 const boxes=texts.map((t,i)=>{
  const b=t.absoluteRenderBounds??t.absoluteBoundingBox;
  return b?{key:t.name+'#'+i,x:(b.x-root.x)/frame.width,y:(b.y-root.y)/frame.height,
            w:b.width/frame.width,h:b.height/frame.height}:null;
 }).filter((b):b is NonNullable<typeof b>=>!!b);
 if(!boxes.length)return {behind,sampled:false,note:'no measurable copy'};

 const wasVisible=texts.map(t=>t.visible);
 const wasClip=frame.clipsContent;
 let png:Uint8Array;
 try{
  for(const t of texts)t.visible=false;
  frame.clipsContent=true;
  const long=Math.max(frame.width,frame.height);
  png=await frame.exportAsync({format:'PNG',
   constraint:{type:'SCALE',value:Math.max(0.05,Math.min(1,320/long))}});
 }catch(e){
  return {behind,sampled:false,note:'export failed: '+(e instanceof Error?e.message:String(e))};
 }finally{
  texts.forEach((t,i)=>{t.visible=wasVisible[i];});
  frame.clipsContent=wasClip;
 }

 const id='sample-'+(++seq);
 const results=await new Promise<Sampled[]|null>(res=>{
  const timer=setTimeout(()=>{pending.delete(id);res(null);},SAMPLE_TIMEOUT);
  pending.set(id,r=>{clearTimeout(timer);res(r);});
  figma.ui.postMessage({type:'sample',id,png,boxes:boxes.map(b=>({id:b.key,x:b.x,y:b.y,w:b.w,h:b.h}))});
 });
 if(!results)return {behind,sampled:false,note:'the UI did not answer within '+SAMPLE_TIMEOUT+'ms'};
 for(const r of results)behind.set(r.id,{luminance:r.luminance,sigma:r.sigma});
 return {behind,sampled:results.length>0,
  note:results.length?undefined:'the UI could not decode the frame'};
}

/** What the replay already recorded and then dropped on the floor.
 *
 *  Both renderers write this to shared plugin data and nothing ever read it,
 *  so an element that failed to draw left a hole in the board and said
 *  nothing. Reading it here surfaces it in the build report.
 */
export function replayNotes(frame:FrameNode):string[]{
 const out:string[]=[];
 const read=(n:SceneNode):string=>{
  try{return n.getSharedPluginData('sacCampaign','replay');}catch{return '';}
 };
 const raw=read(frame)||(()=>{
  const hit=frame.findOne(n=>!!read(n));
  return hit?read(hit):'';
 })();
 if(!raw)return out;
 try{
  const d=JSON.parse(raw) as {board?:string;elements?:number;images?:number;
   skipped?:string[];assetType?:string|null;matchedBy?:string|null;matchNote?:string|null};
  if(d.skipped&&d.skipped.length)
   out.push(`${d.skipped.length} reference element(s) failed to draw and left a gap: `+d.skipped.join('; '));
  // A shape match is the last-resort selection, and it is the one that put a
  // collage hero on every format. Worth saying out loud on every board.
  if(d.matchedBy==='aspect')
   out.push('reference matched by shape only'+(d.matchNote?' · '+d.matchNote:''));
  else if(d.matchedBy==='related'&&d.matchNote)out.push(d.matchNote);
 }catch{/* malformed diagnostics must not fail the audit */}
 return out;
}

/** Check one built asset. Never throws: an audit that breaks a build is worse
 *  than an audit that reports nothing. */
export async function auditAsset(wrapper:FrameNode,w:number,h:number):Promise<{
 violations:Violation[];note?:string;notes?:string[];
}>{
 try{
  const frame=artworkFrame(wrapper,w,h);
  const notes=replayNotes(frame);
  const {scene,texts}=sceneFrom(frame);
  const {behind,sampled,note}=await sampleBehind(frame,texts);
  // Re-key onto the marks. `sampleBehind` keys each box by the text's position
  // in the list `sceneFrom` returned, and the text marks are in that same
  // order, so the nth text mark is the nth sampled box.
  if(behind.size){
   let i=0;
   for(const m of scene.marks){
    if(m.kind!=='text')continue;
    const got=behind.get(m.role+'#'+i);i++;
    if(got)m.behind=got;
   }
  }
  const violations=checkPlacement(scene);
  return {violations,notes,
   note:sampled?undefined:'contrast not measured ('+(note??'unknown')+')'};
 }catch(e){
  return {violations:[],note:'audit failed: '+(e instanceof Error?e.message:String(e))};
 }
}
