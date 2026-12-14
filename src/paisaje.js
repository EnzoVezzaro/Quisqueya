import {collection,owned,companionId,selected,countPieces,comparison} from './museo.js';
import {present,reveal} from './vitrina.js';
import {speakingPiece} from './vozMuseo.js';
import {courier,contact,lookout,carried,handoff} from './carta.js';
import {drawCover} from './portada.js';
import {scaleArt,scaleHint} from './tributoArt.js';
import {destination} from './visitas.js';
import {surface} from './travesia.js';
import {stormArt,cue} from './tempestArt.js';
import {guardianArt} from './guardianArt.js';
import {quemaArt} from './quemaArt.js';
import {lampArt} from './vigilanciaArt.js';
import {guardianHint,guardianName,needed} from './guardian.js';
import {memoryArt,stamp,fx,trim,loop,encounterArt,companion,bead} from './estampas.js';
import {pose,aura,palms,focusLight,drawEcho} from './eco.js';
import {emblem} from './insignias.js';
import {catalog,chapter,price,colors,maxHP} from './forja.js';
import {records,sourceEntry} from './fuentes.js';
import {finds,talents} from './legado.js';
import {inReach} from './temporal.js';
import {echoActor,eraIcon,eraCast,eraActor,eraBackground,eraPlatform,eraNeighbor,eraScenery} from './eraArt.js';
import {network,hint,goalInfo,challenge} from './siglos.js';
import {drawArt} from './ancestralArt.js';
import {drawWorld,drawArrival,drawLand,islandScenery} from './isla.js';
import {missions,nearest} from './conuco.js';
import {drawOptions} from './opciones.js';
import {drawReel,narrationBox,drawTranscript,voicePages} from './escenas.js';
import {actOf,opensAct} from './guion.js';
import {drawFaces} from './rostrosVista.js';
import {chapterFaces,forZone} from './rostros.js';
import {people} from './rostrosData.js';
const navy='#061726',gold='#ffcf59',sea='#82fce3',cream='#fff4d3',red='#ff7150',veil='#051627ed';
let c,lang,touch;
const pick=(a,b)=>lang?b:a;
const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
// Dark ink on a light plate (gold buttons) gets no drop shadow: a near-black
// shadow under near-black letters only doubles and blurs them.
const inkCache=new Map();
function isDark(color){
  if(!inkCache.has(color)){
    const m=/^#([0-9a-f]{3}|[0-9a-f]{6})/i.exec(color);
    let lum=1;
    if(m){
      const h=m[1].length===3?m[1].replace(/./g,d=>d+d):m[1];
      const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
      lum=.2126*r+.7152*g+.0722*b;
    }
    inkCache.set(color,lum<.3);
  }
  return inkCache.get(color);
}
function text(str,x,y,size=9,color=cream,align='center') {
  c.textAlign=align;c.textBaseline='top';
  c.font=size+'px "Press Start 2P",monospace';
  if(!isDark(color)){c.fillStyle='#071222';c.fillText(str,Math.round(x)+1,Math.round(y)+2);}
  c.fillStyle=color;c.fillText(str,Math.round(x),Math.round(y));
}
function wrap(str,x,y,width,size=10,color=cream,lead=size+8) {
  let line='';
  for(const w of str.split(' ')) {
    if(line && (line.length+w.length+1)*size>width) {
      text(line,x,y,size,color);line='';y+=lead;
    }
    line+=(line?' ':'')+w;
  }
  text(line,x,y,size,color);
}
// The number of rows wrap() will use, so a block of text can be centred.
function lineCount(str,width,size) {
  let line='',n=1;
  for(const w of str.split(' ')) {
    if(line && (line.length+w.length+1)*size>width) {line='';n++;}
    line+=(line?' ':'')+w;
  }
  return n;
}
function panel(x,y,w,h) {
  rect(x,y,w,h,veil);
  trim(c,x,y,w,h);
}
// The top strip shares the dialog panels' ink, gold corners and diamonds.
// Its lower rule doubles as the route track, with a marker at the player.
function hudBar(progress) {
  const ink=c.createLinearGradient(0,0,0,40);
  ink.addColorStop(0,'#030c19f4');ink.addColorStop(1,'#08203aea');
  c.fillStyle=ink;c.fillRect(0,0,640,40);
  rect(0,0,640,1,'#21445a');
  rect(0,37,640,3,'#030a14');
  rect(0,38,640,1,'#2a4b5e');
  rect(0,37,Math.round(640*progress),2,sea);
  rect(0,39,Math.round(640*progress),1,'#2f9c93');
  for(const x of [80,484])divider(x);
  panelPlate(186,3,290,32);
  const here=Math.max(2,Math.min(637,Math.round(640*progress)));
  rect(here-1,34,3,6,'#3b2a12');rect(here,35,1,4,gold);
}
function divider(x) {
  rect(x,7,1,24,'#1f4254');
  rect(x-1,17,3,3,'#b98a35');rect(x,18,1,1,gold);
}
function panelPlate(x,y,w,h) {
  rect(x,y,w,h,'#06182bcc');
  rect(x+1,y,w-2,1,'#2b5266');rect(x+1,y+h-1,w-2,1,'#0e2636');
  trim(c,x,y,w,h);
}
function keycap(x,y,key,label) {
  rect(x,y,11,11,'#0e3442');rect(x+1,y+1,9,8,'#164c58');rect(x,y+10,11,1,'#020a12');
  text(key,x+6,y+2,7,cream);
  text(label,x+16,y+2,7,sea,'left');
}
// Pause: a chapter card on the left, the options on the right. The frame
// repeats the stepped Taíno border of the cover art; each option carries a
// real object from the game's own sheets instead of an abstract icon.
export const PAUSE_ROW={x:262,y:80,h:30,count:8};
function greca(x,y,w,color='#c4552f',edge=gold) {
  const unit=['##......','####....','..####..','....####','......##'];
  rect(x,y,w,14,'#2a1410');rect(x,y,w,2,edge);rect(x,y+12,w,2,edge);
  c.fillStyle=color;
  for(let u=0;u<w;u+=16)unit.forEach((row,j)=>{
    for(let i=0;i<8&&u+i*2<w;i++)if(row[i]==='#')c.fillRect(x+u+i*2,y+2+j*2,2,2);
  });
}
function pauseMenu(s) {
  const g=s.g,z=g.zone,t=s.reduced?0:s.time;
  rect(0,0,640,384,'#020b16b8');
  panel(36,22,568,340);
  text(pick('PAUSA','PAUSED'),320,33,16,gold);
  greca(50,56,540);
  // Chapter card over a window onto the chapter's own panorama.
  const sky=c.createLinearGradient(0,82,0,236);
  sky.addColorStop(0,'#28506a');sky.addColorStop(.7,'#16324a');sky.addColorStop(1,'#0c1f31');
  if(!(z<6?islandScenery(c,g.area.art,52,82,196,154):eraScenery(c,z,52,82,196,154))){c.fillStyle=sky;c.fillRect(52,82,196,154);}
  const dim=c.createLinearGradient(0,82,0,236);
  dim.addColorStop(0,'#06142a99');dim.addColorStop(.45,'#06142a22');dim.addColorStop(1,'#06142acc');
  c.fillStyle=dim;c.fillRect(52,82,196,154);
  rect(52,82,196,1,'#3f7186');rect(52,235,196,1,'#3f7186');
  rect(52,214,196,22,'#0a1a29');
  const date=z<6?pick('Antes de 1492','Before 1492'):g.area.record.date;
  text(date,150,90,8,sea);
  c.save();c.translate(150,214);c.scale(2,2);eraActor(c,z,0,0,1,'idle',t);c.restore();
  text(eraCast[z].toUpperCase(),150,220,9,gold);
  const name=g.area.name[lang];
  wrap(name,150,246,190,Math.min(9,Math.floor(190/Math.min(name.length,22))),cream);
  const done=g.goals.filter(q=>g.bits&q.bit).length,found=!!(g.archive&(1<<z));
  rect(60,280,180,1,'#1f4254');
  text(pick('Objetivos','Goals'),62,288,8,sea,'left');text(done+'/6',238,288,8,cream,'right');
  for(let j=0;j<6;j++)bead(c,70+j*13,304,'#ffcf59',j<done);
  text(pick('Hallazgos','Finds'),62,318,8,sea,'left');
  if(found)memoryArt(c,z,203,321,20);
  else text('?',203,318,9,cream);
  if(z===0||z>=6){
    if(owned(g,companionId(z)))memoryArt(c,companionId(z),228,321,20);
    else text('?',228,318,9,sea);
  }
  // Options.
  const fresh=s.newFaces?' · '+s.newFaces:'';
  const rows=[
    [pick('Seguir','Resume'),'go'],[pick('Forja y equipo','Forge and gear'),'forge'],
    [pick('Museo','Museum'),'find'],[pick('Historia','Timeline'),8],
    [pick('Rostros','Faces')+fresh,'face'],[pick('Idioma · Español','Language · English'),9],
    [pick('Ajustes','Settings'),11],[s.visit?pick('Terminar visita','End visit'):pick('Guardar y salir','Save and exit'),2]];
  const {x,y,h}=PAUSE_ROW;
  rows.forEach(([label,icon],i)=>{
    const top=y+i*h,on=i===s.cursor,mid=top+h/2;
    if(on){
      rect(x,top+2,326,h-4,'#f6cd6a');rect(x,top+h-3,326,1,'#9a4a24');rect(x,top+2,326,1,'#fff1bd');
      bead(c,x+316,mid,'#b5452c',true);
    }else if(i%2===0)rect(x,top+2,326,h-4,'#0c2234');
    const ink=on?navy:i===0?gold:cream;
    if(icon==='go'){c.fillStyle=on?'#9a4a24':gold;for(let k=0;k<5;k++)c.fillRect(x+13+k,mid-5+k,2,10-2*k);}
    else if(icon==='forge')eraIcon(c,g.gear.weapon,x+16,mid,16);
    else if(icon==='find')memoryArt(c,z,x+16,mid,15);
    else if(icon==='face')memoryArt(c,5,x+16,mid,14);
    else stamp(c,icon,x+16,mid+10,22);
    text(label,x+36,mid-5,10,ink,'left');
    if(icon==='face'&&s.newFaces&&!on)bead(c,x+316,mid,'#3fcfc0',true);
  });
  // Controls as key caps, as in the top bar.
  const keys=touch?[['A',pick('SALTA','JUMP')],['C',pick('IMPULSO','DASH')],['B',pick('ACCIÓN','ACTION')]]
    :[['Z',pick('SALTA','JUMP')],['C',pick('IMPULSO','DASH')],['X',pick('ACCIÓN','ACTION')],['P',pick('SEGUIR','RESUME')]];
  let kx=320-keys.reduce((w,[,l])=>w+28+l.length*7,0)/2;
  for(const [k,l] of keys){keycap(kx,340,k,l);kx+=28+l.length*7;}
}
function disk(x,y,r,col) {
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();
}
function pointer(x,y,color) {
  fx(c,15,color===red?1:0,x,y+5);
}
function title(s) {
  drawCover(c,s.cover,s.time,s.reduced);
  const grad=c.createLinearGradient(0,0,460,100);
  grad.addColorStop(0,'#041326ef');grad.addColorStop(.6,'#02182e94');grad.addColorStop(1,'#02182e00');
  rect(0,0,640,384,grad);
  for(let i=0;i<16;i++){
    const time=s.reduced?0:s.time;
    fx(c,7,loop(time+i*.3,6),(32+i*83+time*6)%405,340-(i*29+time*14)%315,12);
  }
  const z=s.g.zone,ch=chapter(z);
  text('1492  —  2026',193,40,11,sea);
  rect(54,44,54,2,gold);rect(278,44,54,2,gold);
  text('QUISQUEYA',193,72,37,'#953c24');
  text('QUISQUEYA',193,67,37,gold);
  text(pick('CAPÍTULO ','CHAPTER ')+num(ch)+'  /  25',193,126,9,sea);
  const name=z===0?pick('Antes de 1492','Before 1492'):s.g.area.name[lang];
  text(name,193,146,Math.min(17,Math.floor(337/name.length)));
  const buttons=[s.saved?(s.saved.done?pick('VOLVER A JUGAR','PLAY AGAIN'):pick('CONTINUAR','CONTINUE')):pick('COMENZAR','NEW JOURNEY'),
    'E '+pick('FORJA','FORGE'),'I '+pick('MUSEO','MUSEUM'),'R '+pick('HISTORIA','TIMELINE'),'O  '+pick('AJUSTES','SETTINGS'),'L  '+pick('ENGLISH','ESPAÑOL')];
  buttons.forEach((label,i)=>{
    const [x,y,w,h]=titleButton(i);
    const on=s.cursor===i;
    rect(x,y+3,w,h,on?'#943925':'#063644');
    rect(x,y,w,h,on?gold:veil);
    rect(x,y,3,h,on?cream:sea);
    if(on){
      if(!i){bead(c,x+16,y+h/2,'#b5452c',true,2);bead(c,x+w-16,y+h/2,'#b5452c',true,2);}
      const size=i?(w<120?8:10):13;
      c.font=size+'px "Press Start 2P"';c.fillStyle=navy;c.textAlign='center';
      c.fillText(label+(i?'':'  >'),x+w/2,y+(h-size)/2);
    }else text(label,x+w/2,y+(h-(i?(w<120?8:10):13))/2,i?(w<120?8:10):13);
  });
  rect(0,353,640,31,veil);
  const notice={backup:pick('El guardado falló al leerse · se recuperó la copia anterior','Your save could not be read · the previous copy was restored'),
    damaged:pick('Guardado ilegible apartado sin borrar · empieza una partida nueva','Unreadable save kept aside, not deleted · a new journey starts')}[s.recovery];
  text(notice||pick('500 años de historia. Una isla. Una lucha que todavía no termina.','500 years of history. One island. A struggle that continues.'),320,365,8,notice?gold:cream);
}
// Title layout: one wide start button, then rows of three and two.
export function titleButton(i){
  if(!i)return [39,188,307,45];
  if(i<4)return [39+(i-1)*104,242,99,32];
  return i===4?[39,280,203,32]:[247,280,99,32];
}
const num=i=>String(i).padStart(2,'0');
const material=i=>[['Fibra','Concha','Ámbar','Reserva'],['Fiber','Shell','Amber','Food']][lang][i];
const jewel=['#a9e278','#8adfff','#ffb434','#fc765a'];
function gem(x,y,i,size=1){
  stamp(c,2+i,x,y+8,25);
}
function forge(s){
  const b=s.g.gear,i=s.cursor,item=catalog[i],rank=b.rank[i],cost=price(b,i);
  rect(0,0,640,384,'#011125c9');panel(23,14,594,356);
  text(pick('FORJA','FORGE'),47,33,15,gold,'left');
  for(let j=0;j<4;j++){
    const x=164+j*112;
    gem(x,37,j,2);text(material(j)+' '+(j===3?b.food:b.stock[j]),x+13,34,9,jewel[j],'left');
  }
  rect(41,59,557,1,'#266275');
  catalog.forEach((it,j)=>{
    const y=67+j*28,on=j===i;
    rect(40,y,241,25,on?'#215665':'#102b40');
    rect(40,y,3,25,colors[j]);
    const active=j===b.weapon||j===b.charm;
    eraIcon(c,j,56,y+12,16);
    text((active?'* ':'  ')+it[lang],70,y+8,10,on?gold:cream,'left');
    text(s.g.zone<it[2]?'--':b.rank[j]?'Lv'+b.rank[j]:'+',259,y+8,9,active?sea:gold,'right');
  });
  text(i<6?pick('ARMA DE ECO','ECHO WEAPON'):pick('TALISMÁN','CHARM'),448,74,9,sea);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6+(s.reduced?0:s.time*.5);
    rect(447+Math.cos(a)*32,119+Math.sin(a)*22,3,3,colors[i]);
  }
  if(i<6)fx(c,i,s.reduced?0:loop(s.time,12),449,119,52);
  else eraIcon(c,i,449,119,32);
  text(item[lang]+'  '+rank+'/3',449,155,12,colors[i]);
  wrap(item[4+lang],449,180,293,9);
  const locked=s.g.zone<item[2];
  if(locked)text(pick('Abre en ','Opens in ')+(item[2]<6?pick('zona ','area ')+num(item[2]+1):pick('cap. ','ch. ')+num(chapter(item[2]))),449,222,10,gold);
  else if(rank===3)text(pick('NIVEL MÁXIMO','MAX LEVEL'),449,222,10,gold);
  else cost.forEach((n,j)=>{gem(353+j*77,225,j,2);text('×'+n,382+j*77,221,10,n>b.stock[j]?red:cream);});
  rect(302,251,146,44,'#175960');rect(455,251,139,44,'#78452b');
  text(rank?pick('Z EQUIPAR','Z EQUIP'):pick('Z FORJAR','Z FORGE'),375,268,10);
  text(pick('X MEJORAR','X UPGRADE'),524,268,10,gold);
  const status={visit:pick('Visita · forja en la campaña','Visit · forge in story mode'),ready:pick('¡Equipado!','Equipped!'),short:pick('Faltan materiales','Missing materials'),locked:pick('Sigue la historia','Advance the story'),max:pick('Al máximo','Max level')};
  text(status[s.feedback]||(s.visit?status.visit:null)||pick('* En uso · un arma y un talismán','* Equipped · one weapon and one charm'),448,306,8,sea);
  rect(42,328,554,1,'#266275');text(pick('E  VOLVER    ·    X carga y suelta un eco','E  BACK    ·    Hold X and release for an echo'),320,344,10,gold);
}
function timeline(s){
  const i=s.index,z=i?i+5:0,a=sourceEntry(s),t=s.reduced?0:s.time;
  const seen=destination(s)>=0,active=i===chapter(s.g.zone)-1;
  const g=s.g;
  const sceneWidth=s.areas[z].cols*32;
  if(z===0)drawWorld(c,s.areas[0],Math.floor(80+60*Math.sin(t*.17)),t);
  else eraBackground(c,z,sceneWidth*(.3+.18*Math.sin(t*.16)),t,sceneWidth);
  rect(0,0,640,384,'#06142b25');
  rect(0,0,640,40,veil);
  text(pick('HISTORIA','TIMELINE'),21,14,12,gold,'left');
  text(num(i+1)+' / 25',320,14,11,cream);
  text(pick('VOLVER','BACK'),618,15,9,sea,'right');
  rect(0,41,640,35,'#071629ce');
  for(let j=0;j<25;j++){
    const x=23+24*j;
    rect(x,57,21,3,j<chapter(g.zone)||s.saved?.done?sea:'#49657b');
    if(i===j)bead(c,x+10,58,'#ffcf59',true,2);
    else rect(x+6,54,8,8,j<chapter(g.zone)||s.saved?.done?sea:'#49657b');
  }
  const shade=c.createLinearGradient(0,94,0,201);
  shade.addColorStop(0,'#09122600');shade.addColorStop(1,'#091226f5');
  rect(0,94,640,108,shade);
  rect(0,202,640,182,'#091226f5');
  text(a.date,32,140,11,sea,'left');
  text(a.title[lang],32,161,Math.min(16,Math.floor(430/a.title[lang].length)),gold,'left');
  eraActor(c,z,548,166,-1,'idle',t);
  text(eraCast[z],548,173,10,cream);
  wrap(a.body[lang],320,191,574,9);
  const count=Number(owned(g,companionId(z)))+(i?Number(owned(g,z)):finds({archive:g.archive&63}));
  text(pick('Hallazgos ','Finds ')+count+'/'+(i?2:7),31,258,9,sea,'left');
  const ability=i===0&&g.gear.current?(g.gear.wind?pick('Viento del conuco +','Garden wind +'):pick('Secreto · doble impulso','Secret · double dash')):
    i===1?pick('Doble impulso','Double dash'):null;
  text(ability||pick('Habilidades ','Skills ')+talents.filter(([n])=>finds(g)>=n).length+'/4',605,258,9,gold,'right');
  const here=forZone(people,z).length;
  if(here)text(pick('G  ROSTROS · ','G  FACES · ')+here,320,258,9,gold);
  rect(30,277,278,34,'#194456');
  text(pick('X  CONSULTAR FUENTE','X  OPEN SOURCE'),169,290,9,sea);
  rect(320,277,290,34,seen?gold:'#193045');
  const status=active?pick('EN CURSO','IN PROGRESS'):pick('SIN EXPLORAR','UNEXPLORED');
  text(seen?pick('C  VOLVER A JUGAR','C  REVISIT'):status,465,290,10,seen?'#802d1c':cream);
  text(a.source,320,322,8,sea);
  text(pick('< ANTERIOR     VOLVER     SIGUIENTE >','< PREVIOUS      BACK         NEXT >'),320,354,10,cream);
}

