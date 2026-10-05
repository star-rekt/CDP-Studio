import {errorMessage} from '../shared/errors';
import {preflight,buildCampaign} from './render';
import type {UiToMain,MainToUi,RecreatedBoard} from '../shared/messages';
import {measureLocalBoards,type MeasureNode} from '../campaign/board-measure';
import {setGrounding} from '../campaign/grounding';
import {campaignSupport} from '../campaign/support';
import {resolveSample} from './audit';
import {recreateBoard} from '../campaign/recreate';
import {recreateBoardOnPage} from './recreate-render';
figma.showUI(__html__,{width:480,height:760,themeColors:true,title:'SAC Campaign Builder'});
const post=(message:MainToUi)=>figma.ui.postMessage(message);
let busy=false;
figma.ui.onmessage=async(msg:UiToMain)=>{
 if(!msg||typeof msg.type!=='string')return;
 // A luminance sample answers a request the build itself made, so it has to be
 // routed ahead of the busy guard -- the guard exists to reject a second build,
 // and rejecting our own reply would hang the one in progress.
 if(msg.type==='sampled'){resolveSample(msg.id,msg.results);return;}
 if(busy){post({type:'error',message:'A build or check is already running.'});return;}
 busy=true;
 try{switch(msg.type){
 case 'ready':{
  // Retire the old optional API credential without reading or transmitting it.
  await figma.clientStorage.deleteAsync('apiKey');await figma.clientStorage.deleteAsync('copyMode');
  const token=await figma.clientStorage.getAsync('wrikeToken');
  const figmaToken=await figma.clientStorage.getAsync('figmaToken');
  post({type:'init',hasToken:!!token,hasFigmaToken:!!figmaToken,host:await figma.clientStorage.getAsync('wrikeHost')||'www.wrike.com'});
  if(token||figmaToken)post({type:'token',token:token||'',figmaToken:figmaToken||''});break;
 }
 case 'settings':{
  if(!['www.wrike.com','app-eu.wrike.com','app-us2.wrike.com'].includes(msg.host))throw Error('Choose a supported Wrike data center.');
  if(msg.token!==undefined){if(msg.token.trim())await figma.clientStorage.setAsync('wrikeToken',msg.token.trim());else await figma.clientStorage.deleteAsync('wrikeToken');}
  if(msg.figmaToken!==undefined){if(msg.figmaToken.trim())await figma.clientStorage.setAsync('figmaToken',msg.figmaToken.trim());else await figma.clientStorage.deleteAsync('figmaToken');}
  await figma.clientStorage.setAsync('wrikeHost',msg.host);
  const token=await figma.clientStorage.getAsync('wrikeToken')||'';
  const figmaToken=await figma.clientStorage.getAsync('figmaToken')||'';
  post({type:'token',token,figmaToken});post({type:'saved',hasToken:!!token,hasFigmaToken:!!figmaToken});break;}
 case 'measureLocal':{
  // Reference boards already in this file need no network and no token.
  // loadAsync only exists on PageNode under dynamic-page access, and not on
  // every host build; the current page is already loaded either way.
  const page=figma.currentPage as unknown as {loadAsync?:()=>Promise<void>};
  if(typeof page.loadAsync==='function')await page.loadAsync();
  post({type:'references',groups:[measureLocalBoards(figma.currentPage as unknown as MeasureNode)]});break;}
 case 'preflight':post({type:'preflight',plan:await preflight(msg.draft)});break;
 case 'generate':{
  // Ground the build before anything is drawn. With no references this falls
  // back to the standing corpus, so the renderer behaves the same either way.
  // The promotion type decides which dissections apply and whether the offer or
  // the sale name leads. Hardcoding 'bump' grounded a flash sale on bump data.
  const support=campaignSupport(msg.draft.briefText);
  const g=setGrounding(support.campaignType??'bump',msg.references??[],support.leadsWith??'offer');
  post({type:'progress',message:`${support.kind} campaign; ${support.leadsWith==='sale-name'?'the sale name leads':'the offer leads'}.`
   +(support.message?' '+support.message:'')});
  // Always say which mode the build ran in. A silent fallback to the seeded
  // recipe is indistinguishable from grounding that did not work.
  // Three grounds, three messages. Branching on `grounded` alone made a build
  // with no reference at all announce "from 7 reference(s)" and name seven
  // campaigns the user never linked.
  post({type:'progress',message:g.groundMode==='references'
   // Report what each reference actually BRINGS. boardCount counts live-measured
   // boards only, and a reference answered from the plugin's own dissections has
   // none by construction -- so a working build announced "Grounded in 0
   // board(s)", which reads as a failure and has been taken for one three times.
   ?`Grounded in ${g.groups.length} reference(s): `+
     g.coverage.map(c=>c.boards
       ? `${c.name} (${c.boards} board${c.boards===1?'':'s'} measured live)`
       : c.assets
         ? `${c.name} (${c.assets} dissected asset${c.assets===1?'':'s'} across ${c.formats} format${c.formats===1?'':'s'})`
         : `${c.name} (nothing readable — this reference will not ground anything)`).join(', ')
   :g.groundMode==='corpus-nearest'
   ?`No reference supplied. Grounded in the standing corpus on its nearest campaign: `+
     `${g.nearest!.campaign} (a ${g.nearest!.campaignType})`+
     (g.nearest!.exact?`, the brief's own family.`:`, borrowed because no ${support.campaignType??'bump'} campaign is dissected.`)
   :`NOT grounded — no reference boards reached the build (received ${(msg.references??[]).length} group(s)). Using the seeded recipe.`});
  const report=await buildCampaign(msg.draft,message=>post({type:'progress',message}));
  // Record what grounded the run on the page, so a board can be traced back to
  // the references it was measured from.
  if(msg.references&&msg.references.length){
   const page=await figma.getNodeByIdAsync(report.pageId);
   if(page&&page.type==='PAGE')page.setSharedPluginData('sacCampaign','references',JSON.stringify(
    msg.references.map(g=>({fileKey:g.fileKey,name:g.name,boards:g.boards.length}))));
  }
  post({type:'result',report});break;}
 case 'recreate':{
  // Rebuild reference boards from their own dissections. No brief, no
  // grounding, no variation -- the fidelity check that has to pass before any
  // question about what may vary is worth asking.
  const boards:RecreatedBoard[]=[];
  for(const fileKey of msg.fileKeys){
   const board=recreateBoard(fileKey);
   if(!board){post({type:'progress',message:'No dissection for '+fileKey+'; skipped.'});continue;}
   post({type:'progress',message:`Rebuilding ${board.campaign} — ${board.assets.length} deliverables of ${board.totalAssets} assets…`});
   const out=await recreateBoardOnPage(board,message=>post({type:'progress',message}));
   boards.push({campaign:board.campaign,pageId:out.pageId,requested:board.assets.length,
    built:out.built,totalAssets:board.totalAssets,notes:out.notes});
  }
  post({type:'recreated',boards});break;}
 case 'focus':{const n=await figma.getNodeByIdAsync(msg.nodeId);if(n&&'visible'in n){let page:BaseNode|null=n;while(page&&page.type!=='PAGE')page=page.parent;if(page&&page.type==='PAGE'&&page.id!==figma.currentPage.id)await figma.setCurrentPageAsync(page as PageNode);figma.currentPage.selection=[n];figma.viewport.scrollAndZoomIntoView([n]);}break;}
 }}catch(e){post({type:'error',message:msg.type+' failed: '+errorMessage(e)});}finally{busy=false;}
};
