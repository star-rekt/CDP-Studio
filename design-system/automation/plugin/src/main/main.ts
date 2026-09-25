import {errorMessage} from '../shared/errors';
import {preflight,buildCampaign} from './render';
import imageBytes from '../config/image-bytes.json';
import type {UiToMain,MainToUi} from '../shared/messages';
figma.showUI(__html__,{width:480,height:760,themeColors:true,title:'SAC Campaign Builder'});
const post=(message:MainToUi)=>figma.ui.postMessage(message);
let busy=false;
figma.ui.onmessage=async(msg:UiToMain)=>{
 if(!msg||typeof msg.type!=='string')return;
 if(busy){post({type:'error',message:'A build or check is already running.'});return;}
 busy=true;
 try{switch(msg.type){
 case 'image-preview':{const data=(imageBytes as Record<string,string>)[msg.imageId];if(data)post({type:'image-preview',imageId:msg.imageId,data:'data:image/jpeg;base64,'+data});break;}
 case 'ready':{
  // Retire the old optional API credential without reading or transmitting it.
  await figma.clientStorage.deleteAsync('apiKey');await figma.clientStorage.deleteAsync('copyMode');
  const token=await figma.clientStorage.getAsync('wrikeToken');
  post({type:'init',hasToken:!!token,host:await figma.clientStorage.getAsync('wrikeHost')||'www.wrike.com'});
  if(token)post({type:'token',token});break;
 }
 case 'settings':{
  if(!['www.wrike.com','app-eu.wrike.com','app-us2.wrike.com'].includes(msg.host))throw Error('Choose a supported Wrike data center.');
  if(msg.token!==undefined){if(msg.token.trim())await figma.clientStorage.setAsync('wrikeToken',msg.token.trim());else await figma.clientStorage.deleteAsync('wrikeToken');}
  await figma.clientStorage.setAsync('wrikeHost',msg.host);const token=await figma.clientStorage.getAsync('wrikeToken')||'';post({type:'token',token});post({type:'saved',hasToken:!!token});break;
 }
 case 'preflight':post({type:'preflight',plan:await preflight(msg.draft)});break;
 case 'generate':post({type:'result',report:await buildCampaign(msg.draft,message=>post({type:'progress',message}))});break;
 case 'focus':{const n=await figma.getNodeByIdAsync(msg.nodeId);if(n&&'visible'in n){let page:BaseNode|null=n;while(page&&page.type!=='PAGE')page=page.parent;if(page&&page.type==='PAGE'&&page.id!==figma.currentPage.id)await figma.setCurrentPageAsync(page as PageNode);figma.currentPage.selection=[n];figma.viewport.scrollAndZoomIntoView([n]);}break;}
 }}catch(e){post({type:'error',message:msg.type+' failed: '+errorMessage(e)});}finally{busy=false;}
};