// Fictional framing is visually separated from the dated historical captions.
function coastIntro(s){
  const t=s.reduced?0:s.time,cut=Math.min(3,Math.floor(s.time/7.5));
  const card=[
    ['DICIEMBRE DE 1492','DECEMBER 1492','En diciembre de 1492, la expedición de Colón llegó a una isla habitada por comunidades indígenas.','In December 1492, Columbus’s expedition reached an island inhabited by Indigenous communities.'],
    ['LA NAVIDAD','LA NAVIDAD','Tras el naufragio de la Santa María, vecinos taínos ayudaron a rescatar la carga. Los españoles establecieron La Navidad.','After the Santa María ran aground, Taíno neighbors helped salvage its cargo. The Spanish established La Navidad.'],
    ['1493 · LA ISABELA','1493 · LA ISABELA','En el segundo viaje llegaron colonos, artesanos y religiosos. Más al este, en la costa norte, se fundó La Isabela.','The second voyage brought settlers, artisans and clergy. Farther east on the north coast, La Isabela was founded.'],
    ['FICCIÓN · YAÍ','FICTION · YAÍ','Tengo que avisar a las familias. Por las lomas puedo recoger ámbar. Por la bahía puedo llevar comida.','I have to warn the families. I can gather amber in the hills or carry food across the bay.']
  ][cut];
  const offset=Math.round((1-Math.min(1,t/30))*2700);
  eraBackground(c,6,offset,t,s.g.area.cols*32);
  if(cut===1){
    const x=110+Math.floor((t%7.5)*42);
    drawArt(c,'canoe',x,259+2*Math.sin(t*4),21);
    drawArt(c,'paddler',x-12,246,49);
    stamp(c,2,x+30,248,38);
    fx(c,9,loop(t),x-59,255,34);
  }else if(cut===3){
    drawLand(c,s.g.area,0,t);
    eraNeighbor(c,6,176,320,-1,t);
    eraActor(c,6,80,320,1,'idle',t);
  }
  rect(0,0,640,48,veil);
  text(card[lang],24,18,12,gold,'left');
  text('II   '+(cut+1)+' / 4',610,19,10,sea,'right');
  const y=cut===3?57:274;
  panel(28,y,584,80);
  wrap(card[2+lang],320,y+14,540,10);
  if(cut<3)text(pick('Cassá · pp. 21–25  /  Florida Museum','Cassá · pp. 21–25  /  Florida Museum'),320,y+62,8,sea);
  rect(0,354,640,30,navy);
  text(s.cinemaPause?pick('P  SEGUIR','P  RESUME'):pick('P  PAUSA','P  PAUSE'),80,366,9);
  text(pick('L  ENGLISH','L  ESPAÑOL'),320,366,9,sea);
  text(pick('SALTAR  >','SKIP  >'),546,366,9,gold);
}

