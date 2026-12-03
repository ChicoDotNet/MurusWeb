import { defineConfig, type Plugin } from 'vite';
import { compactSource, compactMediaMap } from '../../scripts/lib/render-data.mjs';
import { basename } from 'node:path';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
// Strip unused capture metadata before it enters either browser or SSR bundles.
function compactCapturedData():Plugin{
  return {name:'murus-compact-captured-data',enforce:'pre',transform(code,id){
    if(!id.includes('/generated/')&&!id.includes('\\generated\\'))return null;
    const file=basename(id);
    if(file!=='source.json'&&file!=='media-map.json')return null;
    const json=JSON.parse(code);
    const data=file==='source.json'?compactSource(json):compactMediaMap(json);
    return {code:JSON.stringify(data),map:null};
  }};
}
export default defineConfig({
  root,
  plugins: [compactCapturedData(), react()],
  server: { proxy: { '/api': 'http://localhost:5080', '/health': 'http://localhost:5080' } },
  build: { sourcemap: false, emptyOutDir: true }
});
