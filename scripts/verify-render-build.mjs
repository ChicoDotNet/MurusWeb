// Validate every static route, its hashed hydration data and the browser bundle separation.
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dist='src/Murus.Web/dist';
const routes=['/','/servicios/','/blog/','/galeria/','/contacto/','/privacidad/','/404/'];
let galleryText='';
for(const route of routes){
  const html=await readFile(join(dist,route==='/404/'?'404.html':route.slice(1)+'index.html'),'utf8');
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
