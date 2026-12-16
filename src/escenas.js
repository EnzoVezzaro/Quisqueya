// How narration looks. In play, one subtitle box with the speaker's name; in
// cinematics, letterbox bands with the shot label, its source and the cue.
// Subtitles stay at two rows of about forty characters (XAG 104), grow with
// the large-text option and name the speaker every time.
import {areas,drawWorld,drawArrival,drawVista} from './isla.js';
import {drawArt} from './ancestralArt.js';
import {eraActor,eraBackground,eraCast,eraNeighbor,eraPlatform} from './eraArt.js';
import {remera,memoryArt,fx,loop,stamp} from './estampas.js';
import {speakerName,actOf,linesFor,words} from './guion.js';
import {chapters as chapterRecords} from './libro.js';
import {current,DENSITY} from './narrador.js';
import {at} from './cinematica.js';

const gold='#ffcf59',sea='#82fce3',cream='#fff4d3',navy='#061726';
const clamp=v=>Math.max(0,Math.min(1,v));
export function rows(str,max){
  const out=[];let line='';
  for(const w of str.split(' ')){
    if(line&&line.length+1+w.length>max){out.push(line);line='';}
    line+=(line?' ':'')+w;
  }
  if(line)out.push(line);
  return out;
}
function label(h,line){
  const name=speakerName(line.who,h.lang);
  const tag=line.who!=='memoria'?'':line.kind==='lectura'?h.pick(' · INTERPRETACIÓN',' · INTERPRETATION'):'';
  return {name,tag,color:line.who==='memoria'?gold:sea};
}
const fighting=g=>g.boss||g.guardian&&g.guardian.state!=='free'||g.scales&&g.scales.state!=='free'||g.council&&!g.council.finished;

// In play: bottom of the screen, clear of the hero's feet; at the top on
// touch screens and during boss fights, where the bottom carries the cues.
export function narrationBox(h,s){
  const cue=current(s.voice);
  if(!cue)return;
  const storm=!!s.g.boss;
  const {c,text,rect,panel}=h,size=s.large?12:10,lead=size+(storm?3:7);
  const lines=rows(cue.text,storm?Math.floor(550/size):s.large?36:42);
  const {name,tag,color}=label(h,cue.line);
  const w=Math.min(600,Math.max(300,Math.max(...lines.map(l=>l.length))*size+44,(name.length+tag.length)*7+60));
  const high=(storm?20:24)+lines.length*lead;
  const y=storm?(s.touch?77:342-high):s.touch||fighting(s.g)?86:384-high-8;
  const x=Math.round(320-w/2);
  c.save();
  if(cue.index===0&&!s.reduced)c.globalAlpha=clamp(cue.t*7);
  panel(x,y,w,high);
  rect(x+5,y+6,3,high-12,color);
  text(name,x+16,y+8,7,color,'left');
  if(tag)text(tag,x+16+name.length*7,y+8,7,'#9db8c4','left');
  if(cue.count>1)for(let i=0;i<cue.count;i++)rect(x+w-14-(cue.count-1-i)*8,y+10,5,3,i<=cue.index?color:'#375066');
  lines.forEach((l,i)=>text(l,320,y+(storm?18:22)+i*lead,size,cream));
  c.restore();
}

