// Read-only evidence aggregation; does not activate leads or perform DNS changes.
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const read=async file=>{try{return JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));}catch{return null;}};
const [smoke,qa,lighthouse,visual,notice]=await Promise.all([
 'artifacts/staging-smoke.json','artifacts/qa-logs/release-qa.json','artifacts/lighthouse/summary.json','artifacts/deployed-comparison/report.json','src/Murus.Web/src/privacy-notice.json'
].map(read));
const expected=['home','servicios','blog','galeria','contacto'];
const measurements=lighthouse?.reports??[];
const candidates=measurements.filter(r=>r.site==='candidate');
const valid=(site,page,device)=>measurements.filter(r=>r.site===site&&r.page===page&&r.device===device).length===1;
const full=expected.every(p=>['desktop','mobile'].every(d=>valid('candidate',p,d)&&valid('original',p,d)));
const misses=candidates.filter(r=>r.performance<95||r.accessibility<100||r.bestPractices<100||((r.crawlBlocked?r.seoWithoutCrawl:r.seo)??0)<100||!Number.isFinite(r.lcpMs)||r.lcpMs>2500||!Number.isFinite(r.cls)||r.cls>0.1);
const checks=[
 {name:'Expected release served',pass:smoke?.release===head},
 {name:'Local QA passed',pass:qa?.release===head&&Array.isArray(qa.results)&&qa.results.length===6&&qa.results.every(r=>r.exitCode===0)},
 {name:'All 20 Lighthouse reports',pass:full},
 {name:'Candidate Lighthouse and lab budgets',pass:full&&misses.length===0},
 {name:'Visual comparison HTTP and browser errors',pass:Array.isArray(visual)&&visual.filter(r=>r.label==='candidate').length===10&&visual.filter(r=>r.label==='candidate').every(r=>r.status===200&&!r.error&&!r.errors?.length&&!r.failed?.length&&!r.metrics?.visibleBrokenImages?.length)},
 {name:'Privacy notice structurally approved',pass:notice?.approved===true&&typeof notice.version==='string'&&notice.version.trim().length>0}
];
const pending=['Human visual acceptance','Managed Identity storage probe and synthetic row cleanup','Explicit approval of privacy text and retention','Full real HTTP form test after approval','DNS, TLS and rollback approval','Production raw SEO and field Core Web Vitals','Telemetry and incident ownership'];
const report={release:head,checks,misses,pending,generatedAt:new Date().toISOString(),technicalReady:checks.slice(0,5).every(c=>c.pass),productionApproved:false};
await writeFile('artifacts/release-readiness.json',JSON.stringify(report,null,2));
console.table(checks);console.log('Manual gates:',pending.join('; '));
if(!report.technicalReady)process.exitCode=1;
