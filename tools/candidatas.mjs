// Development-only comparisons. No cloning or changes to the production cast.
import {jobs,sha} from './voice-jobs.mjs';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
const [python='python3',models=homedir()+'/.cache/kokoro-onnx']=process.argv.slice(2);
const roles=new Map(jobs.filter(j=>j.lang==='es'&&j.who!=='memoria'&&j.event!=='MUSEUM').map(j=>[j.who,j]));
const mixes={
  'Yaí':[.92,.08],vecina:[.78,.04],vecino:[.08,.23],Aroa:[.84,.16],
  Inés:[.82,.08],Tomás:[.04,.42],Catalina:[.75,.2],'Simón':[.02,.14],
  Solange:[.88,.02],Jacinto:[.06,.54],Clara:[.72,.12],abuela:[.66,.06],
  Julián:[.07,.33],Ana:[.74,.26],Berto:[.12,.08],Elena:[.9,.1],Luz:[.8,.2],Mar:[.86,.09]
};
const takes=[...roles.values()].map(j=>{
  const [dora,alex]=mixes[j.who];
  const voice={ef_dora:dora,em_alex:alex,em_santa:+(1-dora-alex).toFixed(3)};
  return {who:j.who,id:j.id,voice,lang:j.lang,text:j.text,speed:j.speed,out:'voice-masters/test-'+sha(JSON.stringify([j.key,voice]))+'.wav'};
});
mkdirSync('voice-masters',{recursive:true});
mkdirSync('audicion/local',{recursive:true});
execFileSync(python,['tools/voces.py',models],{input:JSON.stringify(takes),stdio:['pipe','inherit','inherit']});
for(const t of takes)execFileSync('ffmpeg',['-y','-loglevel','error','-i',t.out,'-af','loudnorm=I=-16:TP=-1.5:LRA=9','-ar','24000','-b:a','64k','audicion/local/'+t.id+'.mp3']);
writeFileSync('audicion/local/tomas.json',JSON.stringify(takes,null,2)+'\n');
