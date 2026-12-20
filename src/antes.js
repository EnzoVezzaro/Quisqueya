import {selected,owned,comparison} from './museo.js';
import {discoveryCard} from './vitrina.js';
import {readPiece,speakingPiece} from './vozMuseo.js';
import {speak,voiceNow,voiceBusy,holdVoice,setVoiceLevel,followReel,stopVoice,clipLength} from './voz.js';
import {loadTuning} from './tuning.js';
import {artFile} from './artFiles.js';
import {loadScales} from './tributoArt.js';
import {guardianName,guardianRole,guarded} from './guardian.js';
import {destination,keepDiscovery} from './visitas.js';
import {loadStamps} from './estampas.js';
import {loadArt} from './ancestralArt.js';
import {areas as ancestral,loadWorldArt,requestIsland} from './isla.js';
import {paint,titleButton,PAUSE_ROW} from './paisaje.js';
import {voicePages,transcriptPage} from './escenas.js';
import {create,update,serialize,nearest} from './conuco.js';
import {held,pressed,endFrame,isTouch} from './input.js';
import {pollPad,setup} from './islandInput.js';
import {unlockAudio,sfx,isMusicOn,toggleMusic,playSong,mixAudio} from './audio.js';
import {recoverSave,storeSave} from './guardado.js';
import {initOptions,editOption,optionCount} from './opciones.js';
import {records,setupSources} from './fuentes.js';

import {milestone} from './legado.js';
import {chapters} from './libro.js';
import {campaign} from './siglos.js';
import {craft,chapter,pack,catalog,maxHP} from './forja.js';
import {arms,armors,shelf,forgeArm,weaponOf,armorOf,fits,armorPoints} from './equipo.js';
import {loadArms} from './armas.js';
import {loadEraArt,requestPanorama} from './eraArt.js';
import {createDirector,emit as tell,update as narrate,mark,reset as forget,hush,heardList,current as speaking} from './narrador.js';
import {byId,coastCards} from './guion.js';
import {reel,at,nextStop,relocate,opening,arrival,passage,ending} from './cinematica.js';
import {people,faceSources} from './rostrosData.js';
import {sorts,ordered,isOpen,forZone,sourceFor} from './rostros.js';

const areas=ancestral.concat(campaign(chapters));
const sourceDialog=document.querySelector('#source');
const showSource=setupSources(sourceDialog);
const pixelFont=new FontFace('Press Start 2P','url('+__PIXEL_FONT__+')');
document.fonts.add(pixelFont);
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
let store;
try {store=localStorage;} catch { /* Storage is optional. */ }
const query=new URLSearchParams(location.search);
const preview=import.meta.env.DEV && query.has('area');
let replay;
const replayReady=import.meta.env.DEV && preview && query.has('replay')
  ? import('../tests/browserReplay.js').then(m=>{replay=m.browserReplay(query.get('route')||undefined);}) : null;
const boot=preview?{save:null,note:null}:recoverSave(store);
const s={mode:'loading',areas,cover:new Image(),touch:isTouch,time:0,saved:boot.save,recovery:boot.note,
  lang:0,music:isMusicOn(),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,cursor:0,cam:0};
