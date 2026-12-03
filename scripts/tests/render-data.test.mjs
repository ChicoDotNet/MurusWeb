import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compactSource,compactMediaMap} from '../lib/render-data.mjs';
test('render projection removes archival metadata but preserves visible content and responsive variants',()=>{
  const data=compactSource([{route:'/',title:'not used',ids:['a'],nav:[{text:'Facebook',href:'https://example.com'},{text:'Inicio',href:'/'}],blocks:[{kind:'image',heading:'Hospital',alt:'Entrada',local:'/media/a.webp',url:'https://example.com/original',originalName:'original.jpg',variants:[{local:'/media/b.webp',width:480,height:300}]}]}]);
  assert.equal(data[0].blocks[0].alt,'Entrada');
  assert.equal(data[0].blocks[0].variants[0].width,480);
  assert.equal(data[0].blocks[0].url,undefined);
  assert.equal(data[0].blocks[0].originalName,undefined);
  assert.equal(data[0].nav.length,1);
});
test('media lookup includes verified cover and excludes unrelated captured files',()=>{
  const cover='https://murus-studio.com/wp-content/uploads/2023/09/cropped-T-11-1.jpg';
  const result=compactMediaMap({[cover]:{kind:'image',local:'/media/cover.webp'},'https://murus-studio.com/wp-content/uploads/other.jpg':{kind:'image',local:'/media/other.webp'}});
  assert.deepEqual(Object.keys(result),[cover]);
});
