// Optional offline asset rebuild. Pass the directory with the two original
// Piper ONNX models and adjacent .json files. See MUSEO.md for provenance.
import {mkdtempSync,readFileSync,readdirSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {collection} from '../src/museo.js';

const models=[
  ['es','es_MX-ald-medium','6ca4b9bc22b3fa19792c212822186fa0f34cb73c1bdced6be83e4038aa946e10','94bd0137c7736b2b13ec5c04943e4a0a121b2793ad4bf20c64d625365839edc9'],
  ['en','en_US-ljspeech-medium','6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22','141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860']
];
const out='public/guia';
const wanted=collection.filter(p=>process.argv.length===3||process.argv.slice(3).includes(String(p.id)));
mkdirSync(out,{recursive:true});
for(const [i,[lang,name,hash,configHash]] of models.entries()){
  const model=join(process.argv[2],name+'.onnx');
  for(const [path,expected] of [[model,hash],[model+'.json',configHash]]){
    if(createHash('sha256').update(readFileSync(path)).digest('hex')!==expected)throw Error(path);
  }
  const dir=mkdtempSync(join(tmpdir(),'guia-'));
  try{
    const lines=wanted.map(p=>p.body[i].split(/(?<=[.?!]) /)[0]
      .replace(' S y D ',' ese y de ').replace('1586',i?'fifteen eighty-six':'mil quinientos ochenta y seis')
      .replace('1863',i?'eighteen sixty-three':'mil ochocientos sesenta y tres')
      .replace('1963',i?'nineteen sixty-three':'mil novecientos sesenta y tres'));
    const input=join(dir,'lines.txt');
    writeFileSync(input,lines.join('\n')+'\n');
    execFileSync('piper',['-m',model,'-i',input,'-d',dir,'--length-scale','1.03'],{stdio:'inherit'});
    const clips=readdirSync(dir).filter(n=>n.endsWith('.wav')).sort();
    if(clips.length!==lines.length)throw Error('Incomplete audio set: '+clips.length);
    for(const [index,wav] of clips.entries()){
      const id=wanted[index].id;
      execFileSync('ffmpeg',['-loglevel','error','-y','-i',join(dir,wav),'-af','loudnorm=I=-18:TP=-2:LRA=8','-ar','22050','-b:a','56k',join(out,lang+id+'.mp3')]);
    }
    console.log(lang,clips.length);
  }finally{rmSync(dir,{recursive:true,force:true});}
}
