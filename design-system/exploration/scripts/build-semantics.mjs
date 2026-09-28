/**
 * Mirrors the authored semantic vocabulary and compatibility rules into the plugin.
 * The plugin reads nothing under design-system/, so it needs its own copy, exactly as it
 * has for catalog.json and graphic-geometry.json. Generated -- edit the sources, not this.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE=dirname(fileURLToPath(import.meta.url));
const read=p=>JSON.parse(readFileSync(join(HERE,'..',p),'utf8'));

const vocab=read('semantic-vocabulary.json');
const rules=read('compatibility-rules.json');

const out={
 schemaVersion:'sac-semantics-0.1',
 generatedFrom:['design-system/exploration/semantic-vocabulary.json','design-system/exploration/compatibility-rules.json'],
 judgmentBoundary:rules.judgmentBoundary,
 roles:vocab.roles,
 predicates:vocab.predicates.map(p=>({predicate:p.predicate,from:p.from,to:p.to,constraints:p.constraints})),
 principles:vocab.principles.map(p=>({id:p.id,rule:p.rule,check:p.check})),
 hardRules:rules.hardRules.map(r=>({id:r.id,rule:r.rule??r.statement??''})),
 conditionalRules:rules.conditionalRules.map(r=>({id:r.id,when:r.when,then:r.then})),
 measurementTargets:rules.measurementTargets
};
const dest=join(HERE,'..','..','automation','plugin','src','library','semantics.json');
writeFileSync(dest,JSON.stringify(out,null,1)+'\n');
// The hand-authored exploration guide is mirrored verbatim; the plugin reads nothing
// under design-system/, so it needs its own copy.
const guide=read('exploration-guide.json');
writeFileSync(join(HERE,'..','..','automation','plugin','src','library','exploration-guide.json'),
 JSON.stringify(guide,null,1)+'\n');
console.log(`guide degrees ${Object.keys(guide.degrees).length} · axes ${Object.keys(guide.axes).length} · invariants ${guide.invariants.length}`);
console.log(`roles ${out.roles.length} · predicates ${out.predicates.length} · principles ${out.principles.length} · hard ${out.hardRules.length} · conditional ${out.conditionalRules.length}`);
console.log('-> plugin/src/library/semantics.json');