function archive(s){
  const i=s.index,g=s.g,item=selected(s),entry=sourceEntry(s);
  const z=item.zone,t=s.reduced?0:s.time;
  if(i<6)drawWorld(c,s.areas[i],48,t);
  else eraBackground(c,i,0,t,s.areas[i].cols*32);
  rect(0,0,640,384,'#001127a0');panel(26,12,588,360);
  text(pick('MUSEO DE LA ISLA','ISLAND MUSEUM'),320,30,14,gold);
  text('ESC',567,33,9);text(countPieces(g)+'/'+collection.length,78,33,9,sea);
  text(pick('CAP. ','CH. ')+num(chapter(i)),492,33,8,sea);
  greca(46,53,548);
  for(let j=0;j<6;j++){
    const x=109+j*72,k=Math.floor(i/6)*6+j;
    rect(x,69,63,35,k===i?'#98522e':'#12364b');
    const found=owned(g,k);
    if(found)memoryArt(c,k,x+16,85,28);
    else text('?',x+16,82,10,'#7f9eb0');
    text(num(k+1),x+44,82,10,found?sea:cream);
    rect(x,103,63,2,k===i?gold:'#377382');
    if((!k||k>=6)&&owned(g,companionId(k)))bead(c,x+58,72,gold,true);
  }
  text('<',76,81,13,gold);text('>',564,81,13,gold);
  if(s.voicePage){
    drawTranscript(helpers(s),s);
    text(i===0?pick('ABAJO  PÁGINA   ·   C  VER LA APERTURA','DOWN  PAGE   ·   C  WATCH THE OPENING'):pick('ABAJO  PÁGINA   ·   ARRIBA  VOLVER','DOWN  PAGE   ·   UP  BACK'),320,309,8,gold);
  }else{
    const companion=i===0||i>=6;
    const tabs=companion?[pick('Pieza','Item'),pick('Secreto','Secret'),pick('Contexto','Context')]:[pick('Pieza','Item'),pick('Contexto','Context')];
    const pair=comparison(g,i);
    const tab=s.compare?3:!s.museum?tabs.length-1:s.extra?1:0;
    if(pair)tabs.push(pick('Comparar','Compare'));
    text(pick('ARRIBA','UP'),82,123,8,sea);
    tabs.forEach((str,j)=>{
      const x=124+j*416/tabs.length,w=Math.floor(416/tabs.length)-4;
      rect(x,114,w,25,j===tab?gold:'#15374d');
      text(str,x+w/2,123,9,j===tab?navy:cream);
    });
    if(pair&&s.compare){
      text(pair[lang],320,149,11,gold);
      for(const [j,id] of [i,companionId(i)].entries()){
        const x=j?456:184,art=collection[id];
        present(c,id,x,198,72,s.time-s.caseStart-j*.13,s.reduced);
        const title=art.title[lang];
        text(title,x,238,Math.min(9,Math.floor(254/title.length)));
        text(art.date,x,250,8,sea);
      }
      wrap(pair[lang+2],320,266,514,9,cream,11);
    }else if(entry&&s.museum){
      rect(49,150,112,111,'#15374d');
      rect(52,153,106,105,'#092538');
      rect(63,250,84,2,'#b68048');
      present(c,item.id,105,203,96,s.time-s.caseStart,s.reduced);
      const title=item.title[lang];
      text(title,377,152,Math.min(12,Math.floor(418/title.length)),gold);
      text(item.date+'  ·  '+item.place,377,173,9,sea);
      const size=lineCount(item.body[lang],414,10)>4?9:10;
      wrap(item.body[lang],377,194,414,size,cream,15);
      text(item.source,377,262,Math.min(8,Math.floor(410/item.source.length)),sea);
    }else if(entry){
      text(entry.title[lang],320,158,Math.min(12,Math.floor(520/entry.title[lang].length)),gold);
      wrap(entry.body[lang],320,184,524,10,cream,16);
      text(entry.source,320,261,Math.min(8,Math.floor(526/entry.source.length)),sea);
    }else{
      const q=s.areas[i].points.find(p=>p.type===(s.extra?'exhibit':'archive'));
      text(s.areas[i].name[lang],320,157,12,gold);
      const clue=s.extra?pick('Sigue los destellos turquesa hacia lo alto.','Follow the turquoise lights uphill.'):pick('Sigue el destello dorado.','Follow the gold glint.');
      text(clue,320,185,9);
      const fraction=q.x/(s.areas[i].cols*32);
      rect(110,214,420,3,'#37657b');
      for(let j=0;j<11;j++)rect(110+42*j,211,2,9,'#538c95');
      bead(c,110+fraction*420,215,s.extra?sea:gold,true,2);
      if(i===g.zone)rect(110+g.p.x/(g.area.cols*32)*420,221,4,5,cream);
      if(destination(s)>=0)text(pick('C  VOLVER POR LA PIEZA','C  GO BACK FOR THIS ITEM'),320,243,10,gold);
      else text(pick('Capítulo ','Chapter ')+num(chapter(i)),320,242,9,sea);
    }
    if(entry&&!s.compare){
      const canSpeak=s.museum&&s.sfxLevel;
      text('X  '+pick('FUENTE','SOURCE'),canSpeak?225:320,286,9,gold);
      if(canSpeak)text(speakingPiece()===item.id?pick('E  DETENER','E  STOP'):pick('E  ESCUCHAR','E  LISTEN'),422,286,9,gold);
    }
    const skill=talents.find(a=>a[0]>finds(g));
    if(skill)text(skill[lang+1]+' '+finds(g)+'/'+skill[0],180,311,8,sea);
    if(voicePages(s))text(pick('ABAJO  VOCES','DOWN  VOICES'),skill?459:320,311,8,sea);
  }
  text(pick('< ANTERIOR     VOLVER     SIGUIENTE >','< PREVIOUS      BACK         NEXT >'),320,340,10,gold);
}
function actor(g,x,t,reduced,passenger=0) {
  const p=g.p,feet=Math.round(p.y+40)-(p.boat?4:0);
  const frame=pose(g),face=g.cast?.face??p.face;
  const color=colors[g.cast?.id??g.gear.weapon];
  const swim=p.swim&&g.zone<=6;
  if(p.onGround)rect(x-12,feet-2,24,3,'#03142b71');
  if(g.power)aura(c,x,feet+(swim?9:0),g.power,t,color,reduced);
  if(p.dash&&!reduced){
    for(let j=1;j<=2;j++)fx(c,11,loop(t+j*.2,25),x-p.face*j*20,feet-17,50,p.face);
  }
  if(p.dash&&!reduced){
    for(let j=1;j<4;j++){c.globalAlpha=.33/j;eraActor(c,g.zone,x-j*p.face*13,feet,p.face,'dash',t);}
  }
  c.globalAlpha=p.inv>0&&p.inv<.98&&Math.floor(t*12)%2?.55:1;
  if(swim){
    // Use the outstretched swimming stroke for the release.
    drawArt(c,'swim',x,feet,48,face,g.cast?0:t);
  }else if(frame>=0){
    const recoil=g.cast&&!reduced?Math.round(3*g.cast.power*Math.sin(Math.PI*g.cast.age/g.cast.duration)):0;
    echoActor(c,g.zone,x-recoil*face,feet,face,frame);
  }else{
    const key=p.dash?'dash':p.boat?'idle':p.wall?'climb':!p.onGround?p.vy>25?'fall':'jump':Math.abs(p.vx)>20?'run':'idle';
    eraActor(c,g.zone,x,feet,p.wall||p.face,key,t);
  }
  c.globalAlpha=1;
  const boatX=x+passenger/2;
  if(p.boat)drawArt(c,'canoe',boatX,feet+11+2*Math.sin(t*5),passenger?20:17,p.face,t);
  if(!reduced&&swim)fx(c,13,loop(t,9),x-18*p.face,feet-13,30);
  if(!reduced&&p.boat&&Math.abs(p.vx)>20)fx(c,9,loop(t,16),boatX-(passenger?51:35)*p.face,feet-8,31);
  if(frame>=0)palms(c,x,feet,g,frame,color,reduced);
  if(g.echo&&!reduced){
    c.strokeStyle=sea;c.lineWidth=2;c.beginPath();c.arc(x,feet-20,28+(1-g.echo)*119,0,7);c.stroke();
  }
}
function scene(s) {
  const g=s.g,t=g.clock,z=g.zone,cam=Math.round(s.cam),p=g.p, mission=missions[z];
  if(z<6)drawWorld(c,g.area,cam,s.reduced?0:t,g.boss);
  else {
    eraBackground(c,z,cam,s.reduced?0:t,g.area.cols*32);
    if(z===6)drawLand(c,g.area,cam,s.reduced?0:t);
    else {
      // Bottomless drops: a stone shaft that falls into darkness, so it never reads as a UI box.
      for(const {from,w} of g.area.pits||[]){
        const px=Math.round(from*32-cam),pw=w*32;
        if(px+pw<0||px>640)continue;
        const depth=c.createLinearGradient(0,318,0,384);
        depth.addColorStop(0,'#3a2a3c');depth.addColorStop(.45,'#140d1e');depth.addColorStop(1,'#020106');
        c.fillStyle=depth;c.fillRect(px,318,pw,66);
        // Back wall strata, fading with depth.
        for(let row=0;row<5;row++){
          c.globalAlpha=.32-row*.06;c.fillStyle='#6b4f3f';
          const y=326+row*11,shift=row%2*14;
          for(let x=px+6-shift;x<px+pw-6;x+=28)c.fillRect(Math.max(px+6,x),y,Math.min(22,px+pw-6-Math.max(px+6,x)),1);
        }
        c.globalAlpha=1;
        // Falling grit, gives the shaft depth and motion.
        const anim=s.reduced?0:t;
        for(let i=0;i<w*2;i++){
          const fy=318+((anim*46+i*29)%66),fx2=px+10+((i*53)%Math.max(8,pw-20));
          c.globalAlpha=Math.max(0,.55-(fy-318)/90);c.fillStyle='#d8b98a';c.fillRect(Math.round(fx2),Math.round(fy),1,2);
        }
        c.globalAlpha=1;
      }
      for(const [x,y,w,ground] of g.area.strips)if(x+w>=cam&&x<cam+640)eraPlatform(c,z,x-cam,y,w,ground);
      for(const {from,w} of g.area.pits||[]){
        const px=Math.round(from*32-cam),pw=w*32;
        if(px+pw<0||px>640)continue;
        // Cut stone faces on both walls, an inner shadow, and a warm lip on the edge.
        for(const [x,dir] of [[px,1],[px+pw,-1]]){
          const wall=dir>0?x:x-6;
          c.fillStyle='#4a3529';c.fillRect(wall,322,6,62);
          c.fillStyle='#2a1c18';for(let y=330;y<384;y+=12)c.fillRect(wall,y,6,1);
          c.fillStyle='#0a0612';c.fillRect(dir>0?x+6:x-9,322,3,62);
          c.fillStyle='#ffe08a';c.fillRect(dir>0?x:x-6,320,6,2);
          c.fillStyle='#ff9a4a';c.fillRect(dir>0?x:x-2,322,2,4);
        }
        c.fillStyle='#00000066';c.fillRect(px+6,318,pw-12,4);
      }
    }
  }
  const target=nearest(g),anim=s.reduced?0:t;
  const weighing=g.scales&&g.scales.state!=='free';
  const secret=z===0&&g.gear.current&&!g.gear.wind;
  if(secret&&cam<555){
    for(let i=0;i<8;i++){
      const a=i*.785+anim*2;
      fx(c,7,loop(anim+i*.13),401-cam+36*Math.cos(a),106+18*Math.sin(a),23);
    }
    stamp(c,3,401-cam,122,47);
    for(let i=0;i<5;i++)fx(c,13,loop(anim+i*.1),401-cam,150+((i*27-anim*65)%135+135)%135,32);
  }
  if(z===6&&!g.route&&cam>1560&&cam<2700){
    stamp(c,4,2558-cam,124,38);
    stamp(c,5,2558-cam,311,44);
  }
  if(weighing)scaleArt(c,g,cam,anim);
  guardianArt(c,g,cam,anim,s.reduced);
  quemaArt(c,g,cam,t,s.reduced);
  lampArt(c,g,cam,t,s.reduced,lang);
  if(g.boss)stormArt(c,g,cam,s.reduced);
  for(const q of g.points) {
    if(z===5&&(g.boss||g.round)&&q.type==='danger')continue;
    const x=Math.round(q.x-cam),y=q.y,b=s.reduced?0:Math.sin(t*4+q.x)*2;
    if(q.type!=='danger'&&(x< -60||x>700)) continue;
    switch(q.type) {
      case 'npc':
        if(q.fled)break;
        eraNeighbor(c,z,x,y,p.x<q.x?-1:1,anim);
        if(!q.met)fx(c,14,2,x,y-60+b,52);
        break;
      case 'checkpoint':
        stamp(c,(g.checkpoint?32:16)+loop(anim,7,4),x+19,y);
        if(g.checkpoint)fx(c,7,loop(anim),x+19,y-50,24);
        break;
      case 'buzz':
        if(!(g.buzz&q.bit)){
          stamp(c,12,x,y,44);
          rect(x-40,y-56+b,80,42,navy);
          rect(x-38,y-54+b,76,38,'#ef548b');
          rect(x-37,y-53+b,74,36,'#430f4a');
          rect(x-36,y-52+b,72,16,'#b12968');
          fx(c,7,loop(anim),x+36,y-51+b,28);
          text(touch?'B VIRAL':'X VIRAL',x,y-48+b,8);text(finds(g)>=22?'+3 / -20':'+3 / -40',x,y-30+b,8,gold);
        }break;
      case 'danger':
        if(q.dead){
          if(!s.reduced&&q.defeatedAt!==undefined&&t-q.defeatedAt<.32)
            fx(c,10,Math.floor((t-q.defeatedAt)*25),x+q.offset,y-18,56);
          break;
        }
        if(z>=6){
          const watching=g.link?.kind==='letter'&&lookout(c,g,q,x,y);
          encounterArt(c,q,z,x,y,anim,cam,watching);
          if(q.bracing||q.aiming)pointer(x+q.offset,y-(q.aiming?106:56),red);
          if(!s.reduced&&t-q.impact<.23)fx(c,10,Math.floor((t-q.impact)*32),x+q.offset,y-23,q.heavy?68:38);
          break;
        }
        if(q.aquatic){
          const face=Math.cos(t*2+q.x)>0?1:-1;
          drawArt(c,'coralFish',x+q.offset,y+29+b,20,face,t);
          pointer(x+q.offset,y-9,red);
        } else {
          drawArt(c,'bird',x+q.offset,y-3,24,Math.cos(t*2+q.x)>0?1:-1,t);
          pointer(x+q.offset,y-36,red);
        }
        break;
      case 'fruit':
        if(!(g.picked&q.bit)){
          const kind=(z+Math.log2(q.bit)+1)%3;
          stamp(c,2+kind,x,y-5+b,36);
          fx(c,7,loop(anim+q.x,8),x+10,y-24+b,18);
        }
        break;
      case 'exhibit':
        if(!owned(g,companionId(z))){
          const near=Math.abs(q.x-p.x-9)<108&&p.y+40<q.y+94;
          const from=(q.from??q.x-70)-cam;
          for(let j=0;j<5;j++){
            const u=(j+anim%1)/5;
            rect(from+(x-from)*u,y+52-74*u-18*Math.sin(u*Math.PI),3,3,sea);
          }
          if(near)memoryArt(c,companionId(z),x,y-17+b,35);
          else fx(c,7,loop(anim,8),x,y-21+b,37);
        }
        break;
      case 'archive':
        if(!(g.archive&(1<<z))){
          memoryArt(c,z,x,y-17+b,32);
          fx(c,7,loop(anim+q.x,8),x+12,y-40+b,20);
        }
        break;
      case 'goal': {
        if(g.bits&q.bit) {
          if(z===0) {
            stamp(c,1,x,y,52);
            if(g.crops&q.bit)gem(x,y-43,3,2);
          }
          else if(courier(z)){
            const side=g.goals.indexOf(q)%2?-1:1;
            const nod=s.reduced||g.exchange?.q!==q?0:Math.max(0,1-(t-g.exchange.start)*2);
            eraNeighbor(c,z,x+side*Math.round(nod*5),y+Math.round(nod*3),side,anim);
          }
          else fx(c,15,6,x,y-16,32);
          break;
        }
        const h=y-17+b;
        if(target===q||z<6){
          for(let i=0;i<3;i++){
            const a=anim*2+i*2.094;
            fx(c,7,loop(anim+i*.23,10),x+20*Math.cos(a),h+16*Math.sin(a),18);
          }
        }
        if(z>=6){
          if(courier(z)){
            const pickup=g.goals.indexOf(q)%2===0;
            eraNeighbor(c,z,x,y,pickup?1:-1,anim);
            if(target===q)contact(c,x,y,pickup,anim);
          }else if(q.kind==='r'){
            const variant=z===6?1+(g.goals.indexOf(q)===3?1:0):0;
            eraNeighbor(c,z,x,y,-1,anim,variant);
          }
          else if(z===6&&g.goals.indexOf(q)===4)stamp(c,8,x,y+b,48);
          else emblem(c,z,q.kind,x,y+b,target===q);
          if(target!==q)break;
        }
        if(z===0) {drawArt(c,'yuca',x,y,24,1,t);}
        if(z===1)stamp(c,0,x,h+13,40);
        if(z===2)drawArt(c,'fish',x,y-5+b,18,-1,t);
        if(z===3)drawArt(c,'stone',x,y,29,1,t);
        if(z===4)drawArt(c,'canoe',x,y,12,1,t);
        if(z===5)drawArt(c,'paddler',x,y,40,-1,t);
        pointer(x,y-(z===5||z>=6?57:45)+b,gold);
        if(q.charge>0&&q.duration)focusLight(c,x,h,q.charge/q.duration,t,colors[g.gear.weapon],s.reduced);
        break;
      }
    }
  }
  const end=g.area.cols*32-cam;
  const guarding=g.guardian&&g.guardian.state!=='free';
  if(!g.boss&&!guarding&&!target && (z!==6||g.seals===3&&!weighing) && (z!==5||g.round===4) && (z!==29||g.council?.finished))stamp(c,14,end-47+4*Math.sin(anim*5),230,60);
  if(g.wave&&!g.wave.saved) {
    const x=g.wave.x-cam;
    const waveFrame=[0,1,2,3,2,1][loop(anim,8,6)];
    stamp(c,20+waveFrame,x-g.wave.dir*25,290,136,g.wave.dir,108);
    if(!s.reduced)fx(c,9,loop(t,13),x,239,52);
    const beacon=g.wave.safeX-cam,r=g.wave.radius;
    c.save();c.globalAlpha=.18;
    rect(beacon-r,179,r*2,101,sea);c.restore();
    for(const side of [-1,1]){
      const edge=beacon+side*r;
      fx(c,7,loop(anim,10),edge,236,28);
      rect(edge-2,212,4,49,sea);
    }
    pointer(beacon,174,sea);
    if(inReach(g)){
      disk(x,201,13,gold);
      text(touch?'B':'X',x,195,12);
    }
    drawArt(c,'turtle',x,244,19,g.wave.dir,t);
  }
  const council=g.council;
  if(council&&!council.finished){
    for(let i=0;i<3;i++){
      const x=end-459+i*168;
      eraNeighbor(c,z,x-27,319,1,anim,i-1);
      stamp(c,15,x+9,320,92);
      if(council.progress[i]>=1)fx(c,15,6,x,255,48);
      if(council.progress[i])focusLight(c,x,290,council.progress[i],t,sea,s.reduced);
      if(i===council.desk)pointer(x,249,gold);
    }
    const nodeX=end-290;
    // The six linked nodes dim in pairs as the neighborhood publishes.
    rect(nodeX-119,113,238,59,'#101833ed');
    rect(nodeX-95,142,192,3,'#f87181');
    for(let j=0;j<6;j++){
      const px=nodeX-95+j*38,py=143+(j%2?8:-8),col=council.progress[j>>1]>=1?sea:red;
      rect(px-1,py-8,3,16,col);
      disk(px,py,16,navy);disk(px,py,14,col);disk(px,py,12,navy);
      if(col===sea)fx(c,15,6,px,py,34);
      else stamp(c,[4,8,9,10,11,12][j],px,py+9,27);
    }
    if(council.phase>1.65&&!council.returned){
      c.save();c.globalAlpha=council.phase>2.4?1:.42;
      for(let j=0;j<15;j++)fx(c,12,loop(anim,16),end-570+j*40,300);
      c.restore();
    }
  }
  for(const a of g.shots)drawEcho(c,a,a.x-cam,colors[a.id],s.reduced,anim);
  let passenger=0;
  if(g.link?.kind==='escort'){
    const friend=g.trail?.[0];
    if(friend && Math.abs(friend.x-p.x-9)>14){
      const water=z===6?surface(g.area,friend.x):Infinity;
      if(friend.y>=water-5){
        const x=friend.x-cam,y=water-5+2*Math.sin(anim*5);
        companion(c,z,x,y,friend,anim);
        if(p.boat&&Math.abs(friend.x-p.x-9)<78)passenger=friend.x-p.x-9;
        else drawArt(c,'canoe',x,y+10,14,friend.face,anim);
      }else companion(c,z,friend.x-cam,friend.y,friend,anim);
    }
  }
  const px=Math.round(p.x+9-cam),py=Math.round(p.y+40);
  const duck=g.link?.tucked||g.hidden;
  c.save();
  if(duck){c.translate(0,py);c.scale(1,.69);c.translate(0,-py);}
  actor(g,px,t,s.reduced,passenger);
  c.restore();
  if(!handoff(c,g,px,py,cam,s.reduced)&&g.link?.kind==='letter')carried(c,g,px,py,anim);
  if(!s.reduced)for(const d of g.particles){
    if(d.row!==undefined)fx(c,d.row,Math.min(7,Math.floor((.38-d.t)*21)),d.x-cam,d.y);
    else if(d.glint)fx(c,7,loop(t,18),d.x-cam,d.y,19);
    else rect(d.x-cam,d.y,2,2,d.color);
  }
  // Let the line travel with the speaker, clear of the hero and the next task.
  for(const q of g.threats){
    if(!q.line||q.dead||q.stun||q.spokeAt===undefined||t-q.spokeAt>1.9)continue;
    const x=Math.round(q.x+q.offset-cam),y=q.y-99;
    const words=q.line[lang],w=words.length*8+16;
    if(x<w/2||x>640-w/2||Math.abs(x+cam-p.x-9)<w/2+20&&Math.abs(p.y+20-y-12)<39)continue;
    if(target&&Math.abs(x+cam-target.x)<w/2+20&&Math.abs(target.y-y-30)<38)continue;
    rect(x-w/2,y,w,22,veil);
    rect(x-4,y+22,8,3,red);rect(x-2,y+25,4,2,red);
    text(words,x,y+7,8,cream);
  }
  if(g.flash&&!s.reduced)rect(0,0,640,384,'#ff502928');
  if(g.respawn>0)rect(0,0,640,384,'#06142bac');
  hudBar(Math.max(0,Math.min(1,p.x/(g.area.cols*32-18))));
  const hero=eraCast[z].toUpperCase();
  text(hero,12,7,Math.min(9,Math.floor(68/hero.length)),gold,'left');
  const hp=maxHP(g),gap=Math.min(12,62/Math.max(1,hp-1));
  for(let j=0;j<hp;j++)fx(c,14,j<g.health?0:1,16+j*gap,26);
  const weapon=g.gear.weapon,arm=catalog[weapon][lang];
  rect(88,8,22,22,'#0b2a3a');rect(89,9,20,20,navy);
  c.strokeStyle=colors[weapon]+'99';c.lineWidth=1;c.strokeRect(88.5,8.5,21,21);
  eraIcon(c,weapon,99,19,16);
  text(arm,116,9,Math.min(8,Math.floor(68/arm.length)),colors[weapon],'left');
  text('Lv'+g.gear.rank[weapon]+(g.gear.food?' +'+g.gear.food:''),116,23,7,cream,'left');
  const name=(z<6?num(z+1):g.area.record.date)+'  '+g.area.name[lang];
  if(g.guardian&&g.guardian.state!=='free'){
    const title=guardianName(z,lang);
    text(title,331,7,Math.min(10,Math.floor(270/title.length)),gold);
    for(let i=0;i<3;i++)bead(c,311+i*20,28,'#3fcfc0',i<g.wards);
  }else if(g.boss){
    text(pick('RAYA DEL TEMPORAL','STORM RAY'),331,6,11,gold);
    for(let i=0;i<4;i++)bead(c,301+i*20,28,'#3fcfc0',i<g.round);
  }else{
    text(name,331,7,Math.min(10,Math.floor(272/name.length)));
    const job=weighing?pick('Rompe los sellos','Break the seals'):z<6?mission[lang]:target?goalInfo(g,target,lang):council&&!council.finished?pick('Asamblea','Assembly'):pick('A la derecha','To the right');
    const line=weighing?job:job+'  '+g.goals.filter(q=>g.bits&q.bit).length+'/6';
    const size=Math.min(8,Math.floor(252/line.length));
    text(line,337,23,size,gold);
  }
  keycap(530,8,'E',pick('FORJA','FORGE'));
  keycap(530,22,'I',pick('MUSEO','MUSEUM'));
  if(g.link&&g.link.kind!=='letter'){
    rect(12,96,157,29,veil);
    text(challenge(g,lang),90,105,8,g.link.clean?sea:red);

  }
  if(s.visit){
    rect(12,166,97,22,veil);
    text(pick('VISITA','REVISIT'),60,173,8,sea);
  }
  if(z>=26&&!s.reel){
    rect(12,128,115,27,veil);text(pick('ATENCIÓN ','FOCUS ')+Math.floor(g.focus),69,133,8);
    rect(19,145,g.focus,5,g.focus<35?red:sea);
  }
  if(g.drop?.time>0){
    rect(12,46,117,29,veil);gem(25,58,g.drop.material,2);
    text('+'+g.drop.count+' '+material(g.drop.material),81,56,8,jewel[g.drop.material]);
  }
  const guide=target?target.x:g.area.cols*32-15;
  if(!g.boss&&!weighing&&!(g.guardian&&g.guardian.state!=='free')&&(!g.council||g.council.finished)&&(guide<cam+26 || guide>cam+614)) {
    const left=guide<cam+26;
    stamp(c,14,left?21:619,174,39,left?-1:1);
    text(Math.ceil(Math.abs(guide-p.x)/32)+'m',left?22:618,180,8);
  }
  if(s.reel){
    // Cinematics draw the world as a backdrop: no gameplay hints under them.
  }else if(weighing){
    panel(105,45,395,48);
    text(pick('BALANZA DEL TRIBUTO','SCALES OF TRIBUTE')+'  '+g.seals+'/3',302,54,10,gold);
    text(scaleHint(g.scales,lang,g.gear.weapon===1).replace('X',touch?'B':'X'),302,74,9,sea);
  }else if(secret&&p.x>90&&p.x<540){
    panel(116,44,421,36);
    text(pick('Salta y pulsa C dos veces bajo la concha','Jump and dash twice below the shell'),326,58,9,sea);
  }else if(z===6&&!g.route&&p.x>1940&&p.x<2590){
    panel(136,44,424,36);
    text(pick('Arriba · ámbar  /  Canoa · dos reservas','High trail · amber  /  Canoe · two meals'),348,58,9,gold);
  }else if(council&&!council.finished){
    panel(70,45,500,48);const j=council.desk*2;
    text(pick('EL SISTEMA · ','THE SYSTEM · ')+network[j][lang]+' + '+network[j+1][lang],320,55,9,gold);
    text(council.returned?pick('Contramarea · +35 atención','Undertow · +35 focus'):council.phase>1.65?pick('Salta o usa C en la onda · +35 atención','Jump or dash into the wave · +35 focus'):g.focus<35?pick('Suelta todo para recuperar atención','Release to recover focus'):pick('Mantén X en la mesa para publicar en grupo','Hold X at the desk to publish together').replace(' X ',touch?' B ':' X '),320,74,9);
  }else if(g.guardian&&g.guardian.state!=='free'){
    const hintY=touch?42:331,b=g.guardian;
    panel(118,hintY,404,42);
    const danger=b.state==='warn'||b.state==='attack';
    text(guardianHint(g,lang).replace(/\bX\b/,touch?'B':'X'),320,hintY+16,10,b.state==='open'?sea:danger?'#ff8a7a':cream);
  }else if(g.boss){
    const hintY=touch?42:331;
    panel(78,hintY,484,42);
    text(cue(g,lang,touch),320,hintY+16,10,g.boss.state==='open'||g.wave?sea:cream);
    if(g.boss.state==='open')text('C',g.boss.canoe-cam,172,12,sea);
  } else if(g.threats.some(q=>q.elite&&!q.dead&&q.pulse<.65&&Math.abs(p.x-q.x)<267)){
    panel(149,46,360,34);text(pick('C contra el orbe para devolverlo','Dash into the orb to return it'),329,59,9,sea);
  } else if(g.notice>0&&s.mode!=='transition') {
    const size=s.large?11:9,lines=Math.ceil(s.message.length*size/420);
    panel(135,45,449,14+lines*(size+8));wrap(s.message,360,56,428,size);
  } else if(!courier(z)&&(g.banner>0 || (target && Math.abs(target.x-p.x)<85) || p.x<380)) {
    let tip=z<6?mission[lang+2]:target?hint(g,target,lang):pick('Sigue a la derecha','Go right');
    if(z===6&&p.boat)tip=pick('Z salta · C impulso · abajo bucea','Z jump · C dash · down to dive');
    if(z===29&&target)tip=network[g.goals.indexOf(target)][lang]+' · '+tip;
    if(!z&&p.x>=260)tip=pick('Mantén X · fibra / arriba + X · reserva','Hold X · fiber / up + X · food');
    if(!z&&p.x<260)tip=pick('Flechas · Z salta · C impulso · X interactúa','Move · Z jump · C dash · X interact');
    if(touch)tip=tip.replace(/\bX\b/g,'B').replace(/\bZ\b/g,'A');
    if(s.large){
      const lines=Math.ceil(tip.length*11/416);
      panel(135,45,442,14+lines*19);wrap(tip,356,56,424,11);
    }else{panel(135,45,442,33);text(tip,356,57,Math.min(9,Math.floor(424/tip.length)),cream);}
  }
}

