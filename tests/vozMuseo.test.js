import test from 'node:test';
import assert from 'node:assert/strict';
import {speakingPiece,stopGuide,updateGuide,readPiece} from '../src/vozMuseo.js';
import {speak,voiceBusy,holdVoice,stopVoice,followReel} from '../src/voz.js';
import {reel,opening} from '../src/cinematica.js';

function fakeAudio(t){
  const clips=[];
  const original=globalThis.Audio;
  globalThis.Audio=class {
    constructor(url){this.url=url;this.paused=true;this.currentTime=0;this.plays=0;clips.push(this);}
    play(){this.paused=false;this.plays++;return Promise.resolve();}
    pause(){this.paused=true;}
  };
  t.after(()=>{
    stopVoice();holdVoice(false);
    if(original===undefined)delete globalThis.Audio;
    else globalThis.Audio=original;
  });
  return clips;
}

test('La audioguía lee la pieza completa y los hallazgos esperan su turno',t=>{
  const clips=fakeAudio(t);
  const g={clock:1,pendingVoice:{id:0,start:0}};
  const s={g,lang:0,narration:1};
  assert.equal(updateGuide(s,false),false);
  assert.equal(clips.length,0);
  assert.equal(updateGuide(s,true),true);
  const first=clips[0];
  assert.equal(first.url,'./voz/es/museo-0.mp3');
  assert.equal(speakingPiece(),undefined);
  g.pendingVoice={id:30,start:1};
  g.clock=2;
  updateGuide(s,true);
  assert.equal(clips.length,1);
  first.onplaying();
  for(const canStart of [false,false,true]){
    assert.equal(updateGuide(s,canStart),true);
    assert.equal(speakingPiece(),0);
    assert.equal(first.paused,false);
    assert.equal(clips.length,1);
  }
  first.onended();
  assert.equal(updateGuide(s,false),false);
  updateGuide(s,true);
  assert.equal(clips.length,2);
  clips[1].onplaying();
  assert.equal(speakingPiece(),30);
  stopGuide();
  assert.equal(clips[1].paused,true);
  assert.equal(speakingPiece(),undefined);
});

test('Una voz en curso no se corta: lo automático espera, la pausa la retoma donde iba',t=>{
  const clips=fakeAudio(t);
  assert.ok(speak('apertura.memoria',0));
  assert.equal(speak('apertura.antes',0),false,'otra línea no la pisa');
  assert.equal(clips.length,1);
  // Un hallazgo automático tampoco la corta.
  const s={g:{clock:1,pendingVoice:{id:0,start:0}},lang:0,narration:1};
  updateGuide(s,true);
  assert.equal(clips.length,1);
  clips[0].currentTime=1.2;
  holdVoice(true);
  assert.equal(clips[0].paused,true);
  holdVoice(false);
  assert.equal(clips[0].paused,false);
  assert.equal(clips[0].currentTime,1.2,'retoma, no reinicia');
  assert.ok(voiceBusy());
  // Elegir una pieza en el Museo sí la reemplaza: es una decisión del jugador.
  assert.ok(readPiece({id:3},{lang:0}));
  assert.equal(clips[1].url,'./voz/es/museo-3.mp3');
});

test('En las cinemáticas la voz sigue el reloj y espera a la línea anterior',t=>{
  const clips=fakeAudio(t);
  const r=reel(opening,0);
  assert.ok(speak('apertura.yai.voz',0),'una línea de juego aún sonando');
  stopVoice();
  assert.ok(speak('c01.vecina.0',0));
  assert.equal(followReel(r,r.cues[0].start,0),true,'la cinemática espera');
  clips[1].onended();
  assert.equal(followReel(r,r.cues[0].start,0),false);
  const voiced=clips.at(-1);
  assert.equal(voiced.url,'./voz/es/apertura.memoria.mp3');
  // Avanzar dentro de la misma línea busca en el clip en vez de cortarlo.
  const second=r.cues.find(c=>c.id==='apertura.antes');
  followReel(r,second.start,0);
  const antes=clips.at(-1);
  antes.onplaying();
  const later=r.cues.filter(c=>c.id==='apertura.antes').at(-1);
  followReel(r,later.start,0);
  assert.equal(clips.at(-1),antes,'mismo clip');
  assert.ok(Math.abs(antes.currentTime-(later.start-later.lineStart))<.01);
});

test('Al acabar una voz breve o faltar el archivo, el plano mantiene silencio sin reintentos',t=>{
  const clips=fakeAudio(t);
  for(const event of ['onended','onerror']){
    const r=reel(opening,0),start=r.cues[0].start,n=clips.length;
    followReel(r,start,0);
    clips.at(-1)[event]();
    for(let i=1;i<190;i++)followReel(r,start+i/60,0);
    assert.equal(clips.length,n+1);
    assert.equal(voiceBusy(),false);
    followReel(r,r.cues[1].start,0);
    assert.equal(clips.length,n+2);
    stopVoice();
  }
});

test('Narrador y personajes tienen volúmenes propios y la guía comparte el del narrador',async t=>{
  const clips=fakeAudio(t);
  const {setVoiceLevel}=await import('../src/voz.js');
  t.after(()=>setVoiceLevel(1));
  setVoiceLevel(0,.4);
  assert.equal(speak('apertura.memoria',0),false);
  const r=reel(opening,0);
  followReel(r,r.cues.find(c=>c.id==='apertura.yai.voz').start,0);
  assert.equal(clips[0].volume,.4);
  setVoiceLevel(.75,.2);
  assert.equal(clips[0].volume,.2);
  readPiece({id:0},{lang:1});
  assert.equal(clips[1].volume,.75);
  assert.ok(clips[0].paused);
});
