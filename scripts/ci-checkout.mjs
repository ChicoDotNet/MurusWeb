// Named-ref checkout workaround: never label a different commit as the triggering release.
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
const actual=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const expected=process.env.EXPECTED_COMMIT||process.env.GITHUB_SHA;
const match=actual===expected;
console.log('Checkout HEAD:',actual,'event/expected:',expected,'exact match:',match);
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'actual='+actual+'\nmatch='+match+'\n');
if(!match)console.log('::warning::Checkout differs from the event SHA. Tests are diagnostic only; no release artifact may be accepted.');