function helpers(s){
  return {c,text,rect,panel,wrap,pick,lang,touch,scene:()=>scene(s)};
}
export function paint(ctx,s) {
  c=ctx;lang=s.lang;touch=s.touch;
  if(s.mode==='loading') {
    rect(0,0,640,384,navy);
    if(s.error){text(s.error,320,187,12,gold);return;}
    // Generic font: the pixel font may still be loading.
    c.font='bold 22px monospace';c.textAlign='center';c.textBaseline='top';c.fillStyle=gold;c.fillText('QUISQUEYA',320,166);
    const f=s.loading?s.loading.done/s.loading.total:0;
    rect(220,200,200,6,'#1d3a52');rect(220,200,Math.round(200*f),6,gold);
    c.font='11px monospace';c.fillStyle=sea;c.fillText(Math.round(f*100)+'%',320,216);
    return;
  }
  if(s.mode==='title')return title(s);
  if(s.reel&&['opening','arrival','transition','ending'].includes(s.mode))return drawReel(helpers(s),s);
  if(s.mode==='faces'){
    if(s.faceBack==='title')title(s);else if(s.g)scene(s);
    return drawFaces(s,{c,text,rect,panel,pick});
  }
  if(s.mode==='options'){
    if(s.back==='title'){title(s);rect(0,0,640,384,'#011125b0');}else scene(s);
    return drawOptions(s,{panel,rect,text,pick,gold,sea,cream});
  }
  if(s.mode==='forge')return forge(s);
  if(s.mode==='timeline')return timeline(s);
  if(s.mode==='archive')return archive(s);
  if(s.mode==='chapter'&&s.g.zone===6)return coastIntro(s);
  const quake=!s.reduced&&s.g?.quake>0?Math.round(Math.sin(s.time*90)*4*Math.min(1,s.g.quake*4)):0;
  if(quake){c.save();c.translate(quake,0);}
  scene(s);
  if(quake)c.restore();
  if(s.mode==='play'){
    if(s.g.discovery&&s.g.clock-s.g.discovery.start<2.7)reveal(helpers(s),s);
    else narrationBox(helpers(s),s);
  }
  if(s.mode==='chapter'){
    rect(0,0,640,384,'#061726b0');
    const g=s.g,a=g.area.record;
    panel(42,32,556,320);
    const act=actOf(g.zone);
    text(pick('ACTO ','ACT ')+act.n+'  ·  '+act.title[lang].toUpperCase(),320,42,7,opensAct(g.zone)?gold:'#7fa6b4');
    text(num(chapter(g.zone))+'   ·   '+a.date,320,59,11,sea);
    text(a.title[lang],320,89,15,gold);
    wrap(a.body[lang],320,130,504,10);
    text(a.source,320,224,9,sea);
    text(pick('Ficción','Fiction')+' · '+eraCast[g.zone]+' · '+g.area.task[lang].split('|')[0],320,261,10);
    const met=chapterFaces(people,g.zone);
    if(met.total)text(pick('Rostros · ','Faces · ')+met.names.join(' · ')+(met.more?' +'+met.more:'')+'   G',320,284,8,gold);
    text(pick('ENTRAR  >','ENTER  >'),320,309,13,gold);
  }
  if(s.mode==='pause')pauseMenu(s);

  // Between the areas of chapter I there is nothing to say: a short card.
  if(s.mode==='transition') {
    rect(0,0,640,384,'#031626c9');text(s.g.area.name[lang],320,139,16,gold);
    text(pick('La comunidad avanza contigo','The community moves with you'),320,180,10);
    text('>  '+s.areas[s.g.zone+1].name[lang],320,227,12,sea);
    const z=s.g.zone,t=s.reduced?0:s.time;
    eraActor(c,z,320,108,1,'idle',t);
    if(s.g.archive&(1<<z))memoryArt(c,z,380,88,42);
  }
}