function art(h,s,shot,t,time,open=0){
  const c=h.c;
  switch(shot.art){
    case 'falls':drawVista(c,'falls',60+420*t,time);break;
    case 'court':drawVista(c,'court',300+700*t,time);break;
    case 'mangle':{
      drawVista(c,'mangle',900+520*t,time);
      const x=-90+820*t,bob=s.reduced?0:2*Math.sin(time*4),y=Math.round(262+bob);
      // Boat, hips and paddle share the swell. The near gunwale hides the knees.
      const hullX=Math.round(x),rim=y-11,hip=rim-1;
      const stroke=s.reduced?1:Math.floor(time*7)%4;
      c.save();c.fillStyle='#04262e80';
      c.beginPath();c.ellipse(hullX,y,62,4,0,0,Math.PI*2);c.fill();c.restore();
      drawArt(c,'canoe',hullX,y,21);
      remera(c,hullX-8,hip,1,stroke,'body');
      c.save();c.beginPath();c.rect(hullX-80,rim,160,12);c.clip();
      drawArt(c,'canoe',hullX,y,21);c.restore();
      c.save();c.beginPath();c.rect(hullX-80,hip-60,160,74);c.clip();
      remera(c,hullX-8,hip,1,stroke,'arms');c.restore();
      if(stroke===2&&!s.reduced)fx(c,9,loop(time,14),hullX+10,y,20);
      if(!s.reduced){
        c.fillStyle='#fff6d070';
        for(let i=0;i<5;i++){
          const drift=Math.round(2*Math.sin(time*3+i));
          c.fillRect(Math.round(x-70-i*10)+drift,y-3+(i%2)*3,8-i,1);
        }
      }
      break;
    }
    case 'batey':drawVista(c,'batey',40+520*t,time);break;
    case 'cave':drawVista(c,'cave',420+520*t,time);break;
    case 'game':
      // Lift the ground above the subtitle band; it settles as the letterbox opens.
      c.save();c.translate(0,-Math.round(72*(1-open)));
      if(!s.replay&&s.g?.zone===0)h.scene();
      else{drawWorld(c,areas[0],0,time);eraActor(c,0,80,320,1,'idle',time);}
      c.restore();
      break;
    case 'arrival':drawArrival(c,Math.min(1,s.time/(s.reel.length*.7)));break;
    case 'act':{
      const z=shot.zone,width=s.areas[z].cols*32;
      eraBackground(c,z,width*(.18+.3*t),time,width);
      const shade=c.createLinearGradient(0,60,0,300);
      shade.addColorStop(0,'#04122480');shade.addColorStop(.5,'#041224c8');shade.addColorStop(1,'#04122480');
      c.fillStyle=shade;c.fillRect(0,0,640,384);
      const act=actOf(z),fade=s.reduced?1:clamp(t*5);
      c.save();c.globalAlpha=fade;
      h.text(h.pick('ACTO ','ACT ')+act.n,320,118,12,sea);
      h.rect(250,140,140,2,gold);
      const title=act.title[h.lang].toUpperCase();
      h.text(title,320,156,Math.min(18,Math.floor(560/title.length)),gold);
      h.rect(250,186,140,2,gold);
      c.restore();
      break;
    }
    case 'handoff':handoff(h,s,time);break;
    case 'ending':{
      // Keep the same desk and neighbours from the last playable assembly.
      // Both lines share one camera move, paced by their localized audio.
      const span=s.reel.shots[1].end;
      const u=s.reduced?1:clamp(s.time/span);
      const width=s.areas[29].cols*32;
      eraBackground(c,29,(width-640)*(.95+.05*u),time,width);
      eraPlatform(c,29,0,258,640,true);
      const walk=s.reduced?1:clamp(s.time/1.7);
      eraNeighbor(c,29,204,258,1,time,-1);
      eraNeighbor(c,29,250,258,1,time,0);
      eraNeighbor(c,29,423,258,-1,time,1);
      eraActor(c,29,Math.round(505-walk*130),258,-1,walk<1?'run':'idle',time);
      stamp(c,15,312,259,96);
      h.rect(0,46,640,39,'#041224c0');
      h.text(h.pick('El barrio publicó las cuentas del hospital','The neighborhood published the hospital accounts'),320,60,10,cream);
      break;
    }
    case 'cover':{
      const a=s.cover,w=a.width*384/a.height;
      c.drawImage(a,-(w-640)*(.3+.3*t),0,w,384);
      h.rect(0,0,640,384,'#020b16b0');
      break;
    }
  }
}
// One generation hands the archive to the next over the area they leave.
function handoff(h,s,time){
  const g=s.g,z=g.zone,pass=eraCast[z]!==eraCast[z+1];
  eraBackground(h.c,z,s.cam,time,g.area.cols*32);
  h.rect(0,0,640,384,'#031626c9');
  h.text(g.area.name[h.lang],320,150,15,gold);
  h.text(pass?eraCast[z]+h.pick(' deja el archivo a ',' passes the archive to ')+eraCast[z+1]:h.pick('La comunidad avanza contigo','The community moves with you'),320,184,10);
  const next=chapterRecords[z-4]?.date;
  h.text('>  '+s.areas[z+1].name[h.lang]+(next?'   ·   '+next:''),320,222,11,sea);
  if(pass){
    eraActor(h.c,z,253,126,1,'idle',time);
    eraActor(h.c,z+1,387,126,-1,'idle',time);
    fx(h.c,7,loop(time,10),s.reduced?320:275+Math.min(90,time*90),104,28);
  }else eraActor(h.c,z,320,126,1,'idle',time);
  if(g.archive&(1<<z))memoryArt(h.c,z,pass?320:380,104,42);
  if(z===6)h.text(h.pick('Doble impulso · vuelve al conuco desde Historia','Double dash · revisit the garden in Timeline'),320,252,9,gold);
}

