async function repairFoundationText() {
  const page=await figma.getNodeByIdAsync('154:1245');
  if(!page || page.name!=='SAC DS · 01 Foundations')throw Error('Expected foundation page missing');
  await figma.setCurrentPageAsync(page);
  const texts=page.findAllWithCriteria({types:['TEXT']});
  const fonts=[...new Map(texts.flatMap(n=>n.getStyledTextSegments(['fontName']).map(s=>[JSON.stringify(s.fontName),s.fontName]))).values()];
  await Promise.all(fonts.map(f=>figma.loadFontAsync(f)));
  for(const t of texts){t.textAutoResize='HEIGHT';t.layoutSizingHorizontal='FIXED';t.layoutSizingVertical='HUG';}
  return {mutatedNodeIds:texts.map(t=>t.id),pageId:page.id,boards:page.children.map(n=>({name:n.name,id:n.id,width:n.width,height:n.height}))};
}
