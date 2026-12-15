// Builds the narrative production files from the script the game runs
// (src/guion.js) and its cinematic reels (src/cinematica.js).
//   node tools/narrativa.mjs          writes them
//   node tools/narrativa.mjs --check  fails if any is out of date
// tests/narrador.test.js runs the same check.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {script,acts,actOf,P,speakerName,words} from '../src/guion.js';
import {split,cueTime} from '../src/narrador.js';
import {reel,opening,arrival,passage,ending} from '../src/cinematica.js';
import {eraCast} from '../src/generaciones.js';
import {casting} from './voice-jobs.mjs';
import {lengths} from '../src/vozDuracion.js';

const root=fileURLToPath(new URL('..',import.meta.url));
const GENERATED='Archivo generado por `node tools/narrativa.mjs` desde [src/guion.js](../src/guion.js) y [src/cinematica.js](../src/cinematica.js). No lo edites a mano.';
const chapterOf=z=>z<6?1:z-4;
const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV'][n];
const kindName={hecho:['Hecho','Fact'],lectura:['Interpretación','Interpretation'],ficcion:['Ficción','Fiction']};
const priorityName=Object.fromEntries(Object.entries(P).map(([k,v])=>[v,k]));
const seconds=(l,lang)=>+split(words(l,lang)).reduce((t,c)=>t+cueTime(c),0).toFixed(1);
const json=v=>JSON.stringify(v,null,2)+'\n';

// The events the game sends to the director, who emits them and what they mean.
const events={
  OPENING:{source:'cinematica.js · opening',when:'Partida nueva, antes del primer control'},
  CHAPTER_INTRO:{source:'antes.js · coastVoice, tarjetas de 1492',when:'Cinemática de entrada al capítulo II, una línea por tarjeta'},
  CHAPTER_STARTED:{source:'antes.js · tarjeta de capítulo → juego',when:'Tras la tarjeta de capítulo de II–XXV'},
  ACT_STARTED:{source:'cinematica.js · arrival / passage',when:'Plano de título de acto al cruzar su primer capítulo'},
  LOCATION_DISCOVERED:{source:'narrador.js · rango de casillas (at)',when:'Yaí entra en el tramo de un lugar del capítulo I'},
  HISTORICAL_ARTIFACT_FOUND:{source:'conuco.js emit("archive")',when:'Se recoge el hallazgo del capítulo'},
  SAFE_ZONE_ENTERED:{source:'conuco.js emit("checkpoint")',when:'Se activa el punto de descanso'},
  HISTORICAL_CHARACTER_MET:{source:'conuco.js emit("npc")',when:'Se habla con la vecina o el vecino'},
  BOSS_ENCOUNTER_STARTED:{source:'conuco.js emit("guardian" | "storm" | "scales")',when:'Empieza un guardián o un jefe'},
  BOSS_DEFEATED:{source:'conuco.js emit("guardianFree" | "calm" | "current")',when:'Termina un guardián o un jefe'},
  CHAPTER_COMPLETED:{source:'antes.js · fin del área → passage(z)',when:'Cinemática de relevo entre capítulos'},
  CAMPAIGN_COMPLETED:{source:'cinematica.js · ending',when:'Fin de la campaña'}
};

function scriptMarkdown(lang){
  const L=(es,en)=>lang?en:es;
  const out=[L('# QUISQUEYA · Guion de narración · Español','# QUISQUEYA · Narration script · English'),'',
    '> '+GENERATED,'',
    L('Cada línea tiene un identificador estable compartido por los dos idiomas. «Hecho» lleva fuente; «Interpretación» se presenta como lectura; «Ficción» es inventada. «Por cotejar» significa que la fuente aún no se revisó frase por frase.',
      'Every line has a stable id shared by both languages. “Fact” carries a source; “Interpretation” is phrased as a reading; “Fiction” is invented. “To verify” means the source has not yet been checked sentence by sentence.'),''];
  const groups=new Map();
  for(const l of script){
    const key=l.on==='OPENING'?'open':l.on==='CAMPAIGN_COMPLETED'?'end':l.on==='ACT_STARTED'?'act':'z'+chapterOf(l.zone);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(l);
  }
  const order=['open','act',...Array.from({length:25},(_,i)=>'z'+(i+1)),'end'];
  const titles={open:L('Apertura','Opening'),act:L('Títulos de acto','Act titles'),end:L('Final','Ending')};
  for(const key of order){
    const lines=groups.get(key);if(!lines)continue;
    let title=titles[key];
    if(!title){
      const n=+key.slice(1),z=n===1?0:n+4,act=actOf(z);
      title=`${L('Capítulo','Chapter')} ${roman(n)} · ${L('Acto','Act')} ${act.n} · ${act.title[lang]} · ${eraCast[z]}`;
    }
    out.push('## '+title,'');
    for(const l of lines){
      const tags=[kindName[l.kind][lang],l.on,'P'+l.priority];
      if(l.kind!=='ficcion')tags.push(l.review==='cotejado'?L('cotejado','verified'):L('por cotejar','to verify'));
      out.push(`**${speakerName(l.who,lang)}** · \`${l.id}\` · ${tags.join(' · ')}  `,words(l,lang)+(l.src?`  \n_${l.src}_`:''),'');
    }
  }
  return out.join('\n');
}

