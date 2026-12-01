// Consume existing capture; never re-download or overwrite original bytes.
import { readFile, writeFile, mkdir, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { sha256, descriptiveStem, namedFile, mediaFile } from './lib/asset-names.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const sourceDir = path.join(root,'artifacts/source');
const publicDir = path.join(root,'src/Murus.Web/public/media');
const archiveDir = path.join(sourceDir,'original-media');
const sourcePath = path.join(root,'src/Murus.Web/src/generated/source.json');
const source = JSON.parse(await readFile(sourcePath,'utf8'));
const manifest = JSON.parse(await readFile(path.join(sourceDir,'manifest.json'),'utf8'));
if(!Array.isArray(source)||!Array.isArray(manifest.assets)||!manifest.assets.length)throw Error('Missing valid source capture.');
await mkdir(archiveDir,{recursive:true});
const contexts = new Map();
for (const page of source) for (const block of page.blocks ?? []) if (block.url) {
  const list=contexts.get(block.url)??[];
  list.push({route:page.route,heading:block.heading,alt:block.alt}); contexts.set(block.url,list);
}
let previous=null;
try { previous=JSON.parse(await readFile(path.join(sourceDir,'optimized-manifest.json'),'utf8')); } catch(e) { if(e.code!=='ENOENT')throw e; }
const sorted=[...manifest.assets].sort((a,b)=>a.url.localeCompare(b.url));
const byContent=new Map(), byUrl=new Map(), failures=[], entries=[], backups=new Map();
const publicFiles=new Set(), review=[];
async function writeVerified(target,bytes) {
  try {
    await writeFile(target,bytes,{flag:'wx'});
  } catch(e) {
    if(e.code!=='EEXIST')throw e;
    if(sha256(await readFile(target))!==sha256(bytes))throw Error('Filename collision: '+path.basename(target));
  }
}
async function originalBytes(asset) {
  const filename=mediaFile(asset.local);
  const from=path.join(publicDir,filename), saved=path.join(archiveDir,filename);
  let bytes;
  try { bytes=await readFile(saved); } catch(e) { if(e.code!=='ENOENT')throw e; bytes=await readFile(from); }
  if(sha256(bytes)!==asset.sha256)throw Error('Original checksum mismatch: '+filename);
  await writeVerified(saved,bytes);
  backups.set(filename,{from,saved,digest:asset.sha256});
  return bytes;
}
for(const asset of sorted){
  try{
    const bytes=await originalBytes(asset);
    const key=asset.sha256+path.extname(mediaFile(asset.local));
    let entry=byContent.get(key);
    if(!entry){
      // Prefer an actual original label or captured alt/heading from any identical image URL.
      const aliases=sorted.filter(a=>a.sha256===asset.sha256&&path.extname(mediaFile(a.local))===path.extname(mediaFile(asset.local)));
      const preferred=aliases.find(a=>descriptiveStem(a).startsWith('murus-studio-')&&descriptiveStem(a)!=='murus-studio-recurso')??aliases.find(a=>contexts.has(a.url))??asset;
      const ctx=aliases.flatMap(a=>contexts.get(a.url)??[]);
      const stem=descriptiveStem(preferred,ctx);
      const ext=path.extname(mediaFile(asset.local));
      const filename=namedFile(stem,asset.sha256,ext);
      const original={local:'/media/'+filename,sha256:asset.sha256,bytes:bytes.length,mime:asset.mime};
      const variants=[];
      let display=original;
      if(/^image\/(?:jpeg|png|webp|avif)$/.test(asset.mime)){
        const meta=await sharp(bytes,{limitInputPixels:80_000_000}).metadata();
        if((meta.pages??1)===1&&meta.width&&meta.height){
          const rotated=[5,6,7,8].includes(meta.orientation??1);
          const width=rotated?meta.height:meta.width, height=rotated?meta.width:meta.height;
          const sizes=[...new Set([480,768,1200,1920].map(w=>Math.min(w,width)))].sort((a,b)=>a-b);
          for(const w of sizes){
            const {data,info}=await sharp(bytes,{limitInputPixels:80_000_000}).rotate()
              .resize({width:w,withoutEnlargement:true}).webp({quality:86,effort:4}).toBuffer({resolveWithObject:true});
            const hash=sha256(data);
            const name=namedFile(stem+'-'+info.width+'w',hash,'.webp');
            // At the original resolution never substitute a larger file for an already efficient original.
            if(info.width===width&&data.length>=bytes.length){
              await writeVerified(path.join(publicDir,filename),bytes);
              variants.push({...original,width,height}); publicFiles.add(filename);
            } else {
              await writeVerified(path.join(publicDir,name),data);
              variants.push({local:'/media/'+name,sha256:hash,bytes:data.length,mime:'image/webp',width:info.width,height:info.height});
              publicFiles.add(name);
            }
          }
          display=variants.at(-1)??original;
        }
      }
      if(!variants.length){await writeVerified(path.join(publicDir,filename),bytes);publicFiles.add(filename);}
      entry={original,display,variants,stem,archive:mediaFile(asset.local)};
      byContent.set(key,entry);
      if(stem==='murus-studio-recurso'||!ctx.some(c=>c.alt?.trim()))review.push({url:preferred.url,stem,reason:'Review descriptive filename and meaningful alt in context'});
    }
    byUrl.set(asset.url,entry);
    entries.push({url:asset.url,...entry});
  }catch(e){failures.push({url:asset.url,error:String(e.message)});}
}
if(failures.length){
  await writeFile(path.join(sourceDir,'optimization-failures.json'),JSON.stringify(failures,null,2));
  throw Error('Optimization failed for '+failures.length+' assets; source mapping unchanged. See optimization-failures.json.');
}
const next=source.map(page=>({...page,blocks:(page.blocks??[]).map(block=>{
  const e=byUrl.get(block.url);
  if(!e)return block;
  return {...block,local:e.display.local,width:e.display.width??block.width,height:e.display.height??block.height,
    variants:e.variants.map(v=>({local:v.local,width:v.width,height:v.height})),
    originalName:mediaFile(e.original.local)};
})}));
const report={generatedAt:new Date().toISOString(),sourceAssetCount:sorted.length,uniqueOriginals:byContent.size,
  originalBytes:[...byContent.values()].reduce((s,e)=>s+e.original.bytes,0),
  displayBytes:[...byContent.values()].reduce((s,e)=>s+e.display.bytes,0),
  publicFiles:[...publicFiles].sort(),captureFailures:manifest.failures??[],review,assets:entries};
async function atomicJson(file,value) {
  const tmp=file+'.tmp';
  await writeFile(tmp,JSON.stringify(value,null,2));
  await rename(tmp,file);
}
await atomicJson(path.join(sourceDir,'optimized-manifest.json'),report);
await atomicJson(sourcePath,next);
const mediaMap=Object.fromEntries(entries.map(e=>[e.url,{kind:'image',heading:'',url:e.url,local:e.display.local,width:e.display.width,height:e.display.height,variants:e.variants.map(v=>({local:v.local,width:v.width,height:v.height}))}]));
await atomicJson(path.join(path.dirname(sourcePath),'media-map.json'),mediaMap);
// Originals have been checksum-verified and archived. Remove only old manifest-listed names
// after the new mapping exists, leaving untracked/unrecognized user files untouched.
for(const [filename,b] of backups){
  if(publicFiles.has(filename))continue;
  try{
    if(sha256(await readFile(b.from))!==b.digest)throw Error('Refusing to remove modified original: '+filename);
    await unlink(b.from);
  }catch(e){if(e.code!=='ENOENT')throw e;}
}
// Prune stale files produced by a prior run, only if still byte-identical and unreferenced.
const oldManaged=new Map();
for(const entry of previous?.assets??[])for(const v of [entry.display,...(entry.variants??[])])if(v?.local)oldManaged.set(mediaFile(v.local),v.sha256);
for(const [filename,digest] of oldManaged){
  if(publicFiles.has(filename))continue;
  const file=path.join(publicDir,filename);
  try{
    if(sha256(await readFile(file))!==digest){console.warn('Preserving modified prior file:',filename);continue;}
    await unlink(file);
  }catch(e){if(e.code!=='ENOENT')throw e;}
}
console.log(JSON.stringify({originals:report.uniqueOriginals,publicFiles:report.publicFiles.length,originalBytes:report.originalBytes,displayBytes:report.displayBytes,altReview:review.length,captureFailures:report.captureFailures.length},null,2));