export function drawReel(h,s){
  const r=s.reel,{shot,t,index,done}=at(r,s.time),time=s.reduced?0:s.time;
  // A closing title stays on screen while the reel waits for the player.
  const held=done&&shot.title?r.cues[r.cues.length-1]:null;
  const cue=held||at(r,s.time).cue;
  const {c,text,rect}=h;
  // The last opening shot opens the letterbox onto the playable scene.
  const open=shot.handoff?clamp((s.time-(shot.end-1.2))/1.2):0;
  art(h,s,shot,t,time,open);
  const top=Math.round(46*(1-open)),band=Math.round(100*(1-open));
  if(top){rect(0,0,640,top,navy);rect(0,top-1,640,1,'#2b5266');}
  if(band){rect(0,384-band,640,band,navy);rect(0,384-band,640,1,'#2b5266');}
  if(open>0)return;
  if(shot.label)text(shot.label[h.lang],24,13,11,/^FIC/.test(shot.label[0])?sea:gold,'left');
  const source=cue?.line.src&&(shot.source||shot.label)?cue.line.src:null;
  if(source)text(source,24,31,7,sea,'left');
  if(cue&&shot.title){
    const size=s.large?18:16,fade=s.reduced||held?1:clamp((s.time-cue.start)*2)*clamp((cue.end-s.time)*2+.2);
    c.save();c.globalAlpha=fade;
    const veil=c.createLinearGradient(0,140,0,230);
    veil.addColorStop(0,'#04122400');veil.addColorStop(.5,'#041224b0');veil.addColorStop(1,'#04122400');
    c.fillStyle=veil;c.fillRect(0,140,640,90);
    rows(cue.text,Math.floor(560/size)).forEach((l,i)=>text(l,320,172+i*(size+10),size,gold));
    c.restore();
  }else if(cue){
    const size=s.large?12:10,lead=size+7,{name,tag,color}=label(h,cue.line);
    const x0=Math.round(320-(name.length*8+tag.length*7)/2);
    text(name,x0,294,8,color,'left');
    if(tag)text(tag,x0+name.length*8,295,7,'#9db8c4','left');
    rows(cue.text,s.large?40:46).slice(0,3).forEach((l,i)=>text(l,320,312+i*lead,size,cream));
  }
  for(let i=0;i<r.shots.length;i++)rect(24+i*14,375,10,3,i<=index?gold:'#375066');
  const keys=h.touch?h.pick('TOCA ›   ·   ABAJO DERECHA: SALTAR','TAP ›   ·   BOTTOM RIGHT: SKIP'):h.pick('Z SIGUIENTE · C SALTAR · ESC PAUSA','Z NEXT · C SKIP · ESC PAUSE');
  text(done?h.pick('Z  CONTINUAR  ›','Z  CONTINUE  ›'):keys,616,372,7,gold,'right');
  if(s.cinemaPause){
    rect(250,150,140,40,'#061726e0');
    text(h.pick('PAUSA','PAUSED'),320,164,12,gold);
  }
}

// ---------------------------------------------------------------- Archive
// Transcript of every line of a reached chapter. Closing lines of a chapter
// still in progress stay hidden until they are heard, to avoid spoilers.
const ROW=11,PAGE=150,WIDTH=64;
const closing=['CHAPTER_COMPLETED','ACT_STARTED','CAMPAIGN_COMPLETED'];
const reach=s=>s.saved?.done?29:Math.max(s.saved?.zone??0,s.visit?0:s.g?.zone??0);
function blocks(s){
  const z=s.index,top=reach(s);
  if(z>top)return [];
  return linesFor(z).map(l=>{
    const heard=s.voice.heard.has(l.id),open=heard||z<top||s.saved?.done||!closing.includes(l.on);
    const text=open?rows(words(l,s.lang),WIDTH):['…'];
    const extra=open&&l.src?[l.src]:[];
    return {line:l,heard,open,text,extra,height:12+(text.length+extra.length)*ROW+5};
  });
}
function paginate(list){
  const pages=[];let page=[],used=0;
  for(const b of list){
    if(page.length&&used+b.height>PAGE){pages.push(page);page=[];used=0;}
    page.push(b);used+=b.height;
  }
  if(page.length)pages.push(page);
  return pages;
}
export const voicePages=s=>paginate(blocks(s)).length;
export function transcriptPage(s){
  return (paginate(blocks(s))[s.voicePage-1]||[]).filter(b=>b.open).map(b=>b.line);
}
export function drawTranscript(h,s){
  const list=blocks(s),pages=paginate(list),{text,rect,pick}=h;
  const heard=list.filter(b=>b.heard).length;
  rect(48,116,544,184,'#06182bd8');
  text(pick('VOCES','VOICES')+'  ·  '+heard+'/'+list.length+pick(' escuchadas',' heard')+'  ·  '+s.voicePage+'/'+pages.length,320,123,8,sea);
  let y=142;
  for(const b of pages[s.voicePage-1]||[]){
    const {name,tag,color}=label(h,b.line);
    const status=b.heard?'':!b.open?pick('  · aún no','  · not yet'):b.line.priority<DENSITY[s.voice.density]?pick('  · omitida por densidad','  · left out by density'):pick('  · sin escuchar','  · not heard');
    if(s.reading===b.line.id)rect(53,y,3,b.height-4,gold);
    text(name,64,y,7,b.heard?color:'#7fa6b4','left');
    text(tag+status,64+name.length*7,y,7,'#7f99a6','left');
    y+=12;
    for(const r of b.text){text(r,64,y,8,b.heard?cream:'#a9bcc6','left');y+=ROW;}
    for(const r of b.extra){text(r,64,y,7,'#5fb8ad','left');y+=ROW;}
    y+=5;
  }
}
