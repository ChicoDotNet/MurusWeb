// Test the actual published ASP.NET Core executable, not Vite's preview router.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const root=resolve(process.argv[2]??'artifacts/publish');
const probe=createServer();
probe.listen(0,'127.0.0.1');
await once(probe,'listening');
const port=probe.address().port;
await new Promise((ok,fail)=>probe.close(e=>e?fail(e):ok()));
const origin='http://127.0.0.1:'+port;
const child=spawn('dotnet',['Murus.Api.dll'],{cwd:root,env:{...process.env,ASPNETCORE_URLS:origin,ASPNETCORE_ENVIRONMENT:'Production',DOTNET_ENVIRONMENT:'Production',Media__UseBlobStorage:'false',Leads__Enabled:'false',Leads__NoticeApproved:'false',Leads__ResponsibleName:'',Site__AllowIndexing:'false',Site__AllowAzureHostIndexing:'false'},stdio:['ignore','pipe','pipe']});
let log='',spawnError;
child.on('error',e=>{spawnError=e;});
for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{log=(log+b.toString()).slice(-16000);});
const request=(route,options={})=>fetch(origin+route,{...options,signal:AbortSignal.timeout(5000)});
try{
  let ready=false;
  for(let i=0;i<60;i++){
    if(spawnError)throw spawnError;
    if(child.exitCode!==null)throw Error('API exited before readiness');
    try{const r=await request('/health');if(r.ok&&(await r.json()).status==='ok'){ready=true;break;}}catch{}
    await new Promise(r=>setTimeout(r,500));
  }
  assert.ok(ready,'Published API did not become ready');
  for(const route of ['/','/servicios/','/blog/','/galeria/','/contacto/','/privacidad/']){
    const response=await request(route);
    assert.equal(response.status,200,route);
    assert.match(response.headers.get('content-type')??'',/text\/html/i,route);
    assert.match(response.headers.get('x-robots-tag')??'',/noindex/i,route);
    const html=await response.text();
    assert.match(html,/<h1(?:\s|>)/i,route);
    assert.doesNotMatch(html,/<title>Página no encontrada/i,route);
    assert.match(html,/<link rel="canonical" href="https:\/\/murus-studio\.com\//i,route);
    const head=await request(route,{method:'HEAD'});
    assert.equal(head.status,200,'HEAD '+route);
    console.log('GET and HEAD 200',route);
  }
  for(const route of ['/sitemap.xml','/robots.txt','/llms.txt']){
    const response=await request(route);
    assert.equal(response.status,200,route);
    await response.text();
  }
  for(const alias of ['/index.html','/servicios/index.html','/blog/index.html','/galeria/index.html','/contacto/index.html','/privacidad/index.html']){
    const redirect=await request(alias,{redirect:'manual'});
    assert.equal(redirect.status,301,alias);
    assert.equal(redirect.headers.get('location'),alias.replace('index.html',''),alias);
  }
  for(const alias of ['/servicios','/blog','/galeria','/contacto','/privacidad']){
    const redirect=await request(alias+'?qa=1',{redirect:'manual'});
    assert.equal(redirect.status,301,alias);
    assert.equal(redirect.headers.get('location'),alias+'/?qa=1',alias);
  }
  // Full media builds have a generated favicon. Fixture-only builds may omit it.
  const home=await request('/');
  if((await home.text()).includes('href="/favicon.ico"')){
    const icon=await request('/favicon.ico');
    assert.equal(icon.status,200,'favicon');
    assert.match(icon.headers.get('content-type')??'',/image\/(?:x-icon|vnd\.microsoft\.icon)/i);
    await icon.arrayBuffer();
  }
  const privacy=await request('/privacidad/');
  const privacyHtml=await privacy.text();
  assert.match(privacyHtml,/Identidad jurídica por confirmar/);
  assert.match(privacyHtml,/Derechos ARCO/);
  assert.match(privacyHtml,/2026-12-02-v1/);
  const config=await request('/api/config');
  assert.equal(config.status,200);
  assert.equal((await config.json()).leadCaptureEnabled,false);
  const disabled=await request('/api/leads',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({requestId:'00000000-0000-0000-0000-000000000001',name:'QA',email:'qa@example.invalid',phone:'5551234567',message:'Synthetic QA only',privacyAccepted:true,privacyNoticeVersion:'qa'})});
  assert.equal(disabled.status,503,'Disabled lead endpoint must not accept records');
  await disabled.text();
  const missing=await request('/qa-route-not-found/');
  assert.equal(missing.status,404);
  assert.match(await missing.text(),/<title>Página no encontrada/i);
  console.log('Published .NET smoke passed (local, Blob disabled).');
}catch(e){console.error(log);throw e;}
finally{child.kill();}
