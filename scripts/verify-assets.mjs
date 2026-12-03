import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256, mediaFile } from './lib/asset-names.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=path.join(root,'src/Murus.Web/public/media');
const source=JSON.parse(await readFile(path.join(root,'src/Murus.Web/src/generated/source.json'),'utf8'));
const report=JSON.parse(await readFile(path.join(root,'artifacts/source/optimized-manifest.json'),'utf8'));
const expected=new Map();
for(const e of report.assets)for(const a of [e.display,...e.variants])expected.set(mediaFile(a.local),a.sha256);
const errors=[];
for(const name of report.publicFiles){
  try{
    if(!expected.has(name)||sha256(await readFile(path.join(dir,name)))!==expected.get(name))errors.push('Hash mismatch: '+name);
  }catch(e){errors.push('Missing: '+name);}
}
for(const page of source)for(const b of page.blocks??[]){
  if(!b.local)continue;
  for(const local of [b.local,...(b.variants??[]).map(v=>v.local)]){
    if(!expected.has(mediaFile(local)))errors.push('Unmapped: '+local+' ('+page.route+')');
  }
}
const actual=await readdir(dir);
const extras=actual.filter(name=>!report.publicFiles.includes(name));
if(extras.length)errors.push('Unlisted public media: '+extras.length+'; review before production package.');
const summary={routes:source.map(p=>({route:p.route,images:p.blocks.filter(b=>b.kind==='image'&&b.local).length,unmapped:p.blocks.filter(b=>b.kind==='image'&&!b.local).length})),captureFailures:report.captureFailures?.length??0,errors};
console.log(JSON.stringify(summary,null,2));
if(errors.length||summary.captureFailures)process.exitCode=1;
