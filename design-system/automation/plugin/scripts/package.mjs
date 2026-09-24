import {mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(root,'release/SAC-Campaign-Builder');
const files=['manifest.json','dist/code.js','dist/ui.html','README.md','RELEASE-CHECKS.md','docs/brand-artwork-sources.md'];
const pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
// The staging folder is generated; rebuild it so retired files cannot leak into a release.
rmSync(output,{recursive:true,force:true});
for(const file of files){const target=resolve(output,file);mkdirSync(dirname(target),{recursive:true});copyFileSync(resolve(root,file),target);}
writeFileSync(resolve(output,'checksums.json'),JSON.stringify(Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync(resolve(output,f))).digest('hex')])),null,2));
const archive=resolve(root,'release/SAC-Campaign-Builder-'+pkg.version+'.zip');
rmSync(archive,{force:true});execFileSync('/usr/bin/zip',['-q','-r',archive,'SAC-Campaign-Builder'],{cwd:dirname(output)});
console.log(archive);
