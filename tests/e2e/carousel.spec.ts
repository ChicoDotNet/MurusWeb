import {test,expect} from '@playwright/test';
test('project gallery offers keyboard and pointer navigation without vertical image wall',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/galeria/');
  const carousel=page.getByRole('group',{name:/Imágenes: Concurso GILSA/}).first();
  await expect(carousel).toBeVisible();
  const track=carousel.locator('.carousel-track');
  await expect(track.locator('img').first()).toBeVisible();
  expect(await track.evaluate(e=>e.scrollWidth)).toBeGreaterThan(await track.evaluate(e=>e.clientWidth));
  await carousel.getByRole('button',{name:'Imagen siguiente'}).click();
  await expect.poll(()=>track.evaluate(e=>e.scrollLeft)).toBeGreaterThan(10);
  await track.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(()=>track.evaluate(e=>e.scrollLeft)).toBeLessThan(5);
});
