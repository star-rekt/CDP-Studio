/** Figma retains hidden alternate image branches inside instances. Traverse the
 * rendered branch explicitly instead of findAll(), which also counts alternatives. */
export type ImageTree={name:string;visible?:boolean;isMask?:boolean;fills?:readonly {type:string;visible?:boolean;opacity?:number}[]|symbol;children?:readonly ImageTree[]};
export function resolveImagePaint<T extends ImageTree>(root:T,path:string[]):{node:T;paintIndex:number;path:string[]}{
  let target:ImageTree=root;const walked:string[]=[];
  for(const name of path){
    if(target.visible===false)throw Error('Image binding enters a hidden branch: '+walked.join('/'));
    const matches=(target.children??[]).filter(n=>n.name===name);
    if(matches.length!==1)throw Error('Image path must match one direct child: '+[...walked,name].join('/'));
    target=matches[0];walked.push(name);
  }
  const matches:{node:T;paintIndex:number;path:string[]}[]=[];
  function visit(node:ImageTree,names:string[]){
    if(node.visible===false||node.isMask)return;
    if(Array.isArray(node.fills))node.fills.forEach((paint,index)=>{if(paint.type==='IMAGE'&&paint.visible!==false&&paint.opacity!==0)matches.push({node:node as T,paintIndex:index,path:names});});
    for(const child of node.children??[])visit(child,[...names,child.name]);
  }
  visit(target,walked);
  if(matches.length!==1)throw Error(JSON.stringify({code:'image_slot',path,count:matches.length,candidates:matches.map(m=>({path:m.path,paintIndex:m.paintIndex})),message:'Choose one visible, non-mask image paint. Hidden alternatives do not count.'}));
  return matches[0];
}
