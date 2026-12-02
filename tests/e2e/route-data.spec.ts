import {test,expect} from '@playwright/test';
test('contact route hydrates without loading gallery content',async({page})=>{
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
  await page.goto('/contacto/');
  const dataUrl=await page.locator('meta[name="murus-render-data"]').getAttribute('content');
  expect(dataUrl).toMatch(/^\/assets\/content-[a-f0-9]{24}\.json$/);
  const data=await (await page.request.get(dataUrl!)).json();
  expect(data.pages.map((p:{route:string})=>p.route).sort()).toEqual(['/','/contacto/'].sort());
  await expect(page.getByText('Por el momento, contáctanos directamente por correo o teléfono.')).toBeVisible();
});
test('static gallery survives a failed hydration data request',async({page})=>{
  await page.route('**/assets/content-*.json',r=>r.abort());
  await page.goto('/galeria/');
  await expect(page.getByRole('heading',{name:'Galería',exact:true})).toBeVisible();
  await expect(page.getByText('Hospital Dalinde')).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Principal'}).getByRole('link',{name:'Contacto'})).toHaveAttribute('href','/contacto/');
});
