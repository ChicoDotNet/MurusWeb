// Exercise production middleware on a local listener with synthetic host headers.
// No Azure calls and no lead writes; run separate processes with both approval policies.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {request as httpRequest} from 'node:http';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]??'artifacts/publish');
const legal='Entidad QA & Asociados, S.A. de C.V.';
for(const allowed of [false,true]){
  const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');
  const port=socket.address().port;await new Promise((ok,fail)=>socket.close(e=>e?fail(e):ok()));
  const origin='http://127.0.0.1:'+port;
  const child=spawn('dotnet',['Murus.Api.dll'],{cwd:root,env:{...process.env,ASPNETCORE_URLS:origin,ASPNETCORE_ENVIRONMENT:'Production',DOTNET_ENVIRONMENT:'Production',Media__UseBlobStorage:'false',Leads__Enabled:'true',Leads__NoticeApproved:allowed?'true':'false',Leads__ResponsibleName:allowed?legal:'',Leads__PrivacyNoticeVersion:'2026-12-02-v1',Leads__Storage__TableEndpoint:'https://lcemuruscommonst.table.core.windows.net/',Site__AllowIndexing:'true',Site__AllowAzureHostIndexing:allowed?'true':'false'},stdio:['ignore','pipe','pipe']});
  let log='',spawnError;
  child.on('error',e=>spawnError=e);
  for(const stream of [child.stdout,child.stderr])stream.on('data',b=>log=(log+b.toString()).slice(-16000));
  // Fetch may ignore custom Host; the low-level client preserves it.
  const request=(path,host='murus-studio.azurewebsites.net')=>new Promise((resolve,reject)=>{
    const req=httpRequest(origin+path,{headers:{Host:host},timeout:5000},res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('error',reject);
      res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:res.headers})));
    });
    req.on('timeout',()=>req.destroy(Error('QA request timed out')));
    req.on('error',reject);
    req.end();
  });
  try{
    let ready=false;
    for(let i=0;i<60;i++){
      if(spawnError)throw spawnError;
      if(child.exitCode!==null)throw Error('Server exited');
      try{if((await request('/health')).ok){ready=true;break;}}catch{}
      await new Promise(r=>setTimeout(r,500));
    }
    assert.ok(ready);
    for(const route of ['/','/servicios/','/blog/','/galeria/','/contacto/']){
      const azure=await request(route);
      assert.equal(azure.status,200);
      assert.equal(/noindex/i.test(azure.headers.get('x-robots-tag')??''),!allowed,route);
      const azureHtml=await azure.text();
      assert.match(azureHtml,/<link rel="canonical" href="https:\/\/murus-studio\.com\//);
      assert.doesNotMatch(azureHtml,/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i,'Public route must not contain static noindex: '+route);
      const official=await request(route,'murus-studio.com');
      assert.equal(official.headers.get('x-robots-tag'),null);
      await official.text();
    }
    const other=await request('/','unapproved.example.invalid');
    assert.match(other.headers.get('x-robots-tag')??'',/noindex/);
    await other.text();
    const privacy=await request('/privacidad/');
    assert.match(privacy.headers.get('x-robots-tag')??'',/noindex/);
    const html=await privacy.text();
    if(allowed){
      assert.ok(/Entidad QA &amp; Asociados/.test(html),'Legal identity must be HTML-encoded');
      assert.ok(/Aviso de privacidad integral vigente/.test(html),'Approved notice did not become current');
    }else assert.match(html,/Identidad jurídica por confirmar/);
    const config=await request('/api/config');
    assert.match(config.headers.get('x-robots-tag')??'',/noindex/);
    const body=await config.json();
    assert.equal(body.leadCaptureEnabled,allowed,'Lead capture gate must match expected approval');
    assert.equal(body.privacyNoticeVersion,allowed?'2026-12-02-v1':'');
    const missing=await request('/qa-not-found/');
    assert.equal(missing.status,404);
    assert.match(missing.headers.get('x-robots-tag')??'',/noindex/);
    await missing.text();
    console.log('Indexing and privacy runtime policy PASS; Azure host allowed:',allowed,'; no submissions made');
  }catch(e){console.error(log);throw e;}
  finally{if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit').catch(()=>{});}}
}
