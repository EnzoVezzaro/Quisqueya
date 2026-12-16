import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replaceAll('\r\n','\n');
const tag='v'+JSON.parse(read('desktop/package.json')).version;
const [,latest,...older]=read('CHANGELOG.md').split(/^## /m);
if(latest?.split('\n')[0]!==tag||older.some(entry=>entry.split('\n')[0]===tag))
  throw Error('Add a unique first entry for '+tag+' in CHANGELOG.md');
const sections=latest.split(/^### /m);
for(const language of ['Español','English']){
  const section=sections.find(s=>s.startsWith(language+'\n'));
  if(!section||!/^[-*] \S/m.test(section))
    throw Error('Missing '+language+' changes for '+tag);
}
console.log(latest.slice(tag.length).trim()+'\n\n---\n\n'+read('desktop/notes.md').trim());
