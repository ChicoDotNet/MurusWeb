// Audit the actual published .NET app with local copies of approved derivatives.
// The package was generated before this copy; never repackage this temporary audit layout.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {resolve,join} from 'node:path';
import {cp,mkdir,writeFile,rm,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const publish=resolve('artifacts/publish');
const dir=resolve('artifacts/lighthouse-local');
const target=join(publish,'wwwroot','media');
await mkdir(dir,{recursive:true});
const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');
const port=socket.address().port;await new Promise((ok,fail)=>socket.close(e=>e?fail(e):ok()));
const origin='http://127.0.0.1:'+port;
let child;let log='';const rows=[];const failures=[];
try{
  await cp('src/Murus.Web/public/media',target,{recursive:true,errorOnExist:true,force:false});
  child=spawn('dotnet',['Murus.Api.dll'],{cwd:publish,env:{...process.env,ASPNETCORE_URLS:origin,ASPNETCORE_ENVIRONMENT:'Production',Media__UseBlobStorage:'false',Leads__Enabled:'false',Site__AllowIndexing:'false'},stdio:['ignore','pipe','pipe']});
  let spawnError;child.on('error',e=>spawnError=e);
  for(const stream of [child.stdout,child.stderr])stream.on('data',b=>log=(log+b.toString()).slice(-16000));
  let ready=false;
  for(let i=0;i<60;i++){
    if(spawnError)throw spawnError;
    if(child.exitCode!==null)throw Error('Published server exited: '+log);
    try{const r=await fetch(origin+'/health',{signal:AbortSignal.timeout(2000)});if(r.ok){ready=true;break;}}catch{}
    await new Promise(r=>setTimeout(r,500));
  }
  if(!ready)throw Error('Published server not ready: '+log);
  for(const [route,name] of [['/','home'],['/servicios/','servicios'],['/blog/','blog'],['/galeria/','galeria'],['/contacto/','contacto']]){
    for(const device of ['mobile','desktop']){
      const file=join(dir,name+'-'+device+'.json');
      const args=[resolve('node_modules/lighthouse/cli/index.js'),origin+route,'--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox','--quiet'];
      if(device==='desktop')args.push('--preset=desktop');
      const audit=spawn(process.execPath,args,{env:{...process.env,CHROME_PATH:chromium.executablePath()},stdio:'inherit'});
      const [code]=await once(audit,'exit');
      if(code!==0){failures.push({route,device,code});continue;}
      const lhr=JSON.parse(await readFile(file,'utf8'));
      if(lhr.runtimeError){failures.push({route,device,error:lhr.runtimeError.message});continue;}
      const score=k=>Math.round((lhr.categories[k]?.score??0)*100);
      const seoRefs=lhr.categories.seo.auditRefs.filter(r=>r.id!=='is-crawlable'&&r.weight>0&&typeof lhr.audits[r.id]?.score==='number');
      const seoWeight=seoRefs.reduce((n,r)=>n+r.weight,0);
      const seoWithoutCrawl=seoWeight?Math.round(100*seoRefs.reduce((n,r)=>n+r.weight*lhr.audits[r.id].score,0)/seoWeight):null;
      rows.push({route,device,seoWithoutCrawl,crawlBlocked:lhr.audits['is-crawlable']?.score===0,performance:score('performance'),accessibility:score('accessibility'),bestPractices:score('best-practices'),seo:score('seo'),lcpMs:lhr.audits['largest-contentful-paint']?.numericValue,cls:lhr.audits['cumulative-layout-shift']?.numericValue,failed:Object.values(lhr.audits).filter(a=>typeof a.score==='number'&&a.score<1&&a.scoreDisplayMode!=='informative').map(a=>({id:a.id,score:a.score,title:a.title}))});
    }
  }
}finally{
  child?.kill();
  await rm(target,{recursive:true,force:true});
  // The package already exists; invalidate the temporary publish receipt to prevent re-packaging.
  await rm(join(publish,'build-verification.json'),{force:true});
  const misses=rows.flatMap(r=>{
    const reasons=[];
    if(r.performance<95)reasons.push('performance < 95');
    if(r.accessibility<100)reasons.push('accessibility < 100');
    if(r.bestPractices<100)reasons.push('best practices < 100');
    if((r.crawlBlocked?r.seoWithoutCrawl:r.seo)!==100)reasons.push('SEO diagnostic < 100');
    if(!Number.isFinite(r.lcpMs)||r.lcpMs>2500)reasons.push('LCP > 2500 ms');
    if(!Number.isFinite(r.cls)||r.cls>0.1)reasons.push('CLS > 0.1');
    return reasons.length?[{route:r.route,device:r.device,reasons}]:[];
  });
  console.log('Budget misses (diagnostic, not production acceptance):',JSON.stringify(misses));
  await writeFile(join(dir,'summary.json'),JSON.stringify({scope:'local .NET candidate with local media, staging noindex',rows,failures,misses,targetsMet:rows.length===10&&!failures.length&&!misses.length},null,2));
}
console.table(rows.map(({failed,...r})=>r));
if(failures.length||rows.length!==10)process.exitCode=1;
