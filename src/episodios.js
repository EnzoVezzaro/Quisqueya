// Coordinates are tile offsets from the checkpoint. The high road opens in
// sections as each transmitter is freed. A ground route always permits retries.
export const span=24;
const recovered=[
  ['CASABE','BATEY'],
  ['RUTA DEL PUERTO','ACTA DE LIBERTAD'],
  ['PUERTA','MURALLA','BANDERA'],
  ['CARTA I','CARTA II','CARTA III'],
  ['MICRÓFONO','FRECUENCIA','ANTENA'],
  ['FACTURA','ACTA DE ENTREGA','FOTOS DEL SOLAR','DENUNCIA AL AIRE']
];
const layouts=[
  ['Ecos del batey',[[6,10],[16,7]],[[3,7,5],[13,7,5]],[[11,9,'J']]],
  ['Rompe el bloqueo',[[6,7],[16,10]],[[2,7,6],[10,5,4],[17,7,3]],[[10,9,'L'],[19,5,'F']]],
  ['Puerta del Conde',[[6,10],[11,7],[18,5]],[[7,7,6],[15,5,5]],[[13,9,'J'],[20,9,'L']]],
  ['Correos del Este',[[6,8],[13,10],[19,7]],[[3,8,5],[9,6,4],[15,7,6]],[[9,9,'J'],[16,4,'F']]],
  ['Radio Abril',[[5,7],[12,5],[19,10]],[[2,7,5],[9,5,5],[16,7,4]],[[8,9,'J'],[17,4,'F']]],
  ['Tumba la censura',[[5,10],[10,7],[15,5],[20,8]],[[7,7,5],[13,5,5],[18,8,4]],[[12,9,'L'],[18,4,'F'],[20,9,'J']]]
];
export function addSector(grid,index) {
  const cp=grid[9].indexOf('K');
  const [, ,ledges,enemies]=layouts[index];
  grid.forEach((row,y)=>row.splice(cp+2,0,...Array(span).fill(y>=10?'#':' ')));
  for(const [x,y,w] of ledges) for(let k=0;k<w;k++) grid[y][cp+x+k]='=';
  for(const [x,y,type] of enemies) grid[y][cp+x]=type;
  // Battle balconies let the player dodge floor attacks or aim downward.
  const end=grid[0].length-20;
  for(const [offset,row] of [[3,7],[9,5],[14,7]]) {
    for(let j=0;j<3;j++) grid[row][end+offset+j]='=';
  }
}
export function newSector(index,cp) {
  const [name,targets]=layouts[index];
  const start=cp.x+6;
  return {index,name,start,gate:start+23*32,time:0,cleared:false,
    cores:targets.map(([x,y],n)=>({
      label:recovered[index][n],x:start+x*32, y:y*32-34, home:y*32-34,w:32,h:34,hp:3, flash:0,
      mobile:index===3 || (index===5 && n%2===1),
      armored:index===1 || (index===5 && n%2===0),
      pulse:index===4 || (index===5 && n===3), timer:1.8+n*.47
    }))};
}
export function moveCores(section,dt,player,fire) {
  section.time+=dt;
  section.cores.forEach((c,n)=>{
    if(!c.hp) return;
    c.flash=Math.max(0,c.flash-dt);
    if(c.mobile) c.y=c.home-42*(1+Math.sin(section.time*2.8+n));
    if(!c.pulse || Math.abs(player.x-c.x)>325) return;
    c.timer-=dt;
    if(c.timer<=0) {
      fire(c);
      c.timer=2.45;
    }
  });
}
export function strikeCore(section,c,attack) {
  if(c.flash || !c.hp) return false;
  const weakness=section.index>0 && attack.slot===section.index;
  const smash=attack.tier===2 || weakness || attack.dash;
  c.flash=.13;
  if(c.armored && !smash) return false;
  c.hp=Math.max(0,c.hp-(smash?3:1+attack.tier));
  if(c.hp) return false;
  section.cleared=section.cores.every(node=>!node.hp);
  return true;
}
export function raiseBridge(level,core) {
  const row=Math.round((core.home+34)/32)-2;
  const col=core.x/32+1;
  const line=level.tiles[row];
  level.tiles[row]=line.slice(0,col)+'==='+line.slice(col+3);
}
