import { test,expect } from '@playwright/test';
test('sticky menu returns to the bottom of the hero after link click and scroll back',async({page})=>{
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
  await page.goto('/');
  const nav=page.getByRole('navigation',{name:'Principal'});
  const before=await nav.boundingBox();expect(before!.y).toBeGreaterThan(100);
  await nav.getByRole('link',{name:'Galería'}).click();
  await expect.poll(async()=>Math.abs((await nav.boundingBox())!.y)).toBeLessThan(2);
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect.poll(async()=>Math.abs((await nav.boundingBox())!.y-before!.y)).toBeLessThan(2);
});
test('main content exists even with JavaScript disabled',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:4173/galeria/');
  await expect(page.getByRole('heading',{name:'Galería',exact:true}).first()).toBeVisible();
  await expect(page.getByText('Hospital Dalinde')).toBeVisible();
  await context.close();
});

test('mobile menu remains usable and closes after choosing a section',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const menu=page.locator('.mobile-nav summary');
  const disclosure=page.locator('.mobile-nav');
  await expect(menu).toBeVisible();
  await menu.click();
  await expect(disclosure).toHaveAttribute('open','');
  await page.getByRole('navigation',{name:'Principal'}).getByRole('link',{name:'Galería'}).click();
  await expect(disclosure).not.toHaveAttribute('open','');
  await expect.poll(async()=>Math.abs((await menu.boundingBox())!.y)).toBeLessThan(4);
});
test('mobile navigation works without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:4173/servicios/');
  await page.locator('.mobile-nav summary').click();
  await expect(page.getByRole('navigation',{name:'Principal'}).getByRole('link',{name:'Contacto'})).toBeVisible();
  await context.close();
});

test('mobile navigation retains its height during delayed hydration',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/content-*.json',async route=>{await gate;await route.continue();});
  try{
    await page.goto('/servicios/',{waitUntil:'domcontentloaded'});
    const main=page.locator('main');
    const menu=page.locator('.mobile-nav summary');
    await expect(menu).toBeVisible();
    const before=(await main.boundingBox())!.y;
    await menu.click();
    await expect(page.getByRole('navigation',{name:'Principal'}).getByRole('link',{name:'Contacto'})).toBeVisible();
    await menu.click();
    release();
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    expect(Math.abs((await main.boundingBox())!.y-before)).toBeLessThan(2);
  }finally{release();}
});
