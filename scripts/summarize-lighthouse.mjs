import {readFile,writeFile} from 'node:fs/promises';
import {basename,join} from 'node:path';
const [out,...files]=process.argv.slice(2);
if(!out||!files.length)throw Error('Pass output folder and explicit Lighthouse JSON files.');
const report=[];
for(const file of files){
  const lhr=JSON.parse(await readFile(file,'utf8'));
  if(lhr.runtimeError)throw Error(basename(file)+': '+lhr.runtimeError.message);
  const [site,page,device]=basename(file,'.json').split('-');
  const score=k=>Math.round((lhr.categories?.[k]?.score??0)*100);
  const audit=k=>lhr.audits?.[k]?.numericValue??null;
  const seo=lhr.categories?.seo;
  // Staging intentionally returns noindex. Report both raw and diagnostic score;
  // never substitute the diagnostic for a production score.
  const blocked=lhr.audits?.['is-crawlable']?.score===0;
  const refs=seo?.auditRefs?.filter(r=>r.id!=='is-crawlable'&&r.weight>0&&typeof lhr.audits?.[r.id]?.score==='number')??[];
  const weight=refs.reduce((n,r)=>n+r.weight,0);
  const seoWithoutCrawl=weight?Math.round(100*refs.reduce((n,r)=>n+r.weight*lhr.audits[r.id].score,0)/weight):null;
  const row={site,page,device,url:lhr.finalDisplayedUrl??lhr.finalUrl,lighthouseVersion:lhr.lighthouseVersion,
    performance:score('performance'),accessibility:score('accessibility'),bestPractices:score('best-practices'),seo:score('seo'),crawlBlocked:blocked,seoWithoutCrawl,
    lcpMs:audit('largest-contentful-paint'),cls:audit('cumulative-layout-shift'),tbtMs:audit('total-blocking-time'),
    failedAudits:Object.values(lhr.audits??{}).filter(a=>typeof a.score==='number'&&a.score<1&&a.scoreDisplayMode!=='informative').map(a=>({id:a.id,score:a.score,title:a.title,displayValue:a.displayValue}))};
  report.push(row);
}
await writeFile(join(out,'summary.json'),JSON.stringify({generatedAt:new Date().toISOString(),reports:report},null,2));
console.table(report.map(({site,page,device,performance,accessibility,bestPractices,seo,seoWithoutCrawl,lcpMs,cls,tbtMs})=>({site,page,device,performance,accessibility,bestPractices,seo,seoWithoutCrawl,LCP:Math.round(lcpMs??0),CLS:cls,TBT:Math.round(tbtMs??0)})));
const candidates=report.filter(r=>r.site==='candidate');
const misses=candidates.filter(r=>r.performance<95||r.accessibility<100||r.bestPractices<100||((r.crawlBlocked?r.seoWithoutCrawl:r.seo)??0)<100);
console.log('Candidate measurements:',candidates.length,'below target (SEO diagnostic only if crawl blocked):',misses.length);
console.log('Raw SEO must be rechecked after production indexing is enabled. Lab TBT is not field INP.');
