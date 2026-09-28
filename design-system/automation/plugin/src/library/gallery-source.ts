import catalogData from './catalog.json';

/**
 * Gallery photography resolves from the component library instead of being carried in the
 * bundle as base64. importComponentByKeyAsync reaches the component in any file subscribed
 * to the library; the node id is a same-file fallback for unpublished states.
 */
const catalog=catalogData as unknown as Record<string,{id:string;key:string}>;
const hashes=new Map<string,string>();
const nodes=new Map<string,BaseNode>();

function firstImageHash(root:BaseNode):string|null{
 const stack:BaseNode[]=[root];
 while(stack.length){
  const n=stack.pop() as BaseNode;
  if('fills' in n&&Array.isArray((n as GeometryMixin).fills))
   for(const p of (n as GeometryMixin).fills as Paint[])
    if(p.type==='IMAGE'&&p.imageHash&&p.visible!==false)return p.imageHash;
  if('children' in n)stack.push(...(n as ChildrenMixin).children);
 }
 return null;
}

async function galleryNode(id:string):Promise<BaseNode>{
 const cached=nodes.get(id);if(cached)return cached;
 const def=catalog['SC/v1/Image/Library/'+id];
 if(!def)throw Error('Unknown gallery image: '+id);
 let node:BaseNode|null=null;
 try{node=await figma.importComponentByKeyAsync(def.key);}catch{node=null;}
 if(!node)node=await figma.getNodeByIdAsync(def.id);
 if(!node)throw Error(`Gallery image ${id} is not reachable. Subscribe to the SAC library or open the source file.`);
 nodes.set(id,node);return node;
}

/** Image hash for a gallery photo, resolved once per session. */
export async function galleryHash(id:string):Promise<string>{
 const cached=hashes.get(id);if(cached)return cached;
 const hash=firstImageHash(await galleryNode(id));
 if(!hash)throw Error('Gallery component carries no image paint: '+id);
 hashes.set(id,hash);return hash;
}
