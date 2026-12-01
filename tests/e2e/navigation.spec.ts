import { test,expect } from '@playwright/test';
test('sticky menu returns to the bottom of the hero after link click and scroll back',async({page})=>{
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
