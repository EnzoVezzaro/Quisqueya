import {fx,loop,bead} from './estampas.js';
import {drawArt} from './ancestralArt.js';
import {drawRay} from './raya.js';

function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'bf');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function stormArt(c,g,cam,reduced){
  const b=g.boss,{state,age,side}=b;
  const t=reduced?0:b.time;
  const x=b.x-cam,y=b.y,turn=state==='sweep'?side:Math.max(-1,Math.min(1,(g.p.x-b.x)/175));
  const intro=state==='intro',open=state==='open',calm=state==='calm';
  const size=intro ? .38+Math.min(1,age/1.35)*.83 : calm ? Math.max(.01,1.2-age*.55) :
    open ? 1.17 : state==='sweep' ? 1 : 1.09;
  const color=open?'#72ffe2':'#ff8848';
  c.save();
  if(state==='sweep'&&age<.95){
    c.fillStyle='#fc4b383d';c.fillRect(0,230,640,58);
    for(let i=0;i<12;i++)fx(c,5,loop(t,12),i*58+side*(t*100%58),264,27,side);
  }
  glow(c,x,y-45,size*117,'#2876be');
  if(calm)c.globalAlpha=Math.max(0,1-age*.46);
  drawRay(c,x,y,b.time,size,turn,open ? .4 : 0,reduced);
  glow(c,x,y,open?36:18,color);
  fx(c,open?0:6,loop(t,12),x,y,Math.max(1,Math.round(size*(open?30:19))));
  if(b.hit>0||state==='break'||calm){
    const f=b.hit>0?(.19-b.hit)*40:age*11;
    if(f<8)fx(c,10,Math.floor(f),x,y,92);
    if(!reduced)for(let i=0;i<12;i++){
      const a=i*2.4;
      fx(c,7,loop(t+i*.24),x+Math.sin(a)*age*127,y+Math.cos(a)*age*127,35);
    }
  }
  if(state==='bolt')for(const target of b.targets){
    const tx=Math.round(target-cam);
    if(age<1.38){
      c.fillStyle=age<1.05?'#ff433742':'#feea748f';c.fillRect(tx-26,38,52,250);
      for(const side of [-1,1]){
        c.fillStyle='#ff8747';c.fillRect(tx+side*25,38,2,250);
      }
      if(age<1.05)fx(c,14,2,tx,244,64);
      else{
        for(let i=0;i<60;i++){
          const xx=tx+Math.round(8*Math.sin(i*.69+t*18));
          c.fillStyle='#ffa42c';c.fillRect(xx-6,38+i*4,12,16);
          c.fillStyle='#fffced';c.fillRect(xx-2,38+i*4,5,13);
        }
        fx(c,10,loop(t,22),tx,270,68);
      }
    }
  }
  if(state==='fan'&&!b.fired){
    for(let i=-3;i<=3;i++)for(let j=1;j<8;j++){
      c.fillStyle='#ffb577';c.fillRect(x+Math.sin(i*.39)*j*14,y+Math.cos(i*.39)*j*14,3,3);
    }
  }
  for(const shot of b.shots)fx(c,6,loop(t,16),shot.x-cam,shot.y,30);
  if(open){
    for(let i=0;i<3-b.hits;i++){
      const a=t*2+i*2.094;
      bead(c,x+24*Math.cos(a),y+24*Math.sin(a),'#3fcfc0');
    }
    const boat=b.canoe-cam;
    glow(c,boat,206,39,'#27ded3');
    drawArt(c,'canoe',boat,224,11);
    fx(c,15,2,boat,195,43);
    drawArt(c,'turtle',g.p.x+9-cam-g.p.face*22,g.p.y+25,14,g.p.face);
  }
  if(calm){
    c.globalAlpha=1;
    for(let i=0;i<4;i++){
      const u=Math.min(1,Math.max(0,(age-i*.12)/1.88));
      if(!u||u===1)continue;
      const tx=315+(i-1.5)*u*226;
      const ty=287-Math.sin(Math.PI*u)*(67+i*12);
      glow(c,tx,ty-10,23,'#59ffe2');
      drawArt(c,'turtle',tx,ty,20,i<2?-1:1);
      if(!reduced)fx(c,7,loop(t+i*.19),tx,ty+9,25);
    }
  }
  c.restore();
}

import {inReach} from './temporal.js';
export function cue(g,lang,touch){
  const {state,fired,method}=g.boss;
  const key=touch?'B':'X',jump=touch?'A':'Z';
  const near=inReach(g);
  const messages={
    intro:['Salva a las cuatro tortugas','Save the four turtles'],
    bolt:['¡Sal de la franja roja!','Get out of the red strip!'],
    sweep:[jump+' Salta o sube al tablón',jump+' Jump or get on a platform'],
    fan:[fired?'C · Cruza las chispas':'Mira por dónde salen las chispas',fired?'C · Dash through sparks':'Watch the sparks'],
    wave:near?['¡Pulsa '+key+' ahora! Mantén para cargar',key+' Now! Hold to charge']:['En la luz, pulsa '+key+' al pasar la tortuga','Stand in teal, press '+key+' as it passes'],
    open:g.power>=1?['Suelta '+key+' al núcleo o usa C en la canoa','Release '+key+' at core or dash into canoe']:
      ['Carga '+key+' hacia el núcleo o C en la canoa','Charge '+key+' at core or dash into canoe'],
    miss:['Espera en la luz y pulsa '+key+' al pasar la tortuga','Wait in the light. Press '+key+' as the turtle passes'],
    break:method==='paddle'?['¡A bordo! +2 conchas','Aboard! +2 shells']:['¡Corriente rota! +2 ámbar','Current broken! +2 amber'],
    calm:['¡Contramarea! C devuelve orbes','Undertow! C reflects orbs']
  };
  return messages[state][lang];
}
