// Check the extracted portable desktop ZIP against the bytes it was built
// from: the commit, the platform and every shipped renderer file.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const dir=process.argv[2],commit=process.argv[3];
const build=JSON.parse(readFileSync(join(dir,'build.json'),'utf8'));
assert.equal(build.commit,commit,'build.json commit');
assert.equal(build.electron,'45.7.0');
assert.match(build.platform,/^(win32|darwin|linux)$/);
const app=build.platform==='darwin'
  ?join(dir,'Quisqueya.app','Contents','Resources','app')
  :join(dir,'resources','app');
for(const entry of build.web.entries){
  const file=entry.path.replaceAll('\\','/');
  const bytes=readFileSync(join(app,'dist',file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,file);
}
for(const name of ['main.cjs','package.json','catalog.json'])assert(readFileSync(join(app,name)).length);
console.log({platform:build.platform,version:build.version,files:build.web.entries.length,commit});