function reelTable(name,shots){
  const es=reel(shots,0),en=reel(shots,1);
  const out=[`## ${name}`,'',`ES ${es.length.toFixed(1)} s · EN ${en.length.toFixed(1)} s`,'','| # | Plano | Rótulo | Inicio ES | Inicio EN | Líneas |','|---|---|---|---|---|---|'];
  shots.forEach((s,i)=>out.push(`| ${i+1} | ${s.art}${s.zone!=null?' · zona '+s.zone:''}${s.handoff?' · relevo al juego':''} | ${s.label?.[0]??(s.title?'título':'')} | ${es.shots[i].start.toFixed(1)} | ${en.shots[i].start.toFixed(1)} | ${(s.lines||[]).map(id=>'`'+id+'`').join(' ')} |`));
  return out.join('\n')+'\n';
}

function cinematicMarkdown(){
  const out=['# QUISQUEYA · Guiones de cinemáticas','','> '+GENERATED,'',
    'Cada línea dura lo que su clip de voz (src/vozDuracion.js), repartido entre sus subtítulos según su longitud; una línea sin clip usa el tiempo de lectura (`cueTime`: entre 1,8 y 7 s por subtítulo). Hay pausas entre líneas. Z adelanta al siguiente subtítulo, C salta la cinemática, Esc pausa. La apertura puede repetirse desde el Archivo (capítulo 01, ABAJO, C).','',
    reelTable('Apertura · partida nueva',opening),
    reelTable('Llegada · fin del capítulo I',arrival)];
  for(let z=6;z<29;z++)out.push(reelTable(`Relevo · capítulo ${roman(chapterOf(z))} → ${roman(chapterOf(z+1))} · ${eraCast[z]} → ${eraCast[z+1]}`,passage(z)));
  out.push(reelTable('Final de campaña',ending));
  return out.join('\n');
}

function matrix(){
  const chapters=[];
  for(let n=1;n<=25;n++){
    const zones=n===1?[0,1,2,3,4,5]:[n+4],z=zones[0],act=actOf(z);
    const lines=script.filter(l=>zones.includes(l.zone)&&l.on!=='OPENING');
    const beats={};
    for(const l of lines)(beats[l.on]??=[]).push(l.id);
    chapters.push({chapter:n,roman:roman(n),zones,act:act.n,protagonist:eraCast[z],opensAct:acts.some(a=>a.from===z),
      beats,lineCount:lines.length,kinds:Object.fromEntries(['hecho','lectura','ficcion'].map(k=>[k,lines.filter(l=>l.kind===k).length])),
      passage:z>=6&&z<29?passage(z).map(s=>s.lines).flat():null});
  }
  return {generatedBy:'tools/narrativa.mjs',acts:acts.map(a=>({n:a.n,fromZone:a.from,title:{es:a.title[0],en:a.title[1]},tone:a.tone})),chapters};
}

function schema(){
  return {
    $schema:'https://json-schema.org/draft/2020-12/schema',
    title:'QUISQUEYA narration line',
    description:'Shape of every entry in src/guion.js. The director (src/narrador.js) receives game events, picks eligible lines and plays them one at a time.',
    type:'object',
    required:['id','who','priority','on','es','en','kind','zone'],
    properties:{
      id:{type:'string',pattern:'^[a-zA-Z0-9.]+$',description:'Stable id shared by both languages, audio files and the archive transcript'},
      who:{type:'string',description:'memoria (narrator), vecina, vecino, abuela or a fictional protagonist name'},
      priority:{enum:Object.values(P),description:'100 cinematic · 90 story · 80 character · 70 discovery · 60 environment · 40 optional · 20 ambient'},
      on:{enum:Object.keys(events)},
      es:{type:'string'},en:{type:'string'},
      kind:{enum:['hecho','lectura','ficcion']},
      review:{enum:['pendiente','cotejado'],description:'Only for hecho and lectura'},
      zone:{type:'integer',minimum:0,maximum:29},
      at:{type:'array',items:{type:'integer'},minItems:2,maxItems:2,description:'Tile range for LOCATION_DISCOVERED'},
      role:{type:'string',description:'Guardian role for BOSS_* lines'},
      boss:{type:'boolean',description:'May play during a boss fight'},
      src:{type:'string'}
    },
    events,
    priorities:Object.fromEntries(Object.entries(P).map(([k,v])=>[v,k])),
    density:{
      Historia:'All lines (priority ≥ 20)',
      Equilibrada:'Default: priority ≥ 60',
      Juego:'Priority ≥ 80: story, characters and cinematics only'
    },
    rules:[
      'One line at a time; 1.2 s between lines; chatter below priority 70 waits 8 s after the previous line.',
      'Lines below 80 do not start while airborne; during combat only lines ≥ 90 start; during a boss only boss lines.',
      'Combat delays new optional lines. Active narration and discovery audio continue playing.',
      'Optional and location lines expire after 16 s or when the player leaves the place; story lines wait.',
      'A line at least 20 above the current one interrupts it at the end of a subtitle.',
      'Heard lines are stored in localStorage quisqueya.voces.v1 and never repeat, except when replaying chapters from the timeline or holding the action key on a neighbor.',
      'Changing chapter drops the queue. New Game Plus forgets story lines only.'
    ]
  };
}

