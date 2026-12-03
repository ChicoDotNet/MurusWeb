import {test,expect} from '@playwright/test';
test('timeout or service failure retains contact data and reuses the same request ID',async({page})=>{
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:true,privacyNoticeVersion:'qa-v1'}}));
  const ids:string[]=[];
  await page.route('**/api/leads',async r=>{
    const body=r.request().postDataJSON();
    ids.push(body.requestId);
    if(ids.length===1)await r.fulfill({status:503,json:{title:'QA simulated failure'}});
    else await r.fulfill({status:201,json:{id:body.requestId}});
  });
  await page.goto('/contacto/');
  await page.getByLabel('Nombre completo').fill('QA sintético');
  await page.getByLabel('Correo electrónico').fill('qa@example.invalid');
  await page.getByLabel('Teléfono',{exact:true}).fill('5551234567');
  await page.getByLabel('Mensaje',{exact:true}).fill('Solicitud sintética');
  await page.getByLabel('He leído y acepto el aviso de privacidad.').check();
  await page.getByRole('button',{name:'Enviar mensaje'}).click();
  await expect(page.getByRole('status')).toContainText('No pudimos guardar');
  await expect(page.getByLabel('Mensaje',{exact:true})).toHaveValue('Solicitud sintética');
  await page.getByRole('button',{name:'Enviar mensaje'}).click();
  await expect(page.getByRole('status')).toContainText('Tu mensaje fue recibido');
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});
