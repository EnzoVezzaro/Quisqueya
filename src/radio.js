import { text, PAL } from './render.js';
import { timeline } from './cronologia.js';

export function drawRadio(c,r,def,touch) {
  const [date,,title,a,b,d,line] = timeline[r.index][r.stop];
  const label = (s,y,size=10,color='#fff',x=320) => text(c,s,x,y,{size,color,align:'center'});
  const rect = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
    const fiction=r.index===5 && r.stop>0;
    rect(0,0,640,39,'#071833ec');
    label((fiction?'SÁTIRA · CASO FICTICIO':'ARCHIVO DE LA ISLA')+'   /   '+date+'   /   '+(r.index*3+r.stop+1)+' DE 18',11,10,PAL.oro);
    for(let j=0;j<18;j++) rect(33+j*32,30,29,4,j===r.index*3+r.stop?PAL.oro:j<r.index*3+r.stop?PAL.marClaro:'#375373');
    rect(0,188,640,196,'#06142af2');
    rect(0,188,640,3,PAL.rojo);
    label(title,203,16,PAL.oro);
    [a,b,d].forEach((s,n)=>label(s,235+n*18));
    label('RADIO BARRIO  /  FICCIÓN',297,8,PAL.marClaro);
    label(line,314,10);
    label((touch?'TOCA':'ENTER / CLIC')+'  >  '+(r.stop===1?'AL COMBATE':'SEGUIR'),350,11,PAL.oro);
}
