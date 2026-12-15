import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {script,words} from '../src/guion.js';
import {collection} from '../src/museo.js';
import {pieceClip} from '../src/voz.js';
export const sha=data=>createHash('sha256').update(data).digest('hex');
const registry=JSON.parse(readFileSync(new URL('../VOICE_REGISTRY.json',import.meta.url)));
const dictionary=JSON.parse(readFileSync(new URL('../PRONUNCIATION_DICTIONARY.json',import.meta.url)));
export function casting(who,i){
  const role=registry.profiles[who]?.[i?'en':'es'];
  if(!role?.voice||!Number.isFinite(role.speed))throw Error('Missing voice for '+who);
  return role;
}
const jobs=[];
for(const [i,lang] of ['es','en'].entries()){
  function add(id,who,zone,text,event,cast=who){
    const chapter=zone==null?null:zone<6?1:zone-4;
    const {voice,speed,pitch=0}=casting(cast,i);
    text=text.replace(/[«»“”"]/g,'').replace(/\s*·\s*/g,', ').replace(/\s*—\s*/g,', ')
      .replace(/ S y D /g,i?' S and D ':' ese y de ').replace(/\s+/g,' ').trim();
    for(const [name,reading] of Object.entries(dictionary[lang]))text=text.replaceAll(name,reading);
    const code=i?'en-us':'es';
    const key=sha(JSON.stringify(pitch?[id,lang,who,text,voice,speed,'kokoro-1.0-fp16',code,pitch]:[id,lang,who,text,voice,speed,'kokoro-1.0-fp16',code]));
    jobs.push({id,lang,chapter,who,cast,event,code,text,voice,speed,pitch,key,file:'public/voz/'+lang+'/'+id+'.mp3'});
  }
  for(const l of script)add(l.id,l.who,l.zone,words(l,i),l.on,l.voice??l.who);
  for(const p of collection)add(pieceClip(p.id),'memoria',p.id<30?p.id:p.id===30?0:p.id-25,p.title[i]+'. '+p.body[i],'MUSEUM');
}
export {jobs};
