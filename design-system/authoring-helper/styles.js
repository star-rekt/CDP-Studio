async function createFoundationStyles(defs) {
  const collections=await figma.variables.getLocalVariableCollectionsAsync();
  if(!collections.some(c=>c.id==='VariableCollectionId:157:2'))throw Error('Open Figma_Automation_tests; this helper only targets its SAC foundations.');
  const fonts=[...new Map(defs.map(d=>[d.family+'/'+d.style,{family:d.family,style:d.style}])).values()];
  await Promise.all(fonts.map(f=>figma.loadFontAsync(f)));
  const existing=await figma.getLocalTextStylesAsync();const result={};
  for(const d of defs){
    const name='SAC v1/'+d.name;
    const s=existing.find(s=>s.name===name)||figma.createTextStyle();
    s.name=name;s.fontName={family:d.family,style:d.style};s.fontSize=d.size;
    s.lineHeight={unit:'PIXELS',value:d.lineHeight};s.letterSpacing={unit:'PERCENT',value:d.name==='Eyebrow'?6:0};
    s.description='SAC foundation v1. '+(d.name.startsWith('Documentation')?'Documentation only.':'Proposed artwork type scale; adapt with format-specific component variants. Quiet Sans follows CHILLY20 references; Sofia Pro follows SAC site guidance.');
    result[d.name]=s.id;
  }
  return result;
}