function continuity(){
  const chain=[];
  for(let z=0;z<30;z++){
    if(chain.at(-1)?.name===eraCast[z])chain.at(-1).toChapter=chapterOf(z);
    else chain.push({name:eraCast[z],fromChapter:chapterOf(z),toChapter:chapterOf(z)});
  }
  return {
    generatedBy:'tools/narrativa.mjs',
    motto:{es:'Esta tierra tiene memoria.',en:'This land remembers.',lines:['apertura.memoria','final.memoria']},
    narrator:{id:'memoria',name:{es:'La Memoria de Quisqueya',en:'Memory of Quisqueya'},person:'third',tense:'past, retrospective',never:['quote a historical person','invent private thoughts of real people','describe what the player can see']},
    generations:chain,
    handoffs:Array.from({length:23},(_,i)=>{const z=i+6;return {chapter:chapterOf(z),from:eraCast[z],to:eraCast[z+1],line:'c'+String(z-4).padStart(2,'0')+'.relevo',consequence:'c'+String(z-4).padStart(2,'0')+'.cierre'};}),
    islandNames:{line:'apertura.nombres',doubt:'apertura.dudas',note:'Ayití, Quisqueya and Bohío are presented as names recorded by chroniclers; «madre de todas las tierras» only as a traditional reading.'},
    storage:{heard:'quisqueya.voces.v1',density:'origen.narration',save:'quisqueya.origen.v1'}
  };
}

function audio(){
  return {
    generatedBy:'tools/narrativa.mjs',
    status:'Voz sintética provisional (Kokoro-82M, Apache-2.0) generada con tools/voces.mjs. Se sustituirá por intérpretes dominicanos (CHARACTER_VOICE_DIRECTION.md).',
    format:{container:'mp3',codec:'mp3',sampleRate:24000,channels:1,bitRate:'48k',loudness:'-16 LUFS integrated, -1.5 dBTP',path:'public/voz/{lang}/{id}.mp3'},
    lines:script.flatMap(l=>['es','en'].map((lang,i)=>({id:l.id,lang,voice:l.voice??l.who,kokoro:casting(l.voice??l.who,i).voice,file:`public/voz/${lang}/${l.id}.mp3`,
      seconds:lengths[lang][l.id]??null,estimatedSeconds:seconds(l,i),status:lengths[lang][l.id]?'sintética':'sin generar',performer:null,synthetic:true})))
  };
}

function localization(){
  return {
    generatedBy:'tools/narrativa.mjs',
    languages:['es','en'],source:'es',
    subtitleRules:{maxRows:3,maxCueCharacters:84,rowCharacters:{normal:46,large:40}},
    lines:script.map(l=>({id:l.id,es:{chars:l.es.length,cues:split(l.es).length},en:{chars:l.en.length,cues:split(l.en).length},ratio:+(l.en.length/l.es.length).toFixed(2)})),
    missing:script.filter(l=>!l.es||!l.en).map(l=>l.id)
  };
}

export function build(){
  return {
    'NARRATION_SCRIPTS/memoria.es.md':scriptMarkdown(0),
    'NARRATION_SCRIPTS/memoria.en.md':scriptMarkdown(1),
    'CINEMATIC_SCRIPTS/README.md':cinematicMarkdown(),
    'CHAPTER_NARRATIVE_MATRIX.json':json(matrix()),
    'NARRATIVE_EVENT_SCHEMA.json':json(schema()),
    'NARRATIVE_CONTINUITY.json':json(continuity()),
    'NARRATION_AUDIO_MANIFEST.json':json(audio()),
    'LOCALIZATION_MANIFEST.json':json(localization())
  };
}

export function stale(){
  return Object.entries(build()).filter(([path,text])=>{
    const full=root+'/'+path;
    return !existsSync(full)||readFileSync(full,'utf8')!==text;
  }).map(([path])=>path);
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--check')){
    const out=stale();
    if(out.length){console.error('Out of date: '+out.join(', ')+'\nRun node tools/narrativa.mjs');process.exit(1);}
    console.log('narrative files up to date');
  }else{
    for(const [path,text] of Object.entries(build())){
      const full=root+'/'+path;
      mkdirSync(dirname(full),{recursive:true});
      writeFileSync(full,text);
      console.log('wrote '+path);
    }
  }
}
