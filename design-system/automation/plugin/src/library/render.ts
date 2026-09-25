import {errorMessage} from '../shared/errors';
import {catalog,type Part} from './parts';
function childInstances(node: ChildrenMixin): InstanceNode[] {
  const out: InstanceNode[] = [];
  for (const n of node.children) {
    if (n.type === 'INSTANCE') out.push(n);
    else if ('children' in n) out.push(...childInstances(n));
  }
  return out;
}
const loadedFonts=new Map<string,Promise<void>>();
export async function loadFonts(node: InstanceNode | ComponentNode | FrameNode | GroupNode): Promise<void> {
  const fonts = new Map<string, FontName>();
  for (const n of node.findAllWithCriteria({types:['TEXT']})) {
    for (const font of n.getRangeAllFontNames(0, n.characters.length)) fonts.set(JSON.stringify(font), font);
    if (n.fontName !== figma.mixed) fonts.set(JSON.stringify(n.fontName), n.fontName);
  }
  await Promise.all([...fonts.values()].map(font => {
    const key=JSON.stringify(font);
    if(!loadedFonts.has(key))loadedFonts.set(key,figma.loadFontAsync(font).catch(error=>{loadedFonts.delete(key);throw Error('Font '+font.family+' / '+font.style+': '+errorMessage(error));}));
    return loadedFonts.get(key)!;
  }));
}
export async function resolveMaster(recipe: Part): Promise<ComponentNode> {
  const def = catalog[recipe.family];
  const node = await figma.getNodeByIdAsync(def.id);
  if(node?.type==='COMPONENT'&&node.name===recipe.family&&node.key===def.key)return node;
  // This v1 runtime deliberately uses the verified local test library only.
  if (!node || node.type !== 'COMPONENT_SET' || node.name !== recipe.family) throw new Error(`Missing local library: ${recipe.family}`);
  const variant = node.children.find(n => n.type === 'COMPONENT' && Object.entries(recipe.props).every(([name, value]) => def.props[name].type !== 'VARIANT' || n.variantProperties?.[name] === value));
  if (!variant || variant.type !== 'COMPONENT') throw new Error(`No matching variant: ${recipe.family}`);
  return variant;
}
export async function apply(node: InstanceNode, recipe: Part): Promise<void> {
  const def = catalog[recipe.family];
  const current = await node.getMainComponentAsync();
  // A parent already selected the right variant; preserve omitted axes.
  if (current?.id!==def.id&&(current?.parent?.type !== 'COMPONENT_SET' || current.parent.name !== recipe.family)) node.swapComponent(await resolveMaster(recipe));
  const variants = Object.fromEntries(Object.entries(recipe.props).filter(([k]) => def.props[k].type === 'VARIANT'));
  if (Object.keys(variants).length) node.setProperties(variants);
  await loadFonts(node);
  const values = Object.fromEntries(Object.entries(recipe.props).filter(([k]) => def.props[k].type !== 'VARIANT').map(([k,v]) => [def.props[k].key,v]));
  if (Object.keys(values).length) node.setProperties(values);
  // Re-query after each swap; Figma invalidates descendants of swapped instances.
  for (const [name, child] of Object.entries(recipe.children)) {
    const matches = childInstances(node).filter(n => n.name === name);
    if (matches.length !== 1) throw new Error(`Expected one ${recipe.family}/${name}; got ${matches.length}.`);
    await apply(matches[0], child);
  }
}
