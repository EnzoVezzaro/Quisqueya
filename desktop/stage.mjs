import {readFileSync,writeFileSync,copyFileSync,mkdirSync,renameSync,unlinkSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {collection} from '../src/museo.js';
import {records} from '../src/fuentes.js';
import {chapters} from '../src/libro.js';
import {sourceFor} from '../src/rostros.js';

const json=file=>JSON.parse(readFileSync(file,'utf8'));
const web=json('package.json'),desktop=json('desktop/package.json');
const manifest=json('release/manifest-'+web.version+'.json');
const root=process.argv[2],commit=process.argv[3];
const platform=process.argv[4]??(existsSync(join(root,'electron.exe'))?'win32'
  :existsSync(join(root,'Electron.app'))?'darwin':existsSync(join(root,'electron'))?'linux':null);
assert.ok(platform, 'unrecognized Electron runtime in '+root);
assert.match(commit,/^[a-f0-9]{40}$/);

// Each runtime keeps the renderer in its own place: a flat resources/ folder
// on Windows and Linux, the bundle's Contents on macOS.
const bundle=platform==='darwin'?join(root,'Quisqueya.app'):root;
if(platform==='darwin')renameSync(join(root,'Electron.app'),bundle);
const resources=join(bundle,'Contents','Resources');
const dest=platform==='darwin'?join(resources,'app'):join(root,'resources','app');
mkdirSync(dest);
const files=manifest.entries.map(({path,sha256})=>{
  const file=path.replaceAll('\\','/');
  assert.match(file,/^[a-zA-Z0-9._/-]+$/);
  assert(!file.includes('..')&&!file.startsWith('/'));
  const bytes=readFileSync(join('dist',file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256);
  const target=join(dest,'dist',file);
  mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,bytes);
  return file;
});
assert.equal(collection.length,55);
assert.equal(chapters.length,25);
for(const {id} of collection)for(const lang of ['en','es'])assert(files.includes('voz/'+lang+'/museo-'+id+'.mp3'));
const {characters,sources}=json('HISTORICAL_CHARACTERS.json');
const links=[...new Set([...records,...chapters,...collection,...characters.map(p=>sourceFor(p,sources))].map(({url})=>{
  const ref=new URL(url);
  assert.equal(ref.protocol,'https:');
  assert(!ref.username&&!ref.password);
  return ref.href;
}))];
writeFileSync(join(dest,'catalog.json'),JSON.stringify({files,links}));
writeFileSync(join(root,'build.json'),JSON.stringify({platform,commit,version:desktop.version,electron:'45.7.0',web:manifest},null,2));
for(const name of ['main.cjs','package.json'])copyFileSync('desktop/'+name,join(dest,name));
copyFileSync('desktop/NOTICE.md',join(root,'NOTICE.md'));
copyFileSync('dist/fonts/PressStart2P-OFL.txt',join(root,'PressStart2P-OFL.txt'));
for(const name of ['LICENSE','LICENSES.chromium.html',platform==='win32'?'ffmpeg.dll':platform==='linux'?'libffmpeg.so':null].filter(Boolean))
  assert(readFileSync(join(root,name)).length);

if(platform==='win32'){
  unlinkSync(join(root,'resources','default_app.asar'));
  renameSync(join(root,'electron.exe'),join(root,'Quisqueya.exe'));
}else if(platform==='linux'){
  unlinkSync(join(root,'resources','default_app.asar'));
  renameSync(join(root,'electron'),join(root,'Quisqueya'));
}else{
  unlinkSync(join(resources,'default_app.asar'));
  renameSync(join(bundle,'Contents','MacOS','Electron'),join(bundle,'Contents','MacOS','Quisqueya'));
  const plist=join(bundle,'Contents','Info.plist');
  const set=(key,value)=>execFileSync('plutil',['-replace',key,'-string',value,plist]);
  set('CFBundleDisplayName','Quisqueya');
  set('CFBundleName','Quisqueya');
  set('CFBundleExecutable','Quisqueya');
  set('CFBundleIdentifier','com.enzovezzaro.quisqueya');
  set('LSApplicationCategoryType','public.app-category.games');
  set('CFBundleShortVersionString',desktop.version.replace(/-.*/,''));
  set('CFBundleVersion',(desktop.version.match(/-alpha\.(\d+)$/)||[,'0'])[1]);
  execFileSync('plutil',['-remove','ElectronAsarIntegrity',plist]);
}
console.log({platform,commit,assets:files.length,references:links.length});
