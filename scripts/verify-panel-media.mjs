import {readFile,access} from 'node:fs/promises';
import assert from 'node:assert/strict';
const manifest=JSON.parse(await readFile('artifacts/source/optimized-manifest.json','utf8'));
const html=await readFile('src/Murus.Web/dist/index.html','utf8');
const panels=[...html.matchAll(/<div class="home-panel" data-panel="([^"]+)"><img[^>]*>/g)];
assert.deepEqual(panels.map(p=>p[1]),['/','/servicios/','/blog/','/galeria/','/contacto/']);
for(const panel of panels){
  const paths=[...new Set(panel[0].match(/\/media\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)/gi))];
  assert.ok(paths.length>0,panel[1]);
  for(const file of paths){
    assert.ok(manifest.publicFiles.includes(file.slice(7)),file);
    await access('src/Murus.Web/dist'+file);
  }
}
console.log('Five home panels and verified Blob derivatives: PASS');
