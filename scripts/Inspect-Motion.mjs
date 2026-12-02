// Read-only motion inventory. Record observed states, never infer an effect from a plugin name.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve('artifacts/motion-reference');
await mkdir(out,{recursive:true});
const origins=[['original','https://murus-studio.com'],['staging','https://murus-studio.azurewebsites.net']];
const routes=[['/','home'],['/servicios/','services'],['/blog/','about'],['/galeria/','gallery'],['/contacto/','contact']];
const views=[['desktop',1440,900],['mobile',390,844]];
const rows=[];
const browser=await chromium.launch({headless:true});
const getRelease=async()=>{const r=await fetch(origins[1][1]+'/health',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Staging health '+r.status);return (await r.json()).release;};
let before,after;
try{
  before=await getRelease();
  for(const [label,origin] of origins)for(const [route,name] of routes)for(const [device,width,height] of views){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Capture only animation metadata, not page scripts, cookies, or form values.
    await page.addInitScript(()=>{
      const events=[];
      Object.defineProperty(window,'__murusMotionEvents',{value:events});
      for(const type of ['animationstart','animationend','transitionrun','transitionend']){
        document.addEventListener(type,e=>{
          if(events.length>=500)return;
          const el=e.target;
          if(!(el instanceof Element))return;
          events.push({type,time:Math.round(performance.now()),tag:el.tagName,id:el.id,classes:typeof el.className==='string'?el.className.slice(0,220):'',name:e.animationName??e.propertyName??'',scrollY:Math.round(scrollY)});
        },true);
      }
    });
    const prefix=[label,name,device].join('-');
    try{
      const response=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:60000});
      await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,5000))]));
      const inventory=await page.evaluate(()=>{
        const selected=[...document.querySelectorAll('header,nav,main article,main section,.panel-image,.custom-header-media,.elementor-element,.swiper,.swiper-container,.home-panel,.section-cover,.project-carousel')];
        const describe=el=>{
          const s=getComputedStyle(el),r=el.getBoundingClientRect();
          let settings={};try{const v=JSON.parse(el.getAttribute('data-settings')??'{}');settings=Object.fromEntries(Object.entries(v).filter(([k])=>/animation|motion|scroll|parallax|carousel|autoplay|speed|transition|slides|lightbox|background_background/i.test(k)));}catch{}
          return {tag:el.tagName,id:el.id,classes:typeof el.className==='string'?el.className.slice(0,240):'',top:Math.round(r.top+scrollY),height:Math.round(r.height),width:Math.round(r.width),position:s.position,backgroundAttachment:s.backgroundAttachment,backgroundSize:s.backgroundSize,backgroundImage:s.backgroundImage.slice(0,350),transform:s.transform,opacity:s.opacity,animationName:s.animationName,animationDuration:s.animationDuration,animationDelay:s.animationDelay,transitionProperty:s.transitionProperty,transitionDuration:s.transitionDuration,settings};
        };
        const relevant=selected.map(describe).filter(x=>x.id||Object.keys(x.settings).length||x.animationName!=='none'||x.backgroundAttachment!=='scroll'||x.backgroundImage!=='none'||/panel|carousel|swiper|hero|header|navigation/.test(x.classes)).slice(0,250);
        const controls=[...document.querySelectorAll('button,[role=button],.swiper-button-next,.swiper-button-prev,.elementor-swiper-button,.elementor-custom-embed-play')].slice(0,60).map(e=>({tag:e.tagName,classes:typeof e.className==='string'?e.className.slice(0,180):'',label:e.getAttribute('aria-label')??e.textContent?.trim().slice(0,90),title:e.getAttribute('title')}));
        const videos=[...document.querySelectorAll('iframe[src],iframe[data-src],.elementor-widget-video,.elementor-custom-embed-image-overlay,[data-video-id],a[href*="youtube"],a[href*="youtu.be"],a[href*="vimeo"]')].slice(0,30).map(e=>({tag:e.tagName,classes:typeof e.className==='string'?e.className.slice(0,180):'',src:e.getAttribute('src')??e.getAttribute('data-src')??e.getAttribute('href'),videoId:e.getAttribute('data-video-id'),background:getComputedStyle(e).backgroundImage.slice(0,350)}));
        return {elements:relevant,controls,videos,stylesheets:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>({id:e.id,href:e.getAttribute('href')?.split('?')[0]})),height:document.documentElement.scrollHeight};
      });
      // Capture initial view and checkpoints around the first two meaningful panel boundaries.
      const checkpoints=await page.evaluate(()=>{
        const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
        const panels=[...document.querySelectorAll('.panel-image,.home-panel,.section-cover,.elementor-widget-video')].map(e=>Math.round(e.getBoundingClientRect().top+scrollY)).filter(y=>y>innerHeight/2);
        return [...new Set([0,Math.min(max,Math.round(innerHeight*.55)),Math.min(max,Math.round(innerHeight*1.1)),...panels.slice(0,2).flatMap(y=>[Math.max(0,y-Math.round(innerHeight*.6)),Math.min(max,y+Math.round(innerHeight*.15))])])].sort((a,b)=>a-b).slice(0,7);
      });
      const states=[];
      for(let i=0;i<checkpoints.length;i++){
        await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),checkpoints[i]);
        await page.waitForTimeout(120);
        const sample=async()=>page.evaluate(()=>{
          const visible=[...document.querySelectorAll('header,nav,.panel-image,.custom-header-media,.elementor-element,.home-panel,.section-cover,.hero-image,.project-carousel')].filter(e=>{const r=e.getBoundingClientRect();return r.height>0&&r.bottom>0&&r.top<innerHeight;}).slice(0,45);
          return {y:Math.round(scrollY),elements:visible.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {tag:e.tagName,id:e.id,classes:typeof e.className==='string'?e.className.slice(0,160):'',top:Math.round(r.top),height:Math.round(r.height),transform:s.transform,opacity:s.opacity,backgroundAttachment:s.backgroundAttachment,backgroundPosition:s.backgroundPosition};}),animations:document.getAnimations().slice(0,30).map(a=>({state:a.playState,name:a.animationName??'',time:typeof a.currentTime==='number'?Math.round(a.currentTime):null}))};
        });
        const early=await sample();
        await page.waitForTimeout(650);
        const settled=await sample();
        if(i===0||i===2||i===checkpoints.length-1)await page.screenshot({path:resolve(out,prefix+'-'+i+'.png'),timeout:15000});
        states.push({early,settled});
      }
      const events=await page.evaluate(()=>window.__murusMotionEvents??[]);
      rows.push({label,route,device,status:response?.status()??0,inventory,states,events,errors});
    }catch(e){rows.push({label,route,device,error:String(e.message),errors});}
    finally{await page.close();}
  }
  after=await getRelease();
}finally{
  await browser.close();
  await writeFile(resolve(out,'report.json'),JSON.stringify({scope:'observed public motion, no form submissions',stagingBefore:before,stagingAfter:after,rows},null,2));
}
console.log('Motion inventory',JSON.stringify(rows.map(r=>({label:r.label,route:r.route,device:r.device,status:r.status,settings:r.inventory?.elements.filter(e=>Object.keys(e.settings).length).length,events:r.events?.length,error:r.error}))));
if(before!==after||rows.length!==20||rows.some(r=>r.error||r.status!==200))process.exitCode=1;
