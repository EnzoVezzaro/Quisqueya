import {artFile} from './artFiles.js';
import {fx,loop,stamp,bead} from './estampas.js';
let sheet;
export async function loadScales(){
  sheet=new Image();
  sheet.src='./assets/'+artFile('balanza');
  await sheet.decode();
}

export function scaleArt(c,g,cam,t){
  const b=g.scales;
  if(!b||b.state==='free')return;
  const {state,age}=b;
  const x=Math.round(b.x-cam),y=b.y;
  const index=state==='open'?2:state==='warn'||state==='falling'?1:state==='break'?3:0;
  c.save();
  const bob=t?Math.round(3*Math.sin(t*3)):0;
  const rise=state==='rise'?Math.round((1-Math.min(1,age*1.6))*(g.seals?-64:66)):0;
  const flash=b.flash>0&&t?Math.round(4*Math.sin(b.flash*65)):0;
  const glow=c.createRadialGradient(x,y-49,8,x,y-49,118);
  glow.addColorStop(0,'#0c092fee');glow.addColorStop(1,'#27104100');
  c.fillStyle=glow;c.fillRect(x-118,y-167,236,236);
  c.drawImage(sheet,index%2*160,Math.floor(index/2)*160,160,160,x-80+flash,y-118+rise+bob,160,160);
  if(state==='open'){
    fx(c,7,loop(t,16),x,y+bob,57);
    for(let i=0;i<3-b.hits;i++)bead(c,x-15+15*i,y+23,'#3fcfc0');
  }
  if(state==='break')for(let i=0;i<6;i++){
    const a=i*2.4;
    fx(c,10,Math.min(7,Math.floor(age*7)),x+Math.cos(a)*age*71,y-35+Math.sin(a)*age*72,52);
  }
  if(state==='warn')for(let j=0;j<6;j++)fx(c,15,1,x-100-j*75,301,36);
  if(b.wave!==null)stamp(c,20+[0,1,2,3,2,1][loop(t,9,6)],b.wave-cam,321,85,-1,71);
  for(const mark of b.marks){
    const mx=mark-cam;
    c.fillStyle='#ff75404f';c.fillRect(mx-21,44,42,276);
    fx(c,15,1,mx,108,54);
    stamp(c,4,mx,b.fallY+18,44);
  }
  c.restore();
}

export function scaleHint(b,lang,tide){
  const lines={
    rise:['Protege las provisiones','Protect the supplies'],
    warn:tide?['Salta o disipa la ola con Marea','Jump or cancel the wave with Tide']:['Se acerca la ola · ¡Salta!','Wave incoming · Jump!'],
    surge:['Busca la altura del sello','Get level with the seal'],
    falling:['¡Sal de la franja roja!','Leave the red lane!'],
    open:['Suelta X hacia la joya turquesa','Release X at the teal jewel'],
    rest:['Carga X para el próximo sello','Hold X for the next seal'],
    break:['¡Cayó un sello!','A seal broke!']
  };
  return lines[b.state][lang];
}