try{s.lang=Number(store.getItem('origen.lang'))===1?1:0;
  if(store.getItem('origen.motion')!==null)s.reduced=store.getItem('origen.motion')==='1';
}catch{}
initOptions(s,store);
mixAudio(s);setVoiceLevel(s.voiceLevel,s.dialogueLevel);
// What the narrator has already said this campaign, kept apart from the save.
let heard=[];
try{heard=JSON.parse(store.getItem('quisqueya.voces.v1')||'[]');}catch{}
s.voice=createDirector({heard:Array.isArray(heard)?heard.filter(id=>typeof id==='string'):[],density:s.narration});
function remember(){
  if(!s.voice.dirty)return;
  s.voice.dirty=false;
  write('quisqueya.voces.v1',JSON.stringify(heardList(s.voice)));
}
s.faceSort=0;s.faceIndex=0;s.facePage=0;s.faceSources=faceSources;
try{s.seenFaces=new Set((store.getItem('origen.faces')||'').split(',').filter(Boolean));}catch{s.seenFaces=new Set();}
const say=(a,b,d=2.5)=>{s.message=s.lang?b:a;s.g.notice=d;};
function write(key,val) {
  if(preview)return;
  try{store.setItem(key,val);}catch{s.volatile=true;}
}
function save(done=false){
  // Revisiting a past chapter never replaces the campaign checkpoint.
  if(s.visit)keepDiscovery(s);
  else s.saved=serialize(s.g,done);
  if(!preview&&!storeSave(store,s.saved))s.volatile=true;
  remember();
}
const reels=['opening','arrival','transition','ending'];
function preloadZone(zone){
  return zone<6?requestIsland(ancestral[zone]?.art):requestPanorama(zone);
}
function mode(next){
  if(next==='chapter'||next==='play')preloadZone(s.g.zone);
  if(s.mode==='archive')stopReading();
  if(next==='title'||reels.includes(next)||next==='chapter'){
    stopVoice();hush(s.voice);
  }
  holdVoice(next!=='play'&&!reels.includes(next));
  s.mode=next;s.time=0;s.cinemaPause=false;s.cursor=0;
  if(!reels.includes(next)){s.reel=null;s.reelEnd=null;}
  s.coastVoice=null;s.coastCut=null;
  if(next==='pause')s.newFaces=freshFaces().length;
  document.body.classList.toggle('menu',next!=='play');
  if(next==='play')playSong(s.g.boss?'tempest':s.g.guardian&&s.g.guardian.state!=='free'?'boss':s.g.council?'assembly':s.g.scales&&s.g.seals!==3?'boss':s.g.zone===5?'surge':s.g.zone<8?'roots':s.g.zone<14?'surge':s.g.zone<21?'hills':s.g.zone<24?'boss':s.g.zone<28?'sea':s.g.zone===29?'boss':'city');
  if(next==='title'||next==='arrival'||next==='opening')playSong('roots');
}
// A cinematic reel and what happens when it ends. Chapter I's inner
// transitions have nothing to say and keep their short card.
function cinema(next,shots,then){
  mode(next);
  for(const shot of shots)requestIsland(shot.art);
  s.reelShots=shots;s.reel=shots.length?reel(shots,s.lang):null;s.reelEnd=then;s.lastCue=null;
}
function endReel(){
  stopVoice();
  const then=s.reelEnd;s.reelEnd=null;then?.();
}
function load(zone,data={}) {
  s.g=create(areas[zone],zone,data);
  s.g.difficulty=s.difficulty;
  s.cam=Math.max(0,Math.min(areas[zone].cols*32-640,s.g.p.x-188));
}
function advanceZone() {
  const g=s.g;
  load(g.zone+1,{gallery:g.gallery,archive:g.archive,fruit:g.fruit,gear:g.gear});
  if(s.visit)s.g.gear=pack(g.gear,s.saved.zone);
  save();mode(s.g.zone<6?'play':'chapter');
}
function start() {
  const fresh=!s.saved;
  // A new campaign forgets what was narrated; New Game Plus replays the story beats only.
  if(fresh)forget(s.voice);
  else if(s.saved.done)forget(s.voice,true);
  if(!s.saved || s.saved.done)load(0,{gallery:s.saved?.gallery,archive:s.saved?.archive,gear:s.saved?.gear||s.g.gear});
  else load(s.saved.zone,s.saved);
  // Yaí stands on the garden floor while the opening frames her; the simulation is still paused.
  if(fresh){s.g.p.onGround=true;cinema('opening',opening,()=>mode('play'));}
  else if(s.g.arrival)cinema('arrival',arrival,advanceZone);
  else mode(s.g.zone>=6&&!s.g.bits?'chapter':'play');
  save();
  if(s.volatile)say('Guardado solo en esta sesión','Session-only save');
}
function language(){
  stopReading();
  stopVoice();
  s.voiced=null;s.coastVoice=null;
  s.lang=1-s.lang;document.documentElement.lang=s.lang?'en':'es';
  if(s.reel){const fresh=reel(s.reelShots,s.lang);s.time=relocate(s.reel,fresh,s.time);s.reel=fresh;}
  if(s.voicePage)s.voicePage=Math.min(s.voicePage,voicePages(s));
  write('origen.lang',s.lang);s.g.notice=0;
}
// The Archive's transcript pages: every line of a reached chapter, heard
// or not, so nothing the density setting leaves out is lost.
function stopReading(){
  if(s.reading||voiceNow()?.id.startsWith('museo-')){
    stopVoice();
    if(s.voice.active)s.voiced=null;
  }
  s.reading=null;s.pageQueue=[];
}
function readPage(){
  if(s.reading)return stopReading();
  stopReading();
  s.pageQueue=transcriptPage(s);
  readNext();
}
function readNext(){
  if(voiceBusy()&&s.reading)return;
  s.reading=null;
  while(s.pageQueue?.length){
    const line=s.pageQueue.shift();
    holdVoice(false);
    if(speak(line.id,s.lang,{force:true,who:line.who})){
      s.reading=line.id;
      break;
    }
  }
}
function pageVoices(n){
  stopReading();
  const pages=voicePages(s);
  s.voicePage=(s.voicePage+n+pages+1)%(pages+1);sfx.tick();
}
function exhibit(tab=0){
  stopReading();
  const paired=s.index===0||s.index>=6;
  s.voicePage=0;s.caseStart=s.time;
  s.extra=paired&&tab===1;
  s.museum=tab===0||s.extra;
  s.compare=tab===3&&!!comparison(s.g,s.index);
}
function museumVoice(){
  const item=selected(s);
  if(speakingPiece()===item.id)return stopReading();
  if(s.museum&&owned(s.g,item.id)){holdVoice(false);readPiece(item,s);}
}
function book(view='archive') {
  s.back=s.mode;s.voicePage=0;s.index=view==='timeline'?chapter(s.g.zone)-1:s.g.zone;mode(view);
  if(view==='archive')exhibit(s.g.discovery?.id>=30?1:0);
  if(view==='forge'){s.tab=0;s.cursor=s.g.gear.weapon;s.feedback='';}
}
function revisit(){
  const zone=destination(s);
  if(zone<0)return;
  if(s.back!=='title')save();
  s.visit=true;
  s.visitEnd=s.mode==='timeline'&&zone===0?5:zone;
  load(zone,{gallery:s.saved.gallery,archive:s.saved.archive,gear:s.saved.gear});
  s.g.gear=pack(s.saved.gear,s.saved.zone);
  s.g.visit=true;s.voice.replayStory=true;
  mode(s.g.zone<6?'play':'chapter');
}
function returnFromVisit(){
  save();
  s.visit=false;s.visitEnd=null;s.voice.replayStory=false;load(s.saved.zone,s.saved);mode('title');
}
function turn(n) {
  const count=s.mode==='timeline'?25:records.length;
  s.voicePage=0;
  s.index=(s.index+n+count)%count;if(s.mode==='archive')exhibit();sfx.tick();
}
// Switch forge shelves; the cursor lands on what is worn there.
function shelfTab(n){
  s.tab=((s.tab|0)+n+3)%3;s.feedback='';
  const list=shelf(s.tab,s.g.zone),b=s.g.gear;
  const worn=s.tab===0?b.weapon:s.tab===1?weaponOf(b,s.g.zone):armorOf(b,s.g.zone);
  s.cursor=Math.max(0,list.indexOf(worn));sfx.tick();
}
function smith(upgrade){
  if(s.visit){s.feedback='visit';sfx.tick();return;}
  const tab=s.tab|0,list=shelf(tab,s.g.zone);
  const cap=maxHP(s.g);
  const result=tab?forgeArm(s.g,tab===1?arms:armors,list[s.cursor]):craft(s.g,s.cursor,upgrade);
  // An outfit's extra heart arrives full and leaves with the outfit.
  if(tab===2)s.g.health=Math.max(1,Math.min(maxHP(s.g),s.g.health+maxHP(s.g)-cap));
  s.feedback=result;
  if(result==='ready'||result==='off'){sfx.power();save(s.saved?.done);}
  else sfx.tick();
}
// Rostros open once the campaign reaches their first chapter. Revisits
// never lower the reach.
const reached=()=>s.saved?.done?29:Math.max(s.saved?.zone??0,s.visit?0:s.g?.zone??0);
const freshFaces=(zone)=>people.filter(p=>isOpen(p,reached())&&!s.seenFaces.has(p.id)&&(zone===undefined||p.chapters.includes(zone)));
function openFaces(zone){
  if(s.mode!=='faces')s.faceBack=s.mode;
  s.reach=reached();s.facePage=0;
  s.faceList=ordered(people,sorts[s.faceSort]);
  const target=zone??Math.min(s.reach,s.g?.zone??0);
  const at=s.faceList.findIndex(p=>p.chapters.includes(target));
  if(at>=0)s.faceIndex=at;
  mode('faces');seeFace();sfx.tick();
}
function seeFace(){
  const p=s.faceList[s.faceIndex];
  if(isOpen(p,s.reach))s.seenFaces.add(p.id);
}
function closeFaces(){
  write('origen.faces',[...s.seenFaces].join(','));
  mode(s.faceBack);
}
function moveFace(n){
  s.faceIndex=(s.faceIndex+n+s.faceList.length)%s.faceList.length;
  s.facePage=0;seeFace();sfx.tick();
}
function sortFaces(n){
  const id=s.faceList[s.faceIndex].id;
  s.faceSort=(s.faceSort+n+sorts.length)%sorts.length;
  s.faceList=ordered(people,sorts[s.faceSort]);
  s.faceIndex=s.faceList.findIndex(p=>p.id===id);sfx.tick();
}
function faceSource(){
  const p=s.faceList[s.faceIndex];
  if(!isOpen(p,s.reach))return;
  s.faceEntry=sourceFor(p,faceSources);showSource(s);
}
function settings(){
  s.back=s.mode;mode('options');sfx.tick();
}
function setOption(direction){
  editOption(s,s.cursor,direction,write);
  s.voice.density=s.narration;
  mixAudio(s);setVoiceLevel(s.voiceLevel,s.dialogueLevel);sfx.tick();
}
function pauseSelect(i) {
  if(i===0)mode('play');
  if(i===1)book('forge');
  if(i===2)book();
  if(i===3)book('timeline');
  if(i===4)openFaces();
  if(i===5)language();
  if(i===6)settings();
  if(i===7){if(s.visit)returnFromVisit();else {save();mode('title');}}
}
function selectTitle(i) {
  if(i===0)start();
  if(i===1)book('forge');
  if(i===2)book();
  if(i===3)book('timeline');
  if(i===4)settings();
  if(i===5)language();
}
function nextScene(){
  if(s.reel&&reels.includes(s.mode)){
    if(s.time<.3)return;
    if(s.time>=s.reel.length)return endReel();
    s.time=nextStop(s.reel,s.time);
    if(s.time>=s.reel.length&&s.mode!=='ending')endReel();
  }
  else if(s.mode==='transition'&&s.time>.55)finishTransition();
  else if(s.mode==='chapter'&&(s.time>.25||s.cinemaPause)){
    mode('play');
    tell(s.voice,'CHAPTER_STARTED',{zone:s.g.zone});
    if(freshFaces(s.g.zone).length)say('Rostros de esta época · G para conocerlos','Faces of this era · press G to meet them',3);
  }
}
// The 1492 cards are spoken one per card. A new card or language replaces
// the clip; pausing holds it; leaving the scene stops it (see mode()).
// Each card lasts as long as its clip in the chosen language, at least 7.5 s.
function coastTiming(){
  let start=0;
  const spans=coastCards.map(id=>{
    const span=Math.max(7.5,(clipLength(id,s.lang)||0)+.8),from=start;
    start+=span;return {from,span};
  });
  const cut=Math.max(0,spans.findLastIndex(c=>s.time>=c.from));
  return s.coastCut={cut,local:s.time-spans[cut].from,total:start};
}
function coastVoice(){
  holdVoice(s.cinemaPause);
  const id=coastCards[coastTiming().cut],key=id+s.lang;
  if(s.coastVoice===key)return;
  s.coastVoice=key;
  speak(id,s.lang,{force:true,who:byId.get(id).who});
}
// Skipping a cinematic ends it at once; the ending stops on its last card.
function skipReel(){
  if(s.reel.cues.some(c=>c.id===voiceNow()?.id))stopVoice();
  if(s.mode==='ending')s.time=s.reel.length;
  else endReel();
}
function replayOpening(){
  s.replay=true;
  const back=s.mode;
  cinema('opening',opening,()=>{s.replay=false;mode(back);});
}
function finishTransition(){
  if(s.visit&&s.g.zone===s.visitEnd)returnFromVisit();
  else advanceZone();
}
function tap(x,y) {
  unlockAudio();
  if(s.mode==='title'){
    for(let i=0;i<6;i++){
      const [bx,by,bw,bh]=titleButton(i);
      if(x>=bx&&x<bx+bw&&y>=by&&y<by+bh){s.cursor=i;selectTitle(i);break;}
    }
  }else if(s.mode==='options'){
    const row=Math.floor((y-52)/23);
    if(s.binding)return;
    if(y>=52&&row<optionCount&&x>=41&&x<599){
      s.cursor=row;
      if(x>=372)setOption(x<480?-1:1);
    }else mode(s.back);
  }else if(s.mode==='faces'){
    if(y<40||y>352)closeFaces();
    else if(y<64&&x<284)sortFaces(Math.max(0,Math.min(2,Math.floor((x-32)/84)))-s.faceSort);
    else if(x<224&&y>=69){
      const start=Math.max(0,Math.min(s.faceList.length-13,s.faceIndex-6)),row=Math.floor((y-69)/19);
      if(row<13&&start+row<s.faceList.length){s.faceIndex=start+row;s.facePage=0;seeFace();}
    }else if(y>=332)moveFace(x<320?-1:1);
    else if(x>=232&&y>=68)s.facePage=1-s.facePage;
  }else if(s.mode==='timeline'&&y>=250&&y<272&&x>250&&x<390&&forZone(people,s.index?s.index+5:0).length){
    openFaces(s.index?s.index+5:0);
  }else if(s.mode==='archive'){
    if(y<62||y>=326&&x>209&&x<423)mode(s.back);
    else if(y>=326)turn(x<210?-1:1);
    else if(y<110){
      if(x<104||x>536)turn(x<104?-6:6);
      else{s.index=Math.floor(s.index/6)*6+Math.max(0,Math.min(5,Math.floor((x-104)/72)));exhibit();}
    }else if(s.voicePage){
      if(y>=300&&s.index===0&&x>395)replayOpening();
      else if(y>=300&&x>245)readPage();
      else pageVoices(x<210?-1:1);
    }else if(y<145){
      const n=comparison(s.g,s.index)?4:s.index===0||s.index>=6?3:2;
      exhibit(Math.max(0,Math.min(n-1,Math.floor((x-124)*n/416))));
    }else if(y>=301)pageVoices(1);
    else if(s.compare)exhibit(x<320?0:1);
    else if(!owned(s.g,selected(s).id)&&y>=221)revisit();
    else if(y>=273&&x>355&&s.museum&&s.voiceLevel) museumVoice();
    else if(y>=253)showSource(s);
  }else if(s.mode==='timeline'){
    if(y<41||y>310&&x>209&&x<423)mode(s.back);
    else if(y<82)s.index=Math.max(0,Math.min(24,Math.floor((x-20)/24)));
    else if(y>310)turn(x<210?-1:1);
    else if(y>=258&&x>=318)revisit();
    else if(y>254)showSource(s);
  }else if(s.mode==='forge'){
    if(y<57||y>329)mode(s.back);
    else if(x>=40&&x<286&&y>=62&&y<85){s.tab=Math.min(2,Math.floor((x-40)/82))-1;shelfTab(1);}
    else if(x<292&&y>=88){
      const row=Math.floor((y-88)/((s.tab|0)===0?22:26)),count=shelf(s.tab|0,s.g.zone).length;
      if(row<count){s.cursor=row;s.feedback='';}
    }
    else if(x>=292&&y>=244&&y<308)smith(x>=457);
  }else if(s.mode==='pause'){
    const r=PAUSE_ROW;
    if(x>=r.x&&x<r.x+326&&y>=r.y&&y<r.y+r.h*r.count)pauseSelect(Math.floor((y-r.y)/r.h));
    else if(x<36||x>604||y<22||y>362)mode('play');
  }else if(s.mode==='play' && y<44) {if(x>490)book(y>=21?'archive':'forge');else mode('pause');}
  else if(s.mode==='play'){
    const card=discoveryCard(s);
    if(card&&x>=card.x&&x<card.x+292&&y>=card.y&&y<card.y+62)book();
  }else if(s.reel&&reels.includes(s.mode)&&y>=356&&x>=440)skipReel();
  else if(s.reel&&reels.includes(s.mode)&&y>=356&&x<200)s.cinemaPause=!s.cinemaPause;
  else if(s.mode==='chapter'&&s.g.zone===6&&y>=350&&x<420){
    if(x<200)s.cinemaPause=!s.cinemaPause;
    else language();
  }else nextScene();
}
setup(canvas,tap);
// Game events that matter to the story, in the director's vocabulary.
const story={npc:'HISTORICAL_CHARACTER_MET',archive:'HISTORICAL_ARTIFACT_FOUND',checkpoint:'SAFE_ZONE_ENTERED',
  guardian:'BOSS_ENCOUNTER_STARTED',storm:'BOSS_ENCOUNTER_STARTED',scales:'BOSS_ENCOUNTER_STARTED',
  guardianFree:'BOSS_DEFEATED',calm:'BOSS_DEFEATED',current:'BOSS_DEFEATED'};
