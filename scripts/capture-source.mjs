import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://murus-studio.com';
const out = path.join(root, 'artifacts/source');
const mediaDir = path.join(root, 'src/Murus.Web/public/media');
const generated = path.join(root, 'src/Murus.Web/src/generated');
await Promise.all([out, mediaDir, generated].map(p => mkdir(p, {recursive:true})));
const routes = ['/', '/servicios/', '/blog/', '/galeria/', '/contacto/'];
const browser = await chromium.launch({headless:true});
const assets = new Map();
const failures = [];
const pages = [];
const sha = value => createHash('sha256').update(value).digest('hex');
function allowed(value) {
  try {
    const u = new URL(value, origin);
    return u.protocol === 'https:' && ['murus-studio.com','www.murus-studio.com'].includes(u.hostname) &&
      !u.username && !u.password && /^\/wp-content\/uploads\//.test(u.pathname) &&
      /\.(avif|webp|png|jpe?g|gif|svg|mp4|webm|woff2?|ttf|pdf|ico)$/i.test(u.pathname)
      ? u.href : null;
  } catch { return null; }
}
function queue(url) {
  const key = allowed(url);
  if (key && !assets.has(key)) assets.set(key, null);
  return key;
}
try {
  for (const route of routes) {
    const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
    page.on('response', response => queue(response.url()));
    const response = await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:60000});
    if (!response?.ok()) throw new Error('Source route failed: '+route);
    await page.evaluate(async () => {
      for(let i=0;i<250;i++){
        window.scrollTo(0, i*700);
        await new Promise(resolve=>setTimeout(resolve,60));
        if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-2)break;
      }
      window.scrollTo(0,0);
    });
    await page.evaluate(() => document.fonts.ready);
    const snapshot = await page.evaluate(() => {
      const urls = new Set();
      const add = u => {if(u){try{urls.add(new URL(u,location.href).href)}catch{}}};
      const srcsets = value => (value||'').split(',').forEach(s=>add(s.trim().split(/\s+/)[0]));
      const bg = value => {for(const m of (value||'').matchAll(/url\(["']?([^"')]+)["']?\)/g))add(m[1])};
      for(const el of document.querySelectorAll('body *')){
        for(const a of ['src','data-src','data-lazy-src','data-original','poster','href','data-large-file'])add(el.getAttribute(a));
        for(const a of ['srcset','data-srcset','data-lazy-srcset'])srcsets(el.getAttribute(a));
        if(el instanceof HTMLImageElement)add(el.currentSrc);
        bg(getComputedStyle(el).backgroundImage);
        bg(getComputedStyle(el,'::before').backgroundImage);
        bg(getComputedStyle(el,'::after').backgroundImage);
      }
      const main = document.querySelector('.entry-content') || document.querySelector('main') || document.body;
      let heading = '';
      const blocks = [];
      const seen = new Set();
      for(const el of main.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,img,video,iframe')){
        if(el.closest('nav,footer,script,style,template'))continue;
        const tag=el.tagName.toLowerCase();
        if(/^h[1-6]$/.test(tag))heading=el.textContent.trim();
        if(tag==='img'){
          const url=el.currentSrc||el.src;
          if(!url||seen.has(url))continue;
          seen.add(url);
          blocks.push({kind:'image',heading,url,alt:el.alt,width:el.naturalWidth,height:el.naturalHeight});
        }else if(tag==='video'||tag==='iframe'){
          const url=el.getAttribute('src')||el.querySelector('source')?.src;
          if(url)blocks.push({kind:tag,heading,url:new URL(url,location.href).href});
        }else{
          const text=el.textContent.trim();
          if(text)blocks.push({kind:tag,heading,text});
        }
      }
      const nav=[...document.querySelectorAll('nav a')].map(a=>({text:a.textContent.trim(),href:a.href}));
      const links=[...document.querySelectorAll('a[href]')].map(a=>({text:a.textContent.trim(),href:a.href}));
      const style = el => {if(!el)return null;const s=getComputedStyle(el);return {font:s.fontFamily,size:s.fontSize,color:s.color,background:s.backgroundColor,position:s.position,height:el.getBoundingClientRect().height}};
      return {title:document.title,description:document.querySelector('meta[name=description]')?.content||'',urls:[...urls],blocks,nav,links,ids:[...document.querySelectorAll('[id]')].map(e=>e.id),style:{body:style(document.body),heading:style(document.querySelector('h1')),nav:style(document.querySelector('nav'))}};
    });
    snapshot.urls.forEach(queue);
    const name=route==='/'?'home':route.replaceAll('/','');
    await page.screenshot({path:path.join(out,name+'-desktop.png'),fullPage:false});
    await writeFile(path.join(out,name+'.json'),JSON.stringify(snapshot,null,2));
    pages.push({route,...snapshot});
    await page.setViewportSize({width:390,height:844});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.screenshot({path:path.join(out,name+'-mobile.png'),fullPage:false});
    await page.close();
  }
  // Download only same-site public uploads; no cookies, credentials, third-party or redirects.
  const hashes=new Map();
  const list=[...assets.keys()];
  for(let i=0;i<list.length;i+=6){
    await Promise.all(list.slice(i,i+6).map(async url=>{
      try{
        const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(90000)});
        if(!r.ok)throw new Error('HTTP '+r.status);
        const type=(r.headers.get('content-type')||'').split(';')[0].toLowerCase();
        if(!/^(image\/|video\/|font\/|application\/(pdf|font-woff|octet-stream))/.test(type))throw new Error('Unexpected MIME '+type);
        const limit=150*1024*1024;
        if(Number(r.headers.get('content-length'))>limit)throw new Error('Too large');
        const chunks=[];let size=0;
        for await(const chunk of r.body){size+=chunk.length;if(size>limit)throw new Error('Too large');chunks.push(chunk);}
        const bytes=Buffer.concat(chunks);
        const digest=sha(bytes);
        const ext=path.extname(new URL(url).pathname).toLowerCase();
        // SVG is inventoried but not served inline without review/sanitization.
        if(ext==='.svg')throw new Error('SVG requires security review');
        const key=digest+ext;
        const local=hashes.get(key)||'/media/'+key;
        if(!hashes.has(key)){await writeFile(path.join(mediaDir,key),bytes);hashes.set(key,local);}
        assets.set(url,{url,local,sha256:digest,bytes:size,mime:type});
      }catch(e){failures.push({url,error:String(e.message)});}
    }));
  }
  const manifest=[...assets.values()].filter(Boolean).sort((a,b)=>a.url.localeCompare(b.url));
  const mapped=new Map(manifest.map(a=>[a.url,a.local]));
  const content=pages.map(({route,title,description,blocks,nav,ids,style})=>({route,title,description,nav,ids,style,blocks:blocks.map(b=>({...b,local:b.url?mapped.get(b.url)||null:undefined}))}));
  await writeFile(path.join(out,'manifest.json'),JSON.stringify({capturedAt:new Date().toISOString(),assets:manifest,failures},null,2));
  await writeFile(path.join(generated,'source.json'),JSON.stringify(content,null,2));
  console.log('Pages:',pages.length,'assets:',manifest.length,'unique:',hashes.size,'failures:',failures.length);
  if(failures.length)process.exitCode=1;
}finally{await browser.close();}
