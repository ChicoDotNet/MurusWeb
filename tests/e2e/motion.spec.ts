import {test,expect} from '@playwright/test';
test('desktop portfolio parallax and below-fold reveal do not hide SSR content',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-motion-ready','true');
  const hero=page.locator('.hero .hero-image');
  await expect(hero).toBeVisible();
  const start=await hero.evaluate(e=>getComputedStyle(e).transform);
  await page.evaluate(()=>scrollTo({top:260,behavior:'instant'}));
  await expect.poll(()=>hero.evaluate(e=>getComputedStyle(e).transform)).not.toBe(start);
  const heading=page.locator('#servicios .editorial-section h3').first();
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveAttribute('data-motion-revealed','true');
  await expect(heading).toBeVisible();
});
test('reduced motion keeps content and disables parallax/reveal',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-motion-ready','reduced');
  await page.evaluate(()=>scrollTo({top:260,behavior:'instant'}));
  expect(await page.locator('.hero .hero-image').evaluate(e=>getComputedStyle(e).transform)).toBe('none');
  const heading=page.locator('#servicios .editorial-section h3').first();
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();
  await expect(heading).not.toHaveAttribute('data-motion-revealed','true');
});
test('motion preference can change without reloading',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/servicios/');
  await expect(page.locator('html')).toHaveAttribute('data-motion-ready','true');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('html')).toHaveAttribute('data-motion-ready','reduced');
  await expect(page.getByRole('heading',{name:'¿Qué hacemos?'})).toBeVisible();
});