function event(kind){
  const g=s.g;
  if(story[kind])tell(s.voice,story[kind],{zone:g.zone,
    role:kind.startsWith('guardian')&&guarded(g.zone)?guardianRole(g.zone):undefined,
    place:kind==='npc'?[g.p.x/32-2,g.p.x/32+2]:null,
    replay:kind==='npc'&&pressed.has('throw')});
  switch(kind) {
    case 'route':
      if(g.route==='boat')say('Canoa · provisiones para el viaje','Canoe · supplies for the journey');
      else say('Mirador · +3 ámbar','Lookout · +3 amber');
      sfx.heal();save();break;
    case 'splash':sfx.heal();break;
    case 'scales':playSong('boss');save();break;
    case 'guardian':
      playSong('boss');save();sfx.warning();
      say(guardianName(g.zone,0),guardianName(g.zone,1),2.2);
      break;
    case 'guardOpen':sfx.reflect();break;
    case 'ward':sfx.power();save();say('¡Una defensa menos! · Descanso guardado','One defense down! · Rest saved',1.6);break;
    case 'guardianDown':sfx.bossDie();save();break;
    case 'guardianFree':
      sfx.oneUp();save();
      say('Guardián vencido · +3 de cada material · Sigue a la derecha','Guardian defeated · +3 of each material · Continue right',3);
      mode('play');break;
    case 'tribute':sfx.power();save();break;
    case 'current':
      sfx.bossDie();playSong('roots');
      say('Doble impulso · C dos veces en el aire','Double dash · tap C twice in the air',4);
      save();break;
    case 'second':sfx.dash();break;
    case 'wind':
      sfx.power();say('Viento del conuco · carga más rápida','Garden wind · faster charging',3);
      save();break;
    case 'quickShot':sfx.blast(false);break;
    case 'chargedShot':sfx.blast(true);break;
    case 'npc':sfx.friend();break;
    case 'bonus':sfx.heal();say('Enlace seguro · +2 ámbar','Safe delivery · +2 amber',1.3);break;
    case 'goal':sfx.coin();save();break;
    case 'loot':sfx.coin();save();break;
    case 'rare':sfx.oneUp();say('Botín raro · +3 de cada material','Rare drop · +3 of each material');save();break;
    case 'eat':say('Reserva usada · golpe absorbido','Food used · damage blocked',1);sfx.heal();save();break;
    case 'buzz':say('¡Viral! +3 ámbar · −'+g.cost+' atención','Viral! +3 amber · −'+g.cost+' focus',1.5);sfx.coin();save();break;
    case 'opened':say('¡Listo! Sigue a la derecha','All done! Continue to the right');sfx.power();save();break;
    case 'checkpoint':
      save();
      if(s.volatile)say('Descanso · Solo esta sesión','Rest · Session only');
      else say('Descanso · Progreso guardado','Rest · Progress saved');
      sfx.checkpoint(); break;
    case 'exhibit':
    case 'archive':{
      const skill=milestone(g);
      if(skill)say('Habilidad · '+skill[1],'Skill · '+skill[2]);
      // Full object descriptions are available on demand in the Museum.
      sfx.oneUp();save();break;
    }
    case 'end':
      if(g.zone<29&&!(s.visit&&g.zone===s.visitEnd))preloadZone(g.zone+1);
      if(s.visit&&g.zone===s.visitEnd&&g.zone!==6)returnFromVisit();
      else if(g.zone===5){g.arrival=true;save();cinema('arrival',arrival,advanceZone);}
      else if(g.zone===29){save(true);cinema('ending',ending,()=>mode('title'));}
      else cinema('transition',g.zone>=6?passage(g.zone):[],finishTransition);
      sfx.clear();break;
    case 'fall':sfx.die();break;
    case 'aim':sfx.throw();break;
    case 'thud':sfx.impact();break;
    case 'blast':sfx.boom();break;
    case 'stolen':sfx.hit();say('¡El ratero se llevó tu ámbar! · Atrápalo','The thief took your amber! · Catch him',1.6);break;
    case 'recover':sfx.heal();say('Ámbar recuperado +1','Amber recovered +1',1.2);save();break;
    case 'clang':sfx.clang();say('Armadura · golpe absorbido','Armour · hit absorbed',1);break;
    case 'blaze':
      sfx.thunder();
      if(!s.blazeTold){s.blazeTold=true;say('Queman el poblado que dejas · no hay vuelta atrás','They burn the town you leave · there is no way back',2.6);}
      break;
    case 'ember':sfx.impact();break;
    case 'seen':sfx.warning();break;
    case 'pit':sfx.hit();say('Caída · -1/2 corazón','Fall · -1/2 heart',1.2);break;
    case 'fruit':sfx.heal();save();break;
    case 'land':break;
    case 'wave':sfx.beat('left');break;
    case 'rescue':sfx.heal();break;
    case 'storm':save();playSong('tempest');sfx.charge();break;
    case 'seal':save();if(g.round===4)sfx.bossDie();else sfx.power();break;
    case 'calm':save();playSong('roots');sfx.power();say('Contramarea · C devuelve orbes','Undertow · C returns orbs',3);break;
    default:sfx[kind]?.();
  }
}
// Combat and movement only restrict when a new line can begin.
function listen(dt){
  const g=s.g,p=g.p;
  const combat=p.hurt>0||g.threats.some(q=>!q.dead&&!q.stun&&Math.abs(q.x+(q.offset||0)-p.x)<150&&Math.abs(q.y-p.y)<160);
  const boss=!!(g.boss||g.guardian&&g.guardian.state!=='free'||g.scales&&g.scales.state!=='free'||g.council&&!g.council.finished);
  const card=g.discovery&&g.clock-g.discovery.start<2.7;
  const precision=!!(p.dash||p.wall||p.sprint>.6);
  const intense=boss&&[g.boss,g.guardian,g.scales].some(b=>b&&!['intro','break','calm','free'].includes(b.state));
  if(card||g.respawn>0){holdVoice(true);return;}
  holdVoice(false);
  const now=voiceNow();
  narrate(s.voice,dt,{mode:'play',zone:g.zone,x:p.x,lang:s.lang,combat,boss,precision,intense,airborne:!p.onGround&&!p.swim&&!p.boat,
    busy:voiceBusy(),clip:now&&{id:now.id,time:now.time}});
  // Each line is voiced once, when it starts; it then plays to its end.
  const a=s.voice.active;
  if(a&&s.voiced!==a){s.voiced=a;speak(a.line.id,s.lang,{who:a.line.who,from:a.elapsed});}
  remember();
}
function step(dt) {
  if(!s.cinemaPause)s.time+=dt;
  const hit=k=>pressed.has(k),ok=hit('start')||hit('jump');
  if(s.mode==='loading')return;
  if(sourceDialog.open){
    if(hit('throw')||hit('pause')||hit('next')||hit('rush'))sourceDialog.close();
    return;
  }
  if(hit('music'))s.music=toggleMusic();
  if(hit('options')&&['title','pause','play'].includes(s.mode)){settings();return;}
  if(hit('language'))language();
  if(hit('faces')&&['title','play','pause','timeline','archive','chapter'].includes(s.mode)){
    openFaces(s.mode==='timeline'?(s.index?s.index+5:0):undefined);return;
  }
  switch(s.mode){
    case 'faces':
      if(hit('pause')||hit('faces')||ok)closeFaces();
      else if(hit('left')||hit('right'))moveFace(hit('left')?-1:1);
      else if(hit('up')||hit('down'))sortFaces(hit('up')?-1:1);
      else if(hit('dash')){s.facePage=1-s.facePage;sfx.tick();}
      else if(hit('throw'))faceSource();
      break;
    case 'title':
      if(hit('next'))book();
      else if(hit('prev'))book('forge');
      else if(hit('rush'))book('timeline');
      else if(hit('down')||hit('up')||hit('left')||hit('right'))s.cursor=(s.cursor+(hit('up')||hit('left')?5:1))%6;
      else if(ok||hit('throw'))selectTitle(s.cursor);
      break;
    case 'timeline':
    case 'archive':
      if(s.mode==='archive'&&s.voicePage&&s.reading)readNext();
      if(hit('pause')||hit('next')||hit('rush')||ok)mode(s.back);
      else if(hit('left')||hit('right'))turn(hit('left')?-1:1);
      else if(s.mode==='archive'&&hit('up')&&!s.voicePage){
        exhibit(s.compare?0:!s.museum?(comparison(s.g,s.index)?3:0):s.extra?2:1);sfx.tick();
      }else if(s.mode==='archive'&&(hit('up')||hit('down')))pageVoices(hit('up')?-1:1);
      else if(s.mode==='archive'&&hit('prev'))s.voicePage?readPage():museumVoice();
      else if(hit('dash')&&s.voicePage&&s.index===0)replayOpening();
      else if(hit('dash'))revisit();
      else if(hit('throw')){
        if(s.mode==='archive'&&s.compare)exhibit();
        else showSource(s);
      }
      break;
    case 'forge':
      if(hit('pause')||hit('prev')||hit('dash'))mode(s.back);
      else if(hit('left')||hit('right'))shelfTab(hit('left')?-1:1);
      else if(hit('up')||hit('down')){
        const count=Math.max(1,shelf(s.tab|0,s.g.zone).length);
        s.cursor=(s.cursor+(hit('up')?count-1:1))%count;s.feedback='';
      }else if(ok||hit('throw'))smith(hit('throw'));
      break;
    case 'pause':
      if(hit('pause'))mode('play');
      else if(ok)pauseSelect(s.cursor);
      else if(hit('down')||hit('up'))s.cursor=(s.cursor+(hit('up')?7:1))%8;
      break;
    case 'options':
      if(s.binding)break;
      if(hit('pause'))mode(s.back);
      else if(hit('down')||hit('up'))s.cursor=(s.cursor+(hit('up')?optionCount-1:1))%optionCount;
      else if(hit('left')||hit('right'))setOption(hit('left')?-1:1);
      else if(ok||hit('throw'))setOption(1);
      break;
    case 'play': {
      if(hit('pause')||hit('start')){mode('pause');break;}
      if(hit('next')){book();break;}
      if(hit('prev')){book('forge');break;}
      if(hit('rush')){book('timeline');break;}
      const [keys,edges]=replay?replay(s.g):[held,pressed];
      const council=s.g.council;
      update(s.g,dt,keys,edges,event);
      if(s.mode==='play')listen(dt);
      if(!council&&s.g.council)playSong('assembly');
      const p=s.g.p,locked=s.g.boss||(s.g.scales&&s.g.scales.state!=='free')||(s.g.guardian&&s.g.guardian.state!=='free');
      const target=locked?s.g.area.cols*32-640:Math.max(0,Math.min(s.g.area.cols*32-640,p.x-288+(s.reduced?0:p.face*48)));
      s.cam+=(target-s.cam)*Math.min(1,dt*8);
      if(Math.abs(p.x-s.cam)>610||p.x<s.cam)s.cam=target;
      break;
    }
    case 'chapter':
      if(s.g.zone===6){
        if(hit('pause'))s.cinemaPause=!s.cinemaPause;
        coastVoice();
      }
      if(ok||hit('throw')||s.g.zone===6&&s.time>=(s.coastCut?.total??30))nextScene();
      break;
    case 'opening':
    case 'ending':
    case 'arrival':
    case 'transition':
      if(s.reel){
        if(hit('pause')){s.cinemaPause=!s.cinemaPause;holdVoice(s.cinemaPause);break;}
        if(hit('dash')&&s.time>.3){skipReel();break;}
        if(ok||hit('throw')){nextScene();break;}
        holdVoice(s.cinemaPause);
        if(!s.cinemaPause&&followReel(s.reel,s.time,s.lang))s.time=Math.max(0,s.time-dt);
        const cue=at(s.reel,s.time).cue;
        if(cue&&cue.id!==s.lastCue){s.lastCue=cue.id;mark(s.voice,cue.id);remember();}
        if(s.time>=s.reel.length&&s.mode!=='ending')endReel();
      }else if(s.mode==='transition'&&(s.time>2||s.time>.55&&ok))finishTransition();
      break;
  }
}
function pause(){if(s.mode==='play'){save();mode('pause');}}
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
document.body.classList.add('menu');
s.cover.src='./assets/'+artFile('origen');
const loaders=[loadTuning(),replayReady,s.cover.decode(),loadScales(),loadStamps(),loadArt(),loadWorldArt(),loadEraArt(),loadArms(),pixelFont.load()];
if(preview)loaders.push(preloadZone(Number(query.get('area'))-1));
s.loading={done:0,total:loaders.length};
loaders.forEach(p=>Promise.resolve(p).then(()=>{s.loading.done++;},()=>{}));
Promise.all(loaders).then(()=>{
  load(s.saved?.zone||0,s.saved||{});
  mode('title');
  if(preview){
    const i=Number(query.get('area'))-1;
    if(areas[i]){
      load(i);mode('play');
      const target=s.g.points.filter(q=>q.type==='goal')[Number(query.get('point'))-1];
      if(target)Object.assign(s.g.p,{x:target.x-9,y:target.y-40});
      if(query.has('storm')&&i===5){s.g.bits=63;s.g.p.x=areas[i].cols*32-370;s.g.p.y=180;}
      if(query.has('done'))s.g.bits=(1<<Math.min(6,Number(query.get('done'))|0))-1;
      // Development-only: try a weapon or armour of this era (?arm=7&armor=2).
      const b=s.g.gear,arm=Number(query.get('arm')),armor=Number(query.get('armor'));
      if(query.has('arm')&&fits(arms,arm,i)){b.arms|=1<<arm;b.arm=arm;}
      if(query.has('armor')&&fits(armors,armor,i)){b.armors|=1<<armor;b.armor=armor;s.g.armor=armorPoints(b,i);}
      // Development-only: equip an echo or charm of the workshop (?charm=9).
      const charm=Number(query.get('charm'));
      if(query.has('charm')&&charm>=6&&charm<catalog.length){b.rank[charm]||=1;b.charm=charm;}
      if(query.has('guard')&&i>=6&&i<=29){s.g.bits=63;s.g.p.x=areas[i].cols*32-640;s.g.p.y=280;s.g.wards=Math.max(0,Math.min(2,Number(query.get('ward'))|0));}
      if(query.has('book')){
        const all=query.get('book')==='museum';
        s.g.archive=all?0x3fffffff:63;s.g.gallery=all?0x1ffffff:0;book();
      }
      // Development-only: play a cinematic of this area directly (arrival, passage, ending).
      const cut=query.get('reel');
      if(cut==='opening'&&i===0)mode('title');
      else if(cut==='arrival')cinema('arrival',arrival,()=>mode('play'));
      else if(cut==='passage'&&i>=6&&i<29)cinema('transition',passage(i),()=>mode('play'));
      else if(cut==='ending')cinema('ending',ending,()=>mode('title'));
      else if(cut==='chapter'&&i>=6)mode('chapter');
      s.cam=Math.max(0,Math.min(s.g.area.cols*32-640,s.g.p.x-205));
    }
  }
}).catch(err=>{console.error(err);s.error=s.lang?'Loading failed · Reload the page':'Error al cargar · Recarga la página';});
let last=0,bank=0,frames=0,elapsed=0,fps=0;
// Development-only frame timing: gaps between frames and the game's own work per frame.
const timing=import.meta.env.DEV?{gaps:[],work:[]}:null;
const keep=(list,v)=>{list.push(v);if(list.length>900)list.shift();};
const spread=list=>{
  const v=[...list].sort((a,b)=>a-b),at=q=>+(v[Math.min(v.length-1,Math.floor(q*v.length))]||0).toFixed(2);
  return {n:v.length,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)};
};
function advance(seconds){
  bank+=seconds;
  while(bank>=1/60){step(1/60);bank-=1/60;endFrame();}
  paint(ctx,s);
}
function frame(now) {
  pollPad();
  const sec=(now-last)/1000;
  if(last&&sec<.25){frames++;elapsed+=sec;if(elapsed>=2){fps=Math.round(frames/elapsed);frames=elapsed=0;}}
  last=now;
  const begin=timing?performance.now():0;
  if(replay && query.has('manual'))paint(ctx,s);
  else advance(Math.min(.08,sec));
  if(timing&&sec<.25){keep(timing.gaps,sec*1000);keep(timing.work,performance.now()-begin);}
  requestAnimationFrame(frame);
}
function snapshot(){
  const {mode,g,cam,index,lang}=s;
  const cue=speaking(s.voice),shot=s.reel&&at(s.reel,s.time);
  const narration={speaking:cue&&{id:cue.line.id,text:cue.text,cue:cue.index+1+'/'+cue.count},queue:s.voice.queue.map(q=>q.line.id),
    heard:s.voice.heard.size,density:s.voice.density,clip:voiceNow()&&{...voiceNow(),time:+voiceNow().time.toFixed(2)},reel:shot&&{shot:shot.index+1+'/'+s.reel.shots.length,cue:shot.cue?.id,length:+s.reel.length.toFixed(1),done:shot.done}};
  return {mode,lang,index,narration,faces:s.faceList&&{index:s.faceIndex,sort:s.faceSort,page:s.facePage,id:s.faceList[s.faceIndex].id,reach:s.reach,seen:s.seenFaces.size},source:sourceDialog.open,fps,elapsed:s.time,coords:'px from top left, y down',zone:g?.zone,player:g?.p,cam,goals:g?.bits,
    power:g?.power,cast:g?.cast,swing:g?.swing&&{id:g.swing.id,age:+g.swing.age.toFixed(2),aim:g.swing.aim},armor:g?.armor,armCool:g?+(g.armCool||0).toFixed(2):0,shots:g?.shots.length,
    next:g&&nearest(g)?.x,health:g?.health,checkpoint:g?.checkpoint,gear:g?.gear,cursor:s.cursor,visit:!!s.visit,link:g?.link,focus:g?.focus,council:g?.council,gallery:g?.gallery,exhibit:s.mode==='archive'?selected(s).id:null,archive:g?.archive,route:g?.route,seals:g?.seals,scales:g?.scales,round:g?.round,boss:g?.boss,wave:g?.wave,wards:g?.wards,timing:timing&&{frameGapMs:spread(timing.gaps),workMs:spread(timing.work),
      assets:(()=>{const r=performance.getEntriesByType('resource').filter(e=>/\/(assets|fonts)\/|tuning\.json/.test(e.name));
        return {count:r.length,kib:Math.round(r.reduce((n,e)=>n+(e.decodedBodySize||0),0)/1024),
          readyMs:Math.round(Math.max(0,...r.map(e=>e.responseEnd)))};})()},guardian:g?.guardian&&{state:g.guardian.state,phase:g.guardian.phase,hits:g.guardian.hits,attack:g.guardian.attack,hazards:g.guardian.hazards.length},saved:s.saved};
}
// Test hooks exist only in development builds; players never get them.
if(import.meta.env.DEV){
  window.render_game_to_text=()=>JSON.stringify(snapshot());
  window.advanceTime=ms=>advance(ms/1000);
  window.__OHMYGAME_PLAYTEST__={snapshot,step:window.advanceTime};
}
requestAnimationFrame(frame);
