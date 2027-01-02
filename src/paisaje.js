import {wash,wade} from './orilla.js';
import {duckFrame,drop} from './agacharse.js';
import {actorLight,contactShadow} from './actorLight.js';
import {collection,owned,companionId,selected,countPieces,comparison} from './museo.js';
import {present,reveal} from './vitrina.js';
import {speakingPiece} from './vozMuseo.js';
import {courier,contact,lookout,handoff} from './carta.js';
import {drawCover} from './portada.js';
import {scaleArt,scaleHint} from './tributoArt.js';
import {destination} from './visitas.js';
import {surface} from './travesia.js';
import {stormArt,cue,calmLight,waveCrest,rescueFront} from './tempestArt.js';
import {guardianArt,guardForeground} from './guardianArt.js';
import {quemaArt} from './quemaArt.js';
import {lampArt} from './vigilanciaArt.js';
import {guardianHint,guardianName,needed} from './guardian.js';
import {memoryArt,stamp,fx,trim,loop,encounterArt,companion,bead,higuero,remera} from './estampas.js';
import {pose,aura,palms,focusLight,drawEcho,echoEnd} from './eco.js';
import {weaponPose} from './cuchillos.js';
import {stowed,wielded,missile,effects,armourLayer,dress,weaponIcon,armorIcon,itemArt} from './armas.js';
import {arms,armors,perks,kinds,shelf,weaponOf,armorOf,owns,wears} from './equipo.js';
import {weaponRects} from './armasAtlas.js';
import {emblem} from './insignias.js';
import {catalog,chapter,price,colors,maxHP,targetY} from './forja.js';
import {records,sourceEntry} from './fuentes.js';
import {finds,talents} from './legado.js';
import {inReach,rescueX,rescueRadius,groundY} from './temporal.js';
import {fanActor,handAt,crouchActor,echoActor,eraIcon,eraCast,eraActor,eraBackground,eraPlatform,eraNeighbor,eraScenery,wearing} from './eraArt.js';
import {network,hint,goalInfo,challenge} from './siglos.js';
import {drawArt} from './ancestralArt.js';
import {friends,guasabara,remolino} from './amigos.js';
import {sowPose,mound,cutting,entry,clods,planted} from './siembra.js';
import {STRIKE,BLOW,HIP,ballArc,hipFlash,netFan,netBag,netLine,float,pictograph,dust,conch,rings,BLOW_MOUTH,BLOW_HAND} from './gestos.js';
import {drawWorld,drawArrival,drawLand,islandScenery} from './isla.js';
import {missions,nearest,canBoard} from './conuco.js';
import {drawOptions} from './opciones.js';
import {drawReel,narrationBox,drawTranscript,voicePages} from './escenas.js';
import {actOf,opensAct,byId,coastCards} from './guion.js';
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
// Side plates under the HUD share the top strip's ink and gold corners:
// an icon well, a small gold label and the state in its own colour.
const amber='#ff9162';
function iconWell(x,y,color){
  rect(x,y,20,20,'#030d18');
  rect(x,y,20,1,'#1d3d50');rect(x,y+19,20,1,'#020810');
  rect(x+1,y+1,1,18,color+'55');
}
function glyph(kind,x,y,color,lost){
  c.fillStyle=color;
  const px=(a,b,w=1,h=1)=>c.fillRect(x+a,y+b,w,h);
  if(kind==='letter'){
    px(2,4,12,9);c.fillStyle='#030d18';px(3,5,10,7);c.fillStyle=color;
    for(let i=0;i<5;i++){px(3+i,5+i);px(12-i,5+i);}
    c.fillStyle=lost?'#5b2a33':'#e0453a';px(7,9,3,2);
  }else if(kind==='relay'){
    px(3,2,10,2);px(3,13,10,2);
    for(let i=0;i<4;i++){px(4+i,4+i,8-2*i,1);px(4+i,12-i,8-2*i,1);}
  }else if(kind==='escort'){
    px(3,3,3,3);px(2,7,5,6);px(10,4,3,3);px(9,8,5,5);
  }else if(kind==='verify'){
    // A phone with a check on its screen: verify before forwarding.
    px(4,0,8,16);c.fillStyle='#030d18';px(5,2,6,11);c.fillStyle=color;px(7,14,2,1);
    px(5,8);px(6,9);px(7,10);px(8,9);px(9,8);px(10,7);px(10,6);
  }else{
    // An eye for public attention: outline, light sclera, iris and pupil.
    const span=[[5,6],[3,10],[2,12],[1,14],[1,14],[2,12],[3,10],[5,6]];
    span.forEach(([a,n],i)=>px(a,4+i,n,1));
    c.fillStyle=cream;
    span.slice(1,-1).forEach(([a,n],i)=>px(a+1,5+i,n-2,1));
    c.fillStyle=color;px(6,5,4,6);c.fillStyle='#030d18';px(7,6,2,4);
    c.fillStyle='#ffffff';px(7,6);
  }
  if(lost){c.fillStyle=red;for(let i=0;i<14;i++)c.fillRect(x+1+i,y+1+i,2,1);}
}
function bonusPlate(g,lang,t){
  const a=g.link,label=challenge(g,lang),lost=!a.clean;
  const color=lost?red:a.watched?amber:sea;
  const w=Math.max(150,label.length*8+44),x=10,y=94;
  panelPlate(x,y,w,32);
  iconWell(x+5,y+6,color);
  const shake=a.watched&&!lost?Math.round(Math.sin(t*38)):0;
  glyph(a.kind,x+7+shake,y+8,color,lost);
  text(lang?'BONUS':'BONO',x+31,y+5,7,gold,'left');
  text(label,x+31,y+15,8,color,'left');
  // A thin track along the bottom: the relay's time or the letter's exposure.
  const share=lost?0:a.kind==='relay'?a.seconds/7:a.kind==='letter'?1-Math.min(1,a.exposure/.76):1;
  if(a.kind==='relay'||a.kind==='letter'){
    rect(x+31,y+27,w-37,2,'#0b2233');
    rect(x+31,y+27,Math.round((w-37)*share),2,share<.35?red:color);
  }
}
function focusPlate(focus,lang,t){
  const x=10,y=130,w=150,low=focus<35;
  const color=low?red:sea;
  panelPlate(x,y,w,32);
  iconWell(x+5,y+6,color);
  glyph('focus',x+7,y+8,low&&Math.floor(t*4)%2?amber:color,false);
  text(lang?'FOCUS':'ATENCIÓN',x+31,y+5,7,gold,'left');
  text(String(Math.floor(focus)),x+w-13,y+5,7,cream,'right');
  // Twenty segments of five points each, the last one partly lit.
  for(let i=0;i<20;i++){
    const sx=x+31+i*5,fill=Math.max(0,Math.min(1,(focus-i*5)/5));
    rect(sx,y+16,4,9,'#0b2233');
    if(fill>0){
      rect(sx,y+16+Math.round(9*(1-fill)),4,Math.round(9*fill),color);
      rect(sx,y+16+Math.round(9*(1-fill)),4,1,'#e8fff9');
    }
  }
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
  const keys=touch?[['A',pick('SALTA','JUMP')],['C',pick('IMPULSO','DASH')],['B',pick('ACCIÓN','ACTION')],['V',pick('ARMA','WEAPON')]]
    :[['Z',pick('SALTA','JUMP')],['C',pick('IMPULSO','DASH')],['X',pick('ACCIÓN','ACTION')],['V',pick('ARMA','WEAPON')],['P',pick('SEGUIR','RESUME')]];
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
const kindName={melee:['Cuerpo a cuerpo','Melee'],thrust:['Estocada larga','Long thrust'],arrow:['Flecha en arco','Arcing arrow'],bolt:['Virote recto','Straight bolt'],
  shot:['Disparo','Shot'],spread:['Tres balines','Three pellets'],rocket:['Cohete · explota','Rocket · explodes'],fan:['Tres cuchillos','Three knives']};
// The icon sheet holds nine echo slots; the double-jump charm draws its own.
function echoIcon(c,j,x,y,side=16){
  if(j<9)return eraIcon(c,j,x,y,side);
  const u=side/16;
  c.save();c.fillStyle=colors[j];
  for(const dy of [1,6]){
    c.beginPath();
    c.moveTo(x-5*u,y+dy*u);
    c.lineTo(x,y+(dy-4)*u);
    c.lineTo(x+5*u,y+dy*u);
    c.lineTo(x,y+(dy-2)*u);
    c.closePath();c.fill();
  }
  c.restore();
}
function forgeTabs(s){
  [pick('ECOS','ECHOES'),pick('ARMAS','WEAPONS'),pick('ATUENDOS','OUTFITS')].forEach((label,j)=>{
    const x=40+j*82,on=j===(s.tab|0);
    rect(x,64,79,19,on?'#f6cd6a':'#0c2234');
    if(on)rect(x,82,79,1,'#9a4a24');
    text(label,x+40,69,8,on?navy:cream);
  });
}
function forge(s){
  const b=s.g.gear,tab=s.tab|0,z=s.g.zone,list=shelf(tab,z),i=list[s.cursor]??list[0];
  rect(0,0,640,384,'#011125c9');panel(23,14,594,356);
  text(pick('FORJA','FORGE'),47,33,15,gold,'left');
  for(let j=0;j<4;j++){
    const x=164+j*112;
    gem(x,37,j,2);text(material(j)+' '+(j===3?b.food:b.stock[j]),x+13,34,9,jewel[j],'left');
  }
  rect(41,59,557,1,'#266275');
  forgeTabs(s);
  const status={visit:pick('Visita · forja en la campaña','Visit · forge in story mode'),ready:pick('¡Equipado!','Equipped!'),short:pick('Faltan materiales','Missing materials'),
    locked:pick('Sigue la historia','Advance the story'),max:pick('Al máximo','Max level'),off:pick('Atuendo guardado','Outfit removed')};
  rect(302,251,146,44,'#175960');rect(455,251,139,44,'#78452b');
  rect(42,328,554,1,'#266275');
  text(pick('E VOLVER  ·  < > PESTAÑAS  ·  X eco  ·  V arma','E BACK  ·  < > TABS  ·  X echo  ·  V weapon'),320,344,9,gold);
  if(tab===0)return echoShelf(s,b,i,status);
  const weapon=tab===1,table=weapon?arms:armors,worn=weapon?weaponOf(b,z):armorOf(b,z);
  list.forEach((j,row)=>{
    const y=88+row*26,on=j===i,mine=weapon?owns(b,j):wears(b,j);
    rect(40,y,241,23,on?'#215665':'#102b40');
    rect(40,y,3,23,j===worn?gold:'#3f7186');
    if(weapon)weaponIcon(c,j,58,y+11,28);else armorIcon(c,j,58,y+11,20);
    const label=(j===worn?'* ':'  ')+table[j][lang];
    text(label,76,y+7,Math.min(9,Math.floor(150/label.length)),on?gold:cream,'left');
    text(j===worn?pick('EN USO','ON'):mine?pick('TUYA','OWNED'):'+',272,y+7,8,j===worn?sea:mine?cream:gold,'right');
  });
  if(!list.length)text(pick('Nada de esta época','Nothing from this era'),160,100,9,cream);
  if(i===undefined)return;
  const item=table[i],mine=weapon?owns(b,i):wears(b,i);
  text(weapon?pick('ARMA DE LA ÉPOCA','WEAPON OF THE ERA'):pick('ATUENDO DE LA ÉPOCA','OUTFIT OF THE ERA'),448,92,9,sea);
  if(weapon){const [,,w,h]=weaponRects[i];itemArt(c,false,i,449,h>20?133:128,Math.max(w,h)>24?2:3);}else itemArt(c,true,i,449,129,2);
  text(item[lang],449,155,12,gold);
  wrap(item[(weapon?5:6)+lang],449,178,293,8);
  const hits=item[4]===1?pick('Absorbe 1 golpe','Absorbs 1 hit'):pick('Absorbe ','Absorbs ')+item[4]+pick(' golpes',' hits');
  const info=weapon?kindName[kinds[i].kind][lang]+' · '+pick('daño ','damage ')+(kinds[i].dmg+Math.floor(z/10)):(item[4]?hits+' · ':'')+perks[item[8]][lang?'en':'es'];
  text(info,449,210,weapon?9:8,weapon?cream:sea);
  if(!mine)item[weapon?4:5].forEach((n,j)=>{gem(353+j*77,229,j,2);text('×'+n,382+j*77,225,10,n>b.stock[j]?red:cream);});
  else text(i===worn?pick('Equipada','Equipped'):pick('En tu inventario','In your inventory'),449,226,10,gold);
  text(!mine?pick('Z FORJAR','Z FORGE'):!weapon&&i===worn?pick('Z QUITAR','Z REMOVE'):pick('Z EQUIPAR','Z EQUIP'),375,268,10);
  text(pick('< > PESTAÑA','< > TAB'),524,268,10,gold);
  text(status[s.feedback]||(s.visit?status.visit:null)||pick('* En uso · un arma y un atuendo','* Equipped · one weapon, one outfit'),448,306,8,sea);
}
function echoShelf(s,b,i,status){
  const item=catalog[i],rank=b.rank[i],cost=price(b,i);
  catalog.forEach((it,j)=>{
    const y=88+j*22,on=j===i;
    rect(40,y,241,20,on?'#215665':'#102b40');
    rect(40,y,3,20,colors[j]);
    const active=j===b.weapon||j===b.charm;
    echoIcon(c,j,56,y+10,16);
    text((active?'* ':'  ')+it[lang],70,y+6,9,on?gold:cream,'left');
    text(s.g.zone<it[2]?'--':b.rank[j]?'Lv'+b.rank[j]:'+',259,y+6,9,active?sea:gold,'right');
  });
  text(i<6?pick('ARMA DE ECO','ECHO WEAPON'):pick('TALISMÁN','CHARM'),448,92,9,sea);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6+(s.reduced?0:s.time*.5);
    rect(447+Math.cos(a)*32,124+Math.sin(a)*22,3,3,colors[i]);
  }
  if(i<6)fx(c,i,s.reduced?0:loop(s.time,12),449,124,52);
  else echoIcon(c,i,449,124,32);
  text(item[lang]+'  '+rank+'/3',449,155,12,colors[i]);
  wrap(item[4+lang],449,180,293,9);
  const locked=s.g.zone<item[2];
  if(locked)text(pick('Abre en ','Opens in ')+(item[2]<6?pick('zona ','area ')+num(item[2]+1):pick('cap. ','ch. ')+num(chapter(item[2]))),449,222,10,gold);
  else if(rank===3)text(pick('NIVEL MÁXIMO','MAX LEVEL'),449,222,10,gold);
  else cost.forEach((n,j)=>{gem(353+j*77,225,j,2);text('×'+n,382+j*77,221,10,n>b.stock[j]?red:cream);});
  text(rank?pick('Z EQUIPAR','Z EQUIP'):pick('Z FORJAR','Z FORGE'),375,268,10);
  text(pick('X MEJORAR','X UPGRADE'),524,268,10,gold);
  text(status[s.feedback]||(s.visit?status.visit:null)||pick('* En uso · un eco y un talismán','* Equipped · one echo and one charm'),448,306,8,sea);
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
  const timing=s.coastCut??{cut:Math.min(3,Math.floor(s.time/7.5)),local:s.time%7.5,total:30};
  const t=s.reduced?0:s.time,cut=timing.cut,local=s.reduced?0:timing.local;
  const heads=[['DICIEMBRE DE 1492','DECEMBER 1492'],['LA NAVIDAD','LA NAVIDAD'],['1493 · LA ISABELA','1493 · LA ISABELA'],['YAÍ','YAÍ']];
  const said=byId.get(coastCards[cut]);
  const card=[...heads[cut],said.es,said.en];
  const offset=Math.round((1-Math.min(1,t/timing.total))*2700);
  eraBackground(c,6,offset,t,s.g.area.cols*32);
  if(cut===1){
    const x=110+Math.floor(local*42);
    // She kneels inside the hull: drawn first, so the gunwale hides her legs.
    const bobY=Math.round(2*Math.sin(t*4));
    drawArt(c,'paddler',x-12,259+bobY,49);
    stamp(c,2,x+30,255+bobY,34);
    drawArt(c,'canoe',x,266+bobY,21);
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
    const reading=s.reading?pick('E DETENER','E STOP'):pick('E ESCUCHAR','E LISTEN');
    text(pick('ABAJO PÁGINA','DOWN PAGE')+'   ·   '+reading+(i===0?pick('   ·   C APERTURA','   ·   C OPENING'):''),320,309,8,gold);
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
      const canSpeak=s.museum&&s.voiceLevel;
      text('X  '+pick('FUENTE','SOURCE'),canSpeak?225:320,286,9,gold);
      if(canSpeak)text(speakingPiece()===item.id?pick('E  DETENER','E  STOP'):pick('E  ESCUCHAR','E  LISTEN'),422,286,9,gold);
    }
    const skill=talents.find(a=>a[0]>finds(g));
    if(skill)text(skill[lang+1]+' '+finds(g)+'/'+skill[0],180,311,8,sea);
    if(voicePages(s))text(pick('ABAJO  VOCES','DOWN  VOICES'),skill?459:320,311,8,sea);
  }
  text(pick('< ANTERIOR     VOLVER     SIGUIENTE >','< PREVIOUS      BACK         NEXT >'),320,340,10,gold);
}
// Holding the sprint in place: energy tongues rise behind the body, motes
// are pulled in from all sides and a ring tightens at the heels, all faster
// as the charge builds, in warm light that turns gold at full charge.
function chargeUp(p,x,feet,t,reduced){
  const level=p.sprint,full=level===1,tint=full?gold:'#ffe2a6',mid=feet-20;
  // Reduced motion keeps the same pieces, frozen in place.
  if(reduced)t=0;
  c.save();c.globalAlpha=1;
  const halo=c.createRadialGradient(x,mid,2,x,mid,34);
  halo.addColorStop(0,full?'#ffcf59a8':'#ffe2a670');halo.addColorStop(1,'#ffe2a600');
  c.fillStyle=halo;c.fillRect(x-34,mid-34,68,58);
  for(let k=0;k<7;k++){
    const flick=.55+.45*Math.sin(t*(14+k*3)+k*1.7);
    const h=Math.round((10+22*Math.max(.25,level))*flick),bx=x-15+k*5;
    // Each tongue narrows and fades toward a bright tip, like a flame.
    for(let y=0;y<h;y+=2){
      const u=y/h,w=u<.45?3:u<.8?2:1;
      c.globalAlpha=(.25+.6*level)*(1-u*.7);
      rect(bx+(3-w)/2,feet-y-2,w,2,u>.75?cream:tint);
    }
  }
  const speed=1.4+level*2;
  for(let i=0;i<10+Math.floor(level*8);i++){
    const u=(t*speed+i*.173)%1,a=i*2.39+Math.floor(t*speed+i*.173)*1.1;
    const r=(1-u)*(34+10*level)+8,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.75;
    const col=i%4===0?cream:tint;
    c.globalAlpha=Math.min(1,u*3);
    rect(x+dx-1,mid+dy-1,3,3,col);
    c.globalAlpha=Math.min(1,u*3)*.5;
    rect(x+dx*1.2,mid+dy*1.2,2,2,col);
  }
  for(let k=0;k<2;k++){
    const u=(t*(1.5+level*1.5)+k*.5)%1,w=Math.round(30*(1-u)+8),h=Math.max(2,Math.round(w/4));
    c.globalAlpha=.4+.6*u;
    for(let j=0;j<24;j++){
      if(j%4===3)continue;
      const a=j/24*Math.PI*2;
      rect(x+Math.cos(a)*w-1,feet-1+Math.sin(a)*h,3,2,tint);
    }
  }
  if(full)for(let j=0;j<6;j++){
    const u=(t*3+j*.23)%1,side=j%2?1:-1;
    c.globalAlpha=1-u;
    rect(x+side*(18+(j%3)*3),feet-6-u*44,2,5+(j%3)*2,j%3?gold:cream);
  }
  c.restore();
}
// Sprint afterimages: the runner's own recent frames (g.afterimages, one
// per tick), redrawn in their own colours and fading behind.
function afterimages(g,x){
  const p=g.p;
  for(let k=2;k>=0;k--){
    const s=g.afterimages?.[3+k*4];
    if(!s)continue;
    c.globalAlpha=s.level*[.55,.34,.18][k];
    eraActor(c,g.zone,Math.round(x+s.wx-(p.x+9)),s.feet,s.face,s.key,s.phase);
  }
  c.globalAlpha=1;
}
// Wind lines that rush past the body from the front at full speed.
function windLines(p,x,feet,t){
  c.save();c.translate(x,feet);c.scale(p.face,1);
  for(let i=0;i<5;i++){
    const u=(t*3.6+i*.29)%1,len=12+(i*7)%14;
    c.globalAlpha=Math.sin(Math.PI*u)*.75*p.wake;
    rect(34-u*96,-9-(i*11)%38,len,1,cream);
  }
  c.restore();
}
// A canoe sits in the water in two layers: the far rim and the hollow
// interior go behind whoever rides it, the near side goes in front, so the
// rider stands inside the hull with the legs hidden below the gunwale.
const HULL=20,RIDDEN=HULL,KEEL=7,WET=4,SEAT=3,GUNWALE=.51;
function canoeLayer(x,bottom,face,t,height,part){
  // Only mask the rider behind the near gunwale. Keep the curved keel intact.
  const keel=Math.round(bottom),cx=Math.round(x);
  c.save();
  if(part==='front'){
    const depth=Math.round(height*GUNWALE);
    c.beginPath();c.rect(cx-height*4,keel-depth,height*8,depth);c.clip();
  }else{
    c.fillStyle='#12364288';
    for(let i=0;i<4;i++){
      const radius=Math.round(height*(2.7-i*i*.12));
      c.fillRect(cx-radius,keel-1+i,radius*2,1);
    }
    c.fillStyle='#96ffdb99';
    for(const side of [-1,1]){
      const drift=Math.round(2*Math.sin(t*4+side));
      c.fillRect(cx+side*(height*2+drift)-6,keel,12,1);
      c.fillRect(cx+side*(height+drift)-3,keel+2,6,1);
    }
  }
  drawArt(c,'canoe',x,bottom,height,face,t);
  c.restore();
}
function hull(x,water,face,t,height=HULL,part='all'){
  canoeLayer(x,water+KEEL,face,t,height,part);
}
const bob=(t,reduced)=>reduced?0:Math.round(2*Math.sin(t*5));
function actor(g,x,t,reduced,passenger=0,rider=null) {
  const p=g.p,water=Math.round(p.y+40),ground=water+(p.boat?SEAT+bob(t,reduced):0);
  const boatX=x+passenger/2,boatH=RIDDEN,swell=water+bob(t,reduced);
  if(p.boat){
    hull(boatX,swell,p.face,t,boatH,'back');
    rider?.(ground);
    // Paddling: Yaí kneels in the hull and strokes with a nahe, unless she
    // is mid-attack, when the standing pose below takes over.
    if(!g.swing&&!g.cast){
      const hip=Math.round(swell+KEEL-boatH*GUNWALE)-1,moving=Math.abs(p.vx)>20;
      const stroke=moving&&!reduced?Math.floor(t*7):1;
      c.globalAlpha=p.inv>0&&p.inv<.98&&Math.floor(t*12)%2?.55:1;
      remera(c,x,hip,p.face,stroke,'body');
      hull(boatX,swell,p.face,t,boatH,'front');
      // The blade dips under the surface.
      c.save();c.beginPath();c.rect(x-80,hip-60,160,swell+WET-hip+60);c.clip();
      remera(c,x,hip,p.face,stroke,'arms');
      c.restore();
      c.globalAlpha=1;
      if(!reduced&&moving)fx(c,9,loop(t,16),boatX-(passenger?72:60)*p.face,water-6,31);
      return;
    }
  }
  const running=p.onGround&&Math.abs(p.vx)>20&&!p.duckTime&&!p.hurt;
  const lift=running&&!reduced?Math.round((1+p.sprint*2)*Math.sin(Math.PI*(p.runStep%32)/32)):0;
  const feet=ground-lift;
  // A held sprint loads a low sprinter's stance; full charge shivers.
  const ready=p.charging;
  const duck=ready?(p.sprint===1?3:2):duckFrame(p,reduced);
  if(ready&&p.sprint===1&&!reduced)x+=Math.floor(t*30)%2;
  const frame=pose(g),act=g.cast||g.swing,face=act?.face??p.face;
  const color=colors[g.cast?.id??g.gear.weapon];
  const swim=p.swim&&g.zone<=6;
  const sowing=g.zone===0&&p.onGround&&!act&&(g.sow||g.sown&&g.clock<g.sown.until);
  // Chapter I gestures (gestos.js): the hip strike in the air, and the
  // raised arm that draws on the cave wall or lifts the guamo.
  const striking=g.zone===1&&!act&&!p.onGround&&g.struck&&g.clock-g.struck.t0<STRIKE;
  const blowing=g.zone===5&&!act&&p.onGround&&Math.abs(p.vx)<20&&g.blow&&g.clock-g.blow.t0<BLOW;
  const reaching=blowing||g.zone===3&&!act&&p.onGround&&!!g.paint;
  const gesture=sowing||striking||reaching;
  contactShadow(c,g,Math.round(p.x+9-x));
  if(g.power&&!gesture)aura(c,x,feet+(swim?9:Math.round(drop[duck]/2)),g.power,t,color,reduced);
  if(ready)chargeUp(p,x,feet,t,reduced);
  const motion=p.dash?'dash':p.boat?'idle':p.wall?'climb':!p.onGround?p.vy>25?'fall':'jump':Math.abs(p.vx)>20?'run':'idle';
  const phase=motion==='run'?p.runStep/(16*12):t;
  if(!reduced&&!swim&&!p.boat&&p.wake)afterimages(g,x);
  // The push-off leaves one more silhouette of the runner, never a coloured trail.
  if(!reduced&&p.dash){
    c.globalAlpha=.26;
    eraActor(c,g.zone,x-p.face*19,feet,p.face,'dash',t);
  }
  c.globalAlpha=p.inv>0&&p.inv<.98&&Math.floor(t*12)%2?.55:1;
  const bodyFace=p.wall||face;
  stowed(c,g,x,feet,frame>=0?face:bodyFace,false);
  // Armour is painted onto the body in its own layer, then composited.
  const armoured=!swim&&armorOf(g.gear,g.zone)>=0,light=actorLight(g),layered=armoured||light;
  const k=layered?armourLayer():c,bx=layered?64+x-Math.round(x):x,bf=layered?80+feet-Math.round(feet):feet;
  const motionPose=g.cast?null:weaponPose(g.zone,g.swing,frame,duck,reduced);
  const recoil=g.cast&&!reduced?Math.round(3*g.cast.power*Math.sin(Math.PI*g.cast.age/g.cast.duration)):0;
  // A hand-drawn outfit swaps in the hero's dressed frames.
  wearing(g.zone,armorOf(g.gear,g.zone),()=>{
    if(sowing){
      // Planting yuca: the crouched frame, whose front hand grips the
      // cutting; on each push everything above her knees dips a pixel.
      const dip=g.sow&&!reduced?sowPose(g.sow.k).dip:0;
      k.save();k.beginPath();k.rect(bx-40,bf-70,80,60);k.clip();
      drawArt(k,'land',bx,bf+dip,48,face,t);k.restore();
      k.save();k.beginPath();k.rect(bx-40,bf-10,80,12);k.clip();
      drawArt(k,'land',bx,bf,48,face,t);k.restore();
    }else if(striking){
      drawArt(k,'fall',bx,bf,48,face,0);
    }else if(reaching){
      drawArt(k,'climb',bx,bf,48,face,0);
    }else if(swim){
      // Use the outstretched swimming stroke for the release.
      drawArt(k,'swim',bx,bf,48,face,g.cast?0:t);
    }else if(motionPose){
      fanActor(k,g.zone,bx,bf,face,frame,duck,motionPose);
    }else if(duck){
      crouchActor(k,g.zone,bx,bf,face,duck,!!act&&act.age<act.duration*.78);
    }else if(frame>=0){
      echoActor(k,g.zone,bx-recoil*face,bf,face,frame,act?.aim);
    }else{
      // The atlas runs at 12 frames/sec, one frame per 16 pixels of travel.
      eraActor(k,g.zone,bx,bf,bodyFace,motion,phase);
    }
  });
  if(layered)dress(c,g,x,feet,duck||frame>=0?face:bodyFace,light,armoured);
  stowed(c,g,x,feet,frame>=0?face:bodyFace,true);
  if(g.swing){
    const hand=swim?[face*18,-12]:motionPose?motionPose.hand:duck?[face*15,-23+drop[duck]]:handAt(g.zone,frame,face,g.swing.aim)??[face*16,-25];
    wielded(c,g,x-recoil*face,feet,hand,reduced,motionPose);
  }
  c.globalAlpha=1;
  if(!reduced&&p.wake>.6&&!p.dash&&!swim&&!p.boat)windLines(p,x,feet,t);
  if(p.boat)hull(boatX,swell,p.face,t,boatH,'front');
  if(!reduced&&swim)fx(c,13,loop(t,9),x-18*p.face,feet-13,30);
  if(!reduced&&p.boat&&Math.abs(p.vx)>20)fx(c,9,loop(t,16),boatX-(passenger?72:60)*p.face,water-6,31);
  if(sowing&&g.sow&&!reduced)clods(c,x+g.sow.x-(p.x+9),ground,g.sow.k);
  if(striking&&!reduced)hipFlash(c,x+face*(HIP[0]-3),feet+HIP[1],(g.clock-g.struck.t0)/STRIKE);
  if(blowing){
    const hx=x+face*BLOW_HAND[0],hy=feet+BLOW_HAND[1];
    conch(c,x+face*BLOW_MOUTH[0],feet+BLOW_MOUTH[1],hx,hy);
    if(!reduced)rings(c,hx+face*2,hy-2,(g.clock-g.blow.t0)/BLOW,face);
  }
  if(frame>=0&&!gesture)palms(c,x,feet+drop[duck],g,duck?(g.cast?5:2):frame,color,reduced);
  if(g.echo&&!reduced){
    c.strokeStyle=sea;c.lineWidth=2;c.beginPath();c.arc(x,feet-20,28+(1-g.echo)*119,0,7);c.stroke();
  }
}
// A netted fish hangs from its gourd float at the surface (gestos.js).
function catchAt(q,x,y){
  const sea=surface(g0.area,q.x),top=Number.isFinite(sea)?sea+1:y-60;
  // Hung 10 px below where it swam, clear of the swimmer.
  netLine(c,x,top+2,y-1,0);
  float(c,x,top+1);
  drawArt(c,'fish',x,y+5,18,-1,0);
  netBag(c,x,y-1);
}
let g0=null;
function scene(s) {
  const g=s.g,t=g.clock,z=g.zone,cam=Math.round(s.cam),p=g.p, mission=missions[z];
  g0=g;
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
  const flooded=g.boss||weighing;
  if(flooded)wash(c,g,cam,anim);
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
        else if(s.voice.active?.line.on==='HISTORICAL_CHARACTER_MET'&&s.voice.active.zone===z){
          for(let i=0;i<3;i++){
            const height=s.reduced?4:3+Math.round(2*Math.sin(s.voice.active.elapsed*13+i*2));
            rect(x-5+4*i,y-60-height,2,height,sea);
          }
        }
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
          const u=q.defeatedAt===undefined?1:t-q.defeatedAt;
          // Classic action defeat: knocked back, tipping over, blinking out.
          if(z>=6&&u<.6&&!s.reduced){
            const away=q.x+q.offset>p.x+9?1:-1,fx0=x+q.offset;
            c.save();c.globalAlpha=Math.floor(u*20)%2?.35:.9;
            c.translate(fx0+away*70*u,y-50*u+260*u*u);c.rotate(away*Math.min(1.4,u*4));
            encounterArt(c,{...q,offset:0,stun:0,falling:true,toss:null,orb:null,bracing:false,aiming:false},z,0,0,0,cam);
            c.restore();
          }
          if(!s.reduced&&q.defeatedAt!==undefined&&u<.32)
            fx(c,10,Math.floor(u*25),x+q.offset,targetY(q),56);
          break;
        }
        if(z>=6){
          const ax=x+q.offset;
          // Sight shafts extend beyond the actor; cull only when the entire beam is outside the frame.
          const watching=g.link?.kind==='letter'&&ax>-200&&ax<840&&lookout(c,g,q,x,y,anim);
          encounterArt(c,q,z,x,y,anim,cam,watching);
          if((q.bracing||q.aiming)&&ax>-40&&ax<680)pointer(ax,y-(q.aiming&&!q.attack?106:q.attack?66:56),red);
          if(!s.reduced&&t-q.impact<.23&&ax>-68&&ax<708)fx(c,10,Math.floor((t-q.impact)*32),ax,y-23,q.heavy?68:38);
          break;
        }
        // Chapter I has no animal enemies: the danger is the land itself.
        if(q.aquatic){
          remolino(c,x+q.offset,y+3+b,s.reduced?0:anim);
          pointer(x+q.offset,y-16,red);
        } else {
          guasabara(c,x,y,anim);
          pointer(x,y-30,red);
        }
        break;
      case 'fruit':
        if(!(g.picked&q.bit)){
          const kind=(z+Math.log2(q.bit)+1)%3;
          const tile=g.area.tiles[y/32]?.[Math.floor(q.x/32)];
          const supported=tile==='#'||tile==='=';
          if(supported)rect(x-9,y-2,18,2,'#160e2677');
          stamp(c,2+kind,x,supported?y:y-5+b,36);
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
            planted(c,x,y);
            if(g.crops&q.bit)gem(x,y-30,3,2);
          }
          else if(courier(z)){
            const side=g.goals.indexOf(q)%2?-1:1;
            const nod=s.reduced||g.exchange?.q!==q?0:Math.max(0,1-(t-g.exchange.start)*2);
            eraNeighbor(c,z,x+side*Math.round(nod*5),y+Math.round(nod*3),side,anim);
          }
          else if(z===1&&g.struck?.x===q.x&&t-g.struck.t0<1.2&&!s.reduced){
            // The struck ball flies off behind her (gestos.js).
            const {dx,dy}=ballArc(t-g.struck.t0,g.struck.face);
            const hit=g.struck,age=t-hit.t0;
            const u=Math.min(1,age/.075),squash=Math.max(0,1-age/.13);
            const bx=x+(hit.hipX-q.x)*u+dx,by=y-24+(hit.hipY-y+24)*u+dy;
            c.save();c.translate(Math.round(bx),Math.round(by));
            c.rotate(-hit.face*age*7);
            stamp(c,0,0,20-4*squash,40+6*squash,1,40-8*squash);
            c.restore();
          }
          else if(z===2)catchAt(q,x,y);
          else if(z===3){
            drawArt(c,'stone',x,y,29,1,t);
            const m=q.mark??{x:q.x-20,y:y-56};
            pictograph(c,Math.round(m.x-cam),Math.round(m.y),1);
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
          else if(z===6&&g.goals.indexOf(q)===4)stamp(c,8,x,y,48);
          else emblem(c,z,q.kind,x,y+2,target===q);
          if(target!==q)break;
        }
        if(z===0) {
          // A bare mound; while Yaí plants it, the cutting sinks into it.
          const depth=g.sow?.x===q.x?sowPose(g.sow.k).depth:-1;
          if(depth>=0)cutting(c,x,y,depth);
          mound(c,x,y);
          if(depth>0)entry(c,x,y);
        }
        if(z===1){
          const close=Math.hypot(p.x+9-q.x,p.y+30-h)<90;
          if(close&&!s.reduced){
            c.save();c.strokeStyle=gold;c.lineWidth=1;c.beginPath();
            c.arc(x,h-7,21+Math.sin(t*10)*2,0,Math.PI*2);c.stroke();c.restore();
          }
          stamp(c,0,x,h+13,40);
        }
        if(z===2)drawArt(c,'fish',x,y-5+b,18,-1,t);
        if(z===3){
          drawArt(c,'stone',x,y,29,1,t);
          // The charcoal figure grows on the wall while she charges.
          if(q.charge>0&&q.mark){
            const mx=Math.round(q.mark.x-cam),my=Math.round(q.mark.y);
            const tip=pictograph(c,mx,my,q.charge/q.duration);
            if(tip&&!s.reduced)dust(c,mx+tip[0],my+tip[1],t);
          }
        }
        if(z===2&&q.charge>0&&p.swim){
          // The cotton net opens from her hand toward the fish.
          const px0=Math.round(p.x+9-cam),pf=Math.round(p.y+40);
          netFan(c,px0+p.face*18,pf-12,x,y-11,Math.min(1,q.charge/(q.duration||.18)));
        }
        if(z===4){
          // The crossing marks are higüero net floats on the surface, never
          // another boardable hull.
          const sea=surface(g.area,q.x);
          higuero(c,x,Number.isFinite(sea)?sea+1:h+12,40,anim+q.x/97);
        }
        if(z===5)drawArt(c,'paddler',x,y,40,-1,t);
        pointer(x,y-(z===5||z>=6?57:45)+b,gold);
        // While Yaí plants, the sinking cutting shows the progress instead.
        if(q.charge>0&&q.duration&&g.sow?.x!==q.x&&z!==3)focusLight(c,x,h,q.charge/q.duration,t,colors[g.gear.weapon],s.reduced);
        break;
      }
    }
  }
  const end=g.area.cols*32-cam;
  const guarding=g.guardian&&g.guardian.state!=='free';
  if(!g.boss&&!guarding&&!target && (z!==6||g.seals===3&&!weighing) && (z!==5||g.round===4) && (z!==29||g.council?.finished))stamp(c,14,end-47+4*Math.sin(anim*5),230,60);
  // During a retry, show the same landing zone before the next crest arrives.
  if(g.wave||g.boss?.state==='miss'){
    const beacon=rescueX(g)-cam,r=rescueRadius(g);
    calmLight(c,beacon,r,anim,s.reduced,groundY(g,rescueX(g)));
    pointer(beacon,163,sea);
  }
  if(g.wave){
    const x=g.wave.x-cam;
    const lip=waveCrest(c,g,cam,g.wave.x,g.wave.dir,s.reduced?0:g.boss.time,s.reduced,136,108);
    drawArt(c,'turtle',x,lip+8,21,g.wave.dir,t);
    for(let i=-14;i<=14;i+=3)rect(Math.round(x)+i,lip+5+Math.round(2*Math.sin(i+anim*8)),3,2,i%2?'#96ffdb':'#fffafa');
    if(inReach(g)){
      disk(x,lip-28,12,navy);
      text(touch?'B':'X',x,lip-34,12,gold);
    }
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
  for(const e of g.echoEnds||[])echoEnd(c,e,cam,colors[e.id],s.reduced,anim);
  for(const a of g.shots){
    if(a.arm==null)drawEcho(c,a,a.x-cam,colors[a.id],s.reduced,anim);
    else missile(c,a,a.x-cam,anim,s.reduced);
  }
  effects(c,g,cam,s.reduced);
  let passenger=0,rider=null;
  if(g.link?.kind==='escort'){
    const friend=g.friend;
    if(friend){
      const water=z===6?surface(g.area,friend.x):Infinity;
      if(friend.y>=water-5){
        const x=friend.x-cam,y=water-5+2*Math.sin(anim*5);
        if(p.boat&&Math.abs(friend.x-p.x-9)<78){
          // Shares Yaí's canoe: drawn between its interior and near side.
          passenger=friend.x-p.x-9;
          rider=feet=>companion(c,z,x,feet,friend,anim);
        }else{
          canoeLayer(x,y+11,friend.face,anim,18,'back');
          companion(c,z,x,y+7,friend,anim);
          canoeLayer(x,y+11,friend.face,anim,18,'front');
        }
      }else companion(c,z,friend.x-cam,friend.y,friend,anim);
    }
  }
  const px=Math.round(p.x+9-cam),py=Math.round(p.y+40);
  for(const boat of g.boats){
    if(boat===g.canoe&&p.boat)continue;
    const x=Math.round(boat.x-cam);
    if(x<-60||x>700)continue;
    hull(x,boat.y+bob(anim,s.reduced),boat.face,anim);
    if(boat===g.canoe&&canBoard(g))pointer(x,boat.y-34,sea);
  }
  actor(g,px,t,s.reduced,passenger,rider);
  if(flooded)wade(c,g,cam,anim);
  if(g.boss)rescueFront(c,g,cam,s.reduced);
  friends(c,g,px,py,anim,s.reduced);
  guardForeground(c,g.guardian,cam,s.reduced);
  // The courier keeps the letter hidden on her: only the exchange is drawn.
  handoff(c,g,px,py,cam,s.reduced);
  if(!s.reduced)for(const d of g.particles){
    if(d.dust){
      const k=d.t/d.life,r=Math.ceil(3*k);
      c.globalAlpha=k;
      rect(d.x-cam-r,d.y-r,2*r,r+1,d.lit?'#e8b46a':'#c98b57');
      rect(d.x-cam-r+1,d.y-r-1,r,1,d.lit?cream:'#ffdc97');
      c.globalAlpha=1;
    }else if(d.row!==undefined)fx(c,d.row,Math.min(7,Math.floor((.38-d.t)*21)),d.x-cam,d.y);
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
  if(s.reel)return;
  hudBar(Math.max(0,Math.min(1,p.x/(g.area.cols*32-18))));
  const hero=eraCast[z].toUpperCase();
  text(hero,12,7,Math.min(9,Math.floor(68/hero.length)),gold,'left');
  const hp=maxHP(g),gap=Math.min(12,62/Math.max(1,hp-1));
  for(let j=0;j<hp;j++){
    const x=Math.round(16+j*gap),remaining=g.health-j;
    fx(c,14,remaining>=1?0:1,x,26);
    if(remaining===.5){
      // Fill only the left half of the empty heart, retaining its outline.
      c.save();c.beginPath();c.rect(x-20,6,20,40);c.clip();
      fx(c,14,0,x,26);
      c.restore();
    }
  }
  const weapon=g.gear.weapon,arm=catalog[weapon][lang];
  rect(88,8,22,22,'#0b2a3a');rect(89,9,20,20,navy);
  c.strokeStyle=colors[weapon]+'99';c.lineWidth=1;c.strokeRect(88.5,8.5,21,21);
  eraIcon(c,weapon,99,19,16);
  text(arm,116,9,Math.min(8,Math.floor(68/arm.length)),colors[weapon],'left');
  text('Lv'+g.gear.rank[weapon]+(g.gear.food?' +'+g.gear.food:''),116,23,7,cream,'left');
  // The era weapon on V, under the hearts, with one pip per hit the armour
  // can still absorb.
  if(!g.boss){
    const held=weaponOf(g.gear,z),worn=armorOf(g.gear,z),ready=!g.armCool;
    rect(8,43,128,26,'#030c19c4');rect(8,68,128,1,'#2a4b5e');
    rect(11,45,22,22,'#0b2a3a');rect(12,46,20,20,'#28465a');
    c.strokeStyle=ready?'#ffb34799':'#6b5a4a99';c.lineWidth=1;c.strokeRect(11.5,45.5,21,21);
    weaponIcon(c,held,22,56,19);
    if(!ready){c.globalAlpha=.55;rect(12,46,20,Math.round(20*Math.min(1,g.armCool/kinds[held].cool)),navy);c.globalAlpha=1;}
    const label='V '+arms[held][lang];
    text(label,39,47,Math.min(8,Math.floor(96/label.length)),'#ffb347','left');
    if(worn>=0){
      armorIcon(c,worn,44,61,10);
      for(let j=0;j<armors[worn][4];j++)rect(53+j*8,58,6,6,j<(g.armor|0)?'#dfe4ea':'#2a3a4a');
    }
  }
  const name=(z<6?num(z+1):g.area.record.date)+'  '+g.area.name[lang];
  if(g.guardian&&g.guardian.state!=='free'){
    const title=guardianName(z,lang);
    text(title,331,7,Math.min(10,Math.floor(270/title.length)),gold);
    for(let i=0;i<3;i++)bead(c,311+i*20,28,'#3fcfc0',i<g.wards);
  }else if(g.boss){
    text(pick('RESCATE EN LA COSTA','COASTAL RESCUE'),331,6,11,gold);
    drawArt(c,'turtle',278,34,13);
    text(pick('Rescates ','Rescues ')+g.round+'/4',344,23,8,sea);
  }else{
    text(name,331,7,Math.min(10,Math.floor(272/name.length)));
    const job=weighing?pick('Rompe los sellos','Break the seals'):z<6?mission[lang]:target?goalInfo(g,target,lang):council&&!council.finished?pick('Asamblea','Assembly'):pick('A la derecha','To the right');
    const line=weighing?job:job+'  '+g.goals.filter(q=>g.bits&q.bit).length+'/6';
    const size=Math.min(8,Math.floor(252/line.length));
    text(line,337,23,size,gold);
  }
  keycap(530,8,'E',pick('FORJA','FORGE'));
  keycap(530,22,'I',pick('MUSEO','MUSEUM'));
  if(g.link)bonusPlate(g,lang,s.reduced?0:t);
  if(s.visit){
    rect(12,166,97,22,veil);
    text(pick('VISITA','REVISIT'),60,173,8,sea);
  }
  if(z>=26&&!s.reel)focusPlate(g.focus,lang,s.reduced?0:t);
  if(g.drop?.time>0){
    // Keep the short loot receipt entirely above the bonus plate (y=94).
    rect(12,73,117,18,veil);stamp(c,2+g.drop.material,25,90,17);
    text('+'+g.drop.count+' '+material(g.drop.material),81,78,8,jewel[g.drop.material]);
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
    const hintY=touch?42:344;
    panel(78,hintY,484,34);
    text(cue(g,lang,touch),320,hintY+12,10,g.boss.state==='open'||g.wave?sea:cream);
    if(g.boss.state==='open')text('C',g.boss.canoe-cam,172,12,sea);
  } else if(g.threats.some(q=>q.elite&&!q.dead&&q.pulse<.65&&Math.abs(p.x-q.x)<267)){
    panel(149,46,360,34);text(pick('C contra el orbe para devolverlo','Dash into the orb to return it'),329,59,9,sea);
  } else if(g.notice>0&&s.mode!=='transition') {
    const size=s.large?11:9,lines=Math.ceil(s.message.length*size/420);
    panel(135,45,449,14+lines*(size+8));wrap(s.message,360,56,428,size);
  } else if(!courier(z)&&(canBoard(g)||g.banner>0 || (target && Math.abs(target.x-p.x)<85) || p.x<380)) {
    let tip=z<6?mission[lang+2]:target?hint(g,target,lang):pick('Sigue a la derecha','Go right');
    if(p.boat)tip=pick('Z salta · C impulso · abajo desembarca','Z jump · C dash · down to disembark');
    else if(canBoard(g))tip=pick('X sube a la canoa','X board the canoe');
    else if(g.canoe&&p.swim)tip=pick('Arriba nada · Z salta · V golpea','Up swim · Z jump · V strike');
    if(z===29&&target)tip=network[g.goals.indexOf(target)][lang]+' · '+tip;
    if(!z&&p.x>=260)tip=pick('Mantén X · fibra / arriba + X · reserva','Hold X · fiber / up + X · food');
    if(!z&&p.x<260)tip=pick('Z salta · Mantén C para cargar la carrera · X acción','Z jump · Hold C to charge a sprint · X action');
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
    text(eraCast[g.zone]+' · '+g.area.task[lang].split('|')[0],320,261,10);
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
