// Station rewards in broadcast order. Slot zero is always available.
export const signals = [
  ['MANGO', '#ffda56', 'Disparo libre'],
  ['GÜIRA', '#66ffd9', 'Abanico de tres ondas'],
  ['VINILO', '#ff99cd', 'Vuelve y golpea de nuevo'],
  ['CAÑA', '#bdff61', 'Perfora filas de enemigos'],
  ['CIGUA', '#65dfff', 'Persigue al más cercano'],
  ['BURBUJA', '#c4afff', 'Carga para crear un escudo'],
  ['CORO', '#ffb14a', 'Ráfaga en todas direcciones'],
];
export const guards = ['YUBARTA','DON TENAZA','TORO DE CAÑA','DIABLO COJUELO','LA LECHUZA','TUMBA BAJO'];
export const capacity = 18;

export function spread(slot,tier,angles) {
  if(slot===1) return tier===2 ? [-.48,-.24,0,.24,.48] : [-.28,0,.28];
  if(slot===6) {
    const count=8+4*tier;
    return Array.from({length:count},(_,i)=>i*Math.PI*2/count);
  }
  return angles;
}
export function damage(shot,enemy) {
  const weak=enemy.type==='Y'? enemy.rank : ({F:1,T:2,G:3,S:4,J:5,L:6})[enemy.type];
  return shot.dmg + (shot.slot && weak===shot.slot ? 2 : 0);
}
export function steer(s,dt,player,enemies) {
  if(s.slot===2 && s.life<.8) {
    if(!s.returning) { s.hit.clear(); s.returning=true; }
    aim(s,player,1);
  } else if(s.slot===4) {
    let nearest, distance=350;
    for(const e of enemies) {
      if(!e.active || !e.alive || e.dying || s.hit.has(e) || (e.type==='Y'&&!e.engaged)) continue;
      const d=Math.hypot(e.x-s.x,e.y-s.y);
      if(d<distance) { distance=d; nearest=e; }
    }
    if(nearest) aim(s,nearest,Math.min(1,dt*14));
  }
}
function aim(s,target,turn) {
  const dx=target.x+target.w/2-s.x-s.w/2;
  const dy=target.y+target.h/2-s.y-s.h/2;
  const ratio=s.speed/Math.max(1,Math.hypot(dx,dy));
  s.vx+=(dx*ratio-s.vx)*turn;
  s.vy+=(dy*ratio-s.vy)*turn;
}
