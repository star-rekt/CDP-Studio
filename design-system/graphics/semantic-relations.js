/** Structural relation validation. Spatial/aesthetic judgments remain separate. */
function validateSemanticGraph(graph,grounding) {
 const issues=[],nodes=new Map(),edgeIds=new Set();
 for(const n of graph.nodes){if(nodes.has(n.id))issues.push('Duplicate node: '+n.id);nodes.set(n.id,n);if(!grounding.semanticGraph.nodeRoles.includes(n.role))issues.push('Unknown role: '+n.role);}
 for(const edge of graph.edges){
  if(edgeIds.has(edge.id))issues.push('Duplicate edge: '+edge.id);edgeIds.add(edge.id);
  for(const key of grounding.semanticGraph.requiredEdgeFields)if(!edge[key])issues.push('Missing '+key+' on '+edge.id);
  const rule=grounding.semanticGraph.edges.find(r=>r.predicate===edge.predicate);
  const from=nodes.get(edge.fromNodeId),to=nodes.get(edge.toNodeId);
  if(!from||!to){issues.push('Unresolved endpoint: '+edge.id);continue;}
  if(!rule||!rule.from.includes(from.role)||!rule.to.includes(to.role))issues.push('Incompatible relation: '+edge.id);
 }
 for(const n of graph.nodes)if(n.requiresPurpose&&!graph.edges.some(e=>e.fromNodeId===n.id))issues.push('Graphic lacks a purpose edge: '+n.id);
 return {valid:issues.length===0,issues};
}
if(typeof module!=='undefined')module.exports={validateSemanticGraph};
