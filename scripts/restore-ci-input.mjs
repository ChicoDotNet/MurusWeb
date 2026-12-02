// Restore only the four approved metadata files from the hash-verified CI snapshot.
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]??'');
const inputs={
 'source.json':'src/Murus.Web/src/generated/source.json',
 'media-map.json':'src/Murus.Web/src/generated/media-map.json',
 'optimized-manifest.json':'artifacts/source/optimized-manifest.json',
 'package-lock.json':'package-lock.json'
};
const files=await readdir(root);
assert.deepEqual(files.sort(),Object.keys(inputs).sort(),'Unexpected CI snapshot layout');
const manifest=JSON.parse(await readFile(resolve(root,'optimized-manifest.json'),'utf8'));
assert.equal(manifest.publicFiles.length,2553,'Unexpected approved media inventory');
assert.equal(new Set(manifest.publicFiles).size,manifest.publicFiles.length);
assert.equal(manifest.captureFailures.length,0);
for(const name of manifest.publicFiles)assert.match(name,/^[a-z0-9][a-z0-9-]{0,110}-[a-f0-9]{16}\.(webp|png|jpe?g|gif|avif|mp4|webm)$/);
const lock=JSON.parse(await readFile(resolve(root,'package-lock.json'),'utf8'));
const pkg=JSON.parse(await readFile('package.json','utf8'));
for(const key of ['dependencies','devDependencies'])assert.deepEqual(lock.packages[''][key],pkg[key],key+' changed; refresh snapshot or commit updated lockfile');
for(const [name,target] of Object.entries(inputs)){
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,await readFile(resolve(root,name)));
}
console.log('Verified CI input metadata restored.');
