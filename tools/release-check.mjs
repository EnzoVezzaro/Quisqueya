// Release gate for the static web build: run after `vite build`.
// Fails on debug hooks, secrets or absolute asset paths in dist/, checks the
// itch.io ZIP limits and writes a SHA-256 manifest of the exact files shipped.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const dist=join(root,'dist');
const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
const problems=[];
if(!existsSync(join(dist,'index.html'))){console.error('dist/index.html missing: run the build first');process.exit(1);}

const files=[];
(function walk(dir){
  for(const name of readdirSync(dir)){
    const path=join(dir,name),info=statSync(path);
    if(info.isDirectory())walk(path);else files.push({path:relative(dist,path),bytes:info.size,full:path});
  }
})(dist);

const forbidden=[
  ['retired storm creature',/RAYA DEL TEMPORAL|STORM RAY|temporal\.glb/i],
  ['test bridge','__OHMYGAME_PLAYTEST__'],['tuning hook','__OHMYGAME_TUNING__'],
  ['text snapshot hook','render_game_to_text'],['time-step hook','advanceTime'],
  ['bot replay','browserReplay'],['dev server client','/@vite/client'],
  ['private key','BEGIN PRIVATE KEY'],['AWS key',/AKIA[0-9A-Z]{16}/],['API secret',/sk-[A-Za-z0-9]{20,}/]
];
for(const f of files.filter(f=>/\.(js|html|json|css)$/.test(f.path))){
  const text=readFileSync(f.full,'utf8');
  for(const [label,pattern] of forbidden)
    if(typeof pattern==='string'?text.includes(pattern):pattern.test(text))problems.push(`${label} in ${f.path}`);
}
// Every art file the code names literally must ship (mayoral.png once did not).
const shipped=new Set(files.map(f=>f.path.replace(/\\/g,'/')));
for(const name of ['temporal.glb','robots.png','guardians.png','estampas.png']){
  if(shipped.has('assets/'+name))problems.push('Retired campaign art: '+name);
}
for(const f of files.filter(f=>f.path.endsWith('.js'))){
  for(const m of readFileSync(f.full,'utf8').matchAll(/assets\/([\w.-]+\.(?:png|webp|jpg|glb))/g))
    if(!shipped.has('assets/'+m[1]))problems.push(`${f.path} loads assets/${m[1]}, which the build does not ship`);
}
const html=readFileSync(join(dist,'index.html'),'utf8');
for(const m of html.matchAll(/(?:src|href)="(\/[^"]*)"/g))problems.push('absolute URL in index.html: '+m[1]);

const total=files.reduce((n,f)=>n+f.bytes,0),largest=files.reduce((a,f)=>f.bytes>a.bytes?f:a);
if(files.length>1000)problems.push(`itch.io limit: ${files.length} files (max 1000)`);
if(total>500e6)problems.push('itch.io limit: more than 500 MB extracted');
if(largest.bytes>200e6)problems.push('itch.io limit: a file over 200 MB');
for(const f of files)if(f.path.length>240)problems.push('path over 240 characters: '+f.path);

const entries=files.sort((a,b)=>a.path.localeCompare(b.path))
  .map(f=>({path:f.path,bytes:f.bytes,sha256:createHash('sha256').update(readFileSync(f.full)).digest('hex')}));
const build=createHash('sha256').update(entries.map(e=>e.path+' '+e.sha256).join('\n')).digest('hex');
mkdirSync(join(root,'release'),{recursive:true});
const manifest={name:pkg.name,version:pkg.version,build,files:entries.length,bytes:total,entries};
writeFileSync(join(root,'release',`manifest-${pkg.version}.json`),JSON.stringify(manifest,null,1));

console.log(`${pkg.name} ${pkg.version} · ${entries.length} files · ${(total/1048576).toFixed(1)} MiB · largest ${largest.path} ${(largest.bytes/1048576).toFixed(2)} MiB`);
console.log('build sha256 '+build);
if(problems.length){console.error('RELEASE CHECK FAILED\n- '+problems.join('\n- '));process.exit(1);}
console.log('release check passed');
