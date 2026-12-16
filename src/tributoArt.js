import {impact,waveCrest} from './tempestArt.js';
import {spriteSheet} from './tintas.js';
import {artFile} from './artFiles.js';
import {fx,loop,stamp,bead} from './estampas.js';
let sheet;
export async function loadScales(){
  sheet=new Image();
  sheet.src='./assets/'+artFile('balanza');
  await sheet.decode();
  sheet=spriteSheet(sheet);
}

export function scaleArt(c,g,cam,t){
  const b=g.scales;
  if(!b||b.state==='free')return;
  const {state,age}=b;
  const x=Math.round(b.x-cam),y=b.y;
  const index=state==='open'?2:state==='warn'||state==='falling'?1:state==='break'?3:0;
  c.save();
  // Pivot at the top ring. The chain and the seal stay joined as the
  // assembly recoils from a hit and settles under its own weight.
  const since=state==='break'?age:b.flash>0 ? .16-b.flash:Infinity;
  const tilt=t&&since<.85 ? .098*Math.sin(since*22)*Math.exp(-5*since):0;
  const hook=Math.round(y)-110;
  // Alternating links disappear into the overhead hoist.
  for(let i=0;hook-i*6>0;i++){
    const cy=hook-i*6,w=i%2?1:3;
    c.fillStyle='#160e26';c.fillRect(x-w-1,cy-7,2*w+3,9);
    c.fillStyle=i%2?'#b77b45':'#ffc443';c.fillRect(x-w,cy-6,2*w+1,7);
    if(w>1){c.fillStyle='#533731';c.fillRect(x-1,cy-5,3,5);}
  }
  c.fillStyle='#160e2677';c.fillRect(x-36,318,72,3);
  c.save();c.translate(x,hook);c.rotate(tilt);
  c.drawImage(sheet,index%2*160,Math.floor(index/2)*160,160,160,-80,-8,160,160);
  c.restore();
  if(state==='open'){
    fx(c,7,loop(t,16),x,y,57);
    for(let i=0;i<3-b.hits;i++)bead(c,x-15+15*i,y+23,'#3fcfc0');
  }
  if(state==='break')for(let i=0;i<6;i++){
    const a=i*2.4;
    fx(c,10,Math.min(7,Math.floor(age*7)),x+Math.cos(a)*age*71,y-35+Math.sin(a)*age*72,52);
  }
  if(state==='warn')for(let j=0;j<6;j++)fx(c,15,1,x-100-j*75,301,36);
  if(state==='warn'){
    const u=Math.min(1,age/.92);
    waveCrest(c,g,cam,b.x-85,-1,t,!t,85,Math.round(3+68*u*u));
  }
  if(b.wave!==null)waveCrest(c,g,cam,b.wave,-1,t,!t,85,71);
  for(const mark of b.marks){
    const mx=mark-cam;
    if(b.impact)impact(c,mx,316,b.impact,true);
    else{
      c.fillStyle='#ed3432';
      for(const sign of [-1,1])for(let j=0;j<3;j++)
        c.fillRect(Math.round(mx)+sign*(21-j*4),314+j*2,3,2);
      if(b.fallY<110)fx(c,15,1,mx,117,42);
    }
    stamp(c,4,mx,b.fallY+14,44);
  }
  c.restore();
}

export function scaleHint(b,lang,tide){
  const lines={
    rise:['Protege las provisiones','Protect the supplies'],
    warn:tide?['Salta o disipa la ola con Marea','Jump or cancel the wave with Tide']:['Se acerca la ola · ¡Salta!','Wave incoming · Jump!'],
    surge:['Busca la altura del sello','Get level with the seal'],
    falling:['¡Sal de las marcas rojas!','Avoid the red marks!'],
    open:['Suelta X hacia la joya turquesa','Release X at the teal jewel'],
    rest:['Carga X para el próximo sello','Hold X for the next seal'],
    break:['¡Cayó un sello!','A seal broke!']
  };
  return lines[b.state][lang];
}
