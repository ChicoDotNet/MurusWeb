import { test,expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const routes=[['/','home'],['/servicios/','servicios'],['/blog/','blog'],['/galeria/','galeria'],['/contacto/','contacto']] as const;
for(const [route,name] of routes)for(const [mode,width,height] of [['desktop',1440,900],['mobile',390,844]] as const){
  test('candidate '+name+' '+mode,async({page})=>{
    await page.setViewportSize({width,height});
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    const missing:string[]=[];
    page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).origin===new URL(page.url()).origin&&/\/(media|assets)\//.test(response.url()))missing.push(response.url());});
    await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
    await page.goto(route,{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('h1')).toHaveCount(1);
    const dir=resolve('artifacts/candidate');
    await mkdir(dir,{recursive:true});
    await page.screenshot({path:resolve(dir,name+'-'+mode+'.png'),animations:'disabled'});
    const content=page.locator('main');
    await content.scrollIntoViewIfNeeded();
    // Capture representative content without allocating a 30,000px full-page bitmap.
    await page.evaluate(()=>window.scrollBy(0,Math.min(innerHeight,600)));
    await page.screenshot({path:resolve(dir,name+'-'+mode+'-content.png'),animations:'disabled'});
    expect(errors).toEqual([]);
    expect(missing).toEqual([]);
  });
}
