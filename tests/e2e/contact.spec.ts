import { test,expect } from '@playwright/test';
test('form remains disabled when the server does not accept leads',async({page})=>{
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
  await page.goto('/contacto/');
  await expect(page.getByRole('button',{name:'Enviar mensaje'})).toBeDisabled();
});
test('valid contact reaches the API and displays confirmed success',async({page})=>{
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:true,privacyNoticeVersion:'test-v1'}}));
  let sent=0;
  await page.route('**/api/leads',async r=>{
    const body=r.request().postDataJSON();
    expect(body.name).toBe('Persona Prueba');
    expect(body.privacyAccepted).toBe(true);
    expect(body.privacyNoticeVersion).toBe('test-v1');
    expect(body.requestId).toMatch(/^[a-f0-9-]{36}$/);
    sent++;
    await r.fulfill({status:201,json:{id:body.requestId}});
  });
  await page.goto('/contacto/');
  await page.getByLabel('Nombre completo').fill('Persona Prueba');
  await page.getByLabel('Correo electrónico').fill('test@example.com');
  await page.getByLabel('Teléfono',{exact:true}).fill('+52 5512345678');
  await page.getByLabel('Mensaje',{exact:true}).fill('Proyecto de prueba');
  await page.getByLabel('He leído y acepto el aviso de privacidad.').check();
  await page.getByRole('button',{name:'Enviar mensaje'}).click();
  await expect(page.getByRole('status')).toContainText('Tu mensaje fue recibido');
  expect(sent).toBe(1);
});
