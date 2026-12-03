// Sequential browser evidence, no load test, no lead submission, no media recapture.
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const out=resolve('artifacts/deployed-comparison');
await mkdir(out,{recursive:true});
const routes=[['/','home'],['/servicios/','servicios'],['/blog/','blog'],['/galeria/','galeria'],['/contacto/','contacto']];
const origins=[['original','https://murus-studio.com'],['candidate','https://murus-studio.azurewebsites.net']];
const report=[];
const browser=await chromium.launch({headless:true});
try{
  for(const [route,name] of routes){
    for(const [mode,width,height] of [['desktop',1440,900],['mobile',390,844]]){
      for(const [label,origin] of origins){
        const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
        const failed=new Set();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===origin)failed.add(r.status()+' '+r.url());});
        const prefix=[label,name,mode].join('-');
        let status=0;
        try{
          const response=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:60000});
          status=response?.status()??0;
          await page.evaluate(()=>document.fonts.ready);
          // Wait for visible image decode, not every image in the portfolio.
          await page.evaluate(async()=>{
            const visible=[...document.images].filter(img=>{const r=img.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0;});
            await Promise.race([Promise.allSettled(visible.map(img=>img.decode())),new Promise(r=>setTimeout(r,10000))]);
          });
          await page.screenshot({path:resolve(out,prefix+'-top.png'),animations:'disabled',timeout:30000});
          if(status===200){
            await page.evaluate(()=>window.scrollTo({top:Math.min(innerHeight,document.documentElement.scrollHeight-innerHeight),behavior:'instant'}));
            await page.waitForTimeout(350);
            await page.evaluate(async()=>{
              const visible=[...document.images].filter(img=>{const r=img.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0;});
              await Promise.race([Promise.allSettled(visible.map(img=>img.decode())),new Promise(r=>setTimeout(r,10000))]);
            });
            await page.screenshot({path:resolve(out,prefix+'-content.png'),animations:'disabled',timeout:30000});
          }
          const metrics=await page.evaluate(()=>{
            const describe=el=>{if(!el)return null;const s=getComputedStyle(el),r=el.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top+scrollY,left:r.left,font:s.fontFamily,fontSize:s.fontSize,color:s.color,background:s.backgroundColor};};
            return {title:document.title,body:describe(document.body),header:describe(document.querySelector('header')),nav:describe(document.querySelector('nav')),h1:describe(document.querySelector('h1')),headings:[...document.querySelectorAll('main h1,main h2,.entry-content h2')].map(e=>({text:e.textContent?.trim(),...describe(e)})),images:document.images.length,visibleBrokenImages:[...document.images].filter(e=>{const r=e.getBoundingClientRect();return e.complete&&e.naturalWidth===0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0;}).map(e=>e.currentSrc||e.src),documentHeight:document.documentElement.scrollHeight};
          });
          report.push({label,route,mode,status,metrics,failed:[...failed],errors});
        }catch(e){report.push({label,route,mode,status,error:String(e.message),failed:[...failed],errors});}
        finally{await page.close();}
      }
    }
  }
}finally{await browser.close();await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));}
if(report.some(r=>r.label==='candidate'&&(r.status!==200||r.error||r.failed.length||r.errors.length||r.metrics?.visibleBrokenImages.length)))process.exitCode=1;
console.log('Evidence:',out);
