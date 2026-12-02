import {test,expect} from '@playwright/test';
test('project lightbox supports modal navigation, Escape and focus restoration',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/galeria/');
  const carousel=page.getByRole('group',{name:/Imágenes: Concurso GILSA/}).first();
  const trigger=carousel.locator('.carousel-track a').first();
  await expect(trigger).toHaveAttribute('aria-haspopup','dialog');
  await trigger.click();
  const dialog=page.getByRole('dialog',{name:'Concurso GILSA'});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('status')).toHaveText('Imagen 1 de 9');
  await expect(dialog.getByRole('button',{name:'Imagen anterior ampliada'})).toBeDisabled();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('status')).toHaveText('Imagen 2 de 9');
  await dialog.getByRole('button',{name:'Imagen anterior ampliada'}).click();
  await expect(dialog.getByRole('status')).toHaveText('Imagen 1 de 9');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
test('gallery link remains usable without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try{
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:4173/galeria/');
    const link=page.getByRole('group',{name:/Imágenes: Concurso GILSA/}).first().locator('.carousel-track a').first();
    await expect(link).toHaveAttribute('href',/^\/media\//);
    await expect(link).toHaveAttribute('target','_blank');
    await expect(link).not.toHaveAttribute('aria-haspopup','dialog');
  }finally{await context.close();}
});
