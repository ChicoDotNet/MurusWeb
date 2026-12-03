import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slug, originalStem, descriptiveStem, namedFile, mediaFile, sha256 } from '../lib/asset-names.mjs';
test('normalizes Spanish names and WordPress size suffixes',()=>{
  assert.equal(slug('Hospital Dalínde / Diseño'), 'hospital-dalinde-diseno');
  assert.equal(originalStem('https://murus-studio.com/wp-content/uploads/Centro%20de%20Salud-1024x768.jpg'),'centro-de-salud');
});
test('generic camera filename uses captured alt or heading',()=>{
  const a={url:'https://murus-studio.com/wp-content/uploads/IMG_1234.jpg'};
  assert.equal(descriptiveStem(a,[{alt:'',heading:'Hospital Dalinde'}]),'hospital-dalinde');
  assert.equal(descriptiveStem(a,[{alt:'Vestíbulo del hospital',heading:'Hospital Dalinde'}]),'vestibulo-del-hospital');
});
test('descriptive original takes precedence and hash protects collisions',()=>{
  const a={url:'https://murus-studio.com/wp-content/uploads/Jardin-Botanico.jpg'};
  assert.equal(descriptiveStem(a,[{heading:'Galería'}]),'jardin-botanico');
  const first=namedFile('Jardín Botánico',sha256('a'),'.webp');
  assert.match(first,/^jardin-botanico-[a-f0-9]{16}\.webp$/);
  assert.notEqual(first,namedFile('Jardín Botánico',sha256('b'),'.webp'));
});
test('paths cannot escape media directory',()=>{
  for(const name of ['../a.jpg','/media/../a.jpg','/media/a/b.jpg','/media/a%2Fb.jpg'])assert.throws(()=>mediaFile(name));
  assert.equal(mediaFile('/media/murus-studio-123.jpg'),'murus-studio-123.jpg');
});

test('known source cover receives a meaningful label independent of WordPress filename',()=>{
  assert.equal(descriptiveStem({url:'https://murus-studio.com/wp-content/uploads/2023/09/cropped-T-11-1.jpg'}),'murus-studio-portada-interiorismo');
  assert.equal(descriptiveStem({url:'https://murus-studio.com/wp-content/uploads/Imagen-de-WhatsApp-2023-01-18.jpg'},[{heading:'Proceso creativo'}]),'proceso-creativo');
});
