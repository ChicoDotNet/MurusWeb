// Validate every static route, its hashed hydration data and the browser bundle separation.
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dist='src/Murus.Web/dist';
const routes=['/','/servicios/','/blog/','/galeria/','/contacto/','/privacidad/','/404/'];
let galleryText='';
const icon=await readFile(join(dist,'favicon.ico'));
assert.equal(icon.readUInt16LE(2),1,'ICO image format');
assert.equal(icon.readUInt16LE(4),1,'ICO image count');
for(const route of routes){
  const html=await readFile(join(dist,route==='/404/'?'404.html':route.slice(1)+'index.html'),'utf8');
  assert.match(html,/<link rel="icon" href="\/favicon\.ico"/);
  assert.match(html,/<link rel="preload" href="\/assets\/libre-franklin-latin-wght-normal-/);
  const primary=html.match(/<img[^>]+fetchPriority="high"[^>]*>/i)?.[0];
  assert.ok(primary,'Missing high-priority primary image: '+route);
  const preload=html.match(/<link rel="preload" as="image"[^>]*>/)?.[0];
  assert.ok(preload,'Missing image preload: '+route);
  const srcset=primary.match(/\bsrcSet="([^"]+)"/i)?.[1];
  if(srcset){
    assert.ok(preload.includes('imagesrcset="'+srcset+'"'),'Responsive preload must match rendered image: '+route);
    assert.ok(preload.includes('imagesizes="100vw"'));
  }else{
    const src=primary.match(/\bsrc="([^"]+)"/i)?.[1];
    assert.ok(src&&preload.includes('href="'+src+'"'),'Preload must match image: '+route);
  }
  const file=html.match(/name="murus-render-data" content="\/assets\/(content-[a-f0-9]{24}\.json)"/)?.[1];
  assert.ok(file,'Missing hydration data: '+route);
  const data=await readFile(join(dist,'assets',file),'utf8');
  assert.equal(file,'content-'+createHash('sha256').update(data).digest('hex').slice(0,24)+'.json');
  const {pages,media}=JSON.parse(data);
  assert.ok(Array.isArray(pages)&&media&&typeof media==='object');
  if(route!=='/')assert.ok(pages.every(p=>p.route==='/'||p.route===route),'Unrelated page data: '+route);
  if(route==='/galeria/'){
    const blocks=pages.find(p=>p.route===route)?.blocks??[];
    galleryText=blocks.find(b=>b.text?.includes('Proyecto convocado por Archstorming'))?.text??'';
    assert.ok(galleryText,'Gallery source is missing');
  }
  console.log(route,Buffer.byteLength(data),'bytes of hydration data');
}
for(const file of await readdir(join(dist,'assets'))){
  if(!file.endsWith('.js'))continue;
  const code=await readFile(join(dist,'assets',file),'utf8');
  assert.ok(!code.includes(galleryText),'Gallery content leaked into shared JS: '+file);
}
console.log('Route hydration and shared bundle separation: PASS');
