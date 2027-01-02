import {courier} from './carta.js';
// Fictional encounters. The speakers are composites, never historical witnesses.
// Entries follow the same chronological order as the playable areas after I.
const encounters=[
  ['tribute', 'barrel', '¡Falta el tributo!', 'Tribute is due!'],
  ['tribute', 'barrel', '¡Cierren el paso!', 'Block the trail!'],
  ['overseer','barrel', '¡De vuelta al ingenio!', 'Back to the mill!'],
  ['overseer','barrel', '¡Desalojen el hato!', 'Clear the ranch!'],
  ['overseer','barrel', '¡Revisen la carga!', 'Check the cargo!'],
  ['customs', 'overseer','¡Alto en la aduana!', 'Customs check!'],
  ['overseer','customs','¡Dame ese decreto!', 'Hand over that decree!'],
  ['customs', 'barrel', '¿Y el permiso?', 'Your permit?'],
  ['rider',   'barrel', '¡Ni una copia más!', 'No more copies!'],
  ['rider',   'barrel', '¿Qué llevas ahí?', 'What are you carrying?'],
  ['rider',   'barrel', '¡Cierren la puerta!', 'Close the gate!'],
  ['rider',   'barrel', '¡Vigilen la loma!', 'Watch the ridge!'],
  ['rider',   'barrel', '¡A pagar de nuevo!', 'Pay up again!'],
  ['patrol',  'barrel', '¡A revisar el correo!', 'Check the mail!'],
  ['patrol',  'barrel', '¡Se acabó la reunión!', 'Meeting’s over!'],
  ['agent',   'patrol', '¿Pa’ quién es la carta?', 'Who’s that letter for?'],
  ['agent',   'patrol', '¡Paren la imprenta!', 'Stop the press!'],
  ['patrol',  'agent',  '¡Apaguen esa emisora!', 'Shut that station down!'],
  ['agent',   'broker', '¡Esa página no va!', 'Cut that page!'],
  ['broker',  'moto',   '¡Deja el acta ahí!', 'Leave that tally here!'],
  ['broker',  'moto',   '¡Por aquí no se pasa!', 'No way through!'],
  ['broker',  'moto',   '¿Cuál contrato?', 'What contract?'],
  ['streamer','moto',   '¡Reenvía de una vez!', 'Forward it now!'],
  ['streamer','moto',   '¡Entra al live, manín!', 'Join my stream!']
];

export const rows={
  tribute:0,overseer:1,customs:2,rider:3,patrol:4,agent:5,broker:6,streamer:7,
  parrot:8,barrel:9,paper:10,moto:11,ratero:18,perro:19
};

// What a thrower lobs: an iron hand grenade with a fuse, as kept in the
// colonial forts, until dynamite (patented 1867) from the 1865 chapter on.
export const explosive=zone=>zone>=18?'dynamite':'grenade';
// Barrels, papers, dogs and motorcycles have no hands to throw with. The
// parrot row stays on the sheet for the friendly cotorra that flies along.
const objects=new Set(['barrel','paper','parrot','moto','ratero','perro']);

// The chapter's lead role also leads its closing encounter.
export const leadRole=zone=>encounters[zone-6][0];

export function assignCast(threats,zone){
  const [lead,other,es,en]=encounters[zone-6];
  let count=0;
  for(const [i,q] of threats.entries()){
    const watch=courier(zone)&&!q.pit&&i%2===0;
    if(watch&&q.pattern===2)q.pattern=0;
    q.floor=q.y;
    q.facing=-1;
    q.stride=0;q.rising=false;
    if(q.elite){
      q.role=lead;
      // Only objects, dogs and thieves follow the airborne path.
      if(q.pattern===2)q.pattern=0;
    }else if(q.pattern===2){
      // Until 1930 the leaper is a Spanish war dog (alano) set on the
      // islanders, as the chroniclers report; from then on a street thief
      // vaulting with a stolen bag. Native birds are never enemies.
      q.role=zone>=21?'ratero':'perro';
    }else{
      q.role=watch||count%2===0||q.pattern===3&&objects.has(other)?lead:other;
      if(count===0)q.line=[es,en];
      count++;
    }
  }
}

export function patrol(q,time,zone,player,dt,g){
  const cycle=time*(2+zone*.02)+q.x;
  const old=q.offset,oldY=q.y;
  if(q.pattern===3){
    // Throwers hold their ground and keep the player in sight.
    q.offset=0;
    q.facing=player<q.x?-1:1;
  }else if((q.role==='ratero'||q.role==='perro')&&gap(q,g)){
    vault(q,cycle,old);
  }else if(q.pattern===2){
    q.y=q.floor-82*Math.max(0,Math.sin(cycle));
    q.offset=31*Math.cos(cycle);
    if(Math.abs(q.offset-old)>.02)q.facing=Math.sign(q.offset-old);
  }else{
    q.offset=q.pattern===0?60*Math.sin(cycle):95*Math.pow(Math.sin(cycle*.55),5);
    // A low crouch marks the half-beat before a rush, not the return.
    const wind=Math.sin(cycle*.55);
    q.bracing=q.pattern===1&&Math.abs(wind)<.6&&wind*Math.cos(cycle*.55)>0;
    if(q.alert>0){
      q.alert=g.link?.kind==='letter'&&Math.abs(player-q.x)<240?Math.max(0,q.alert-dt):0;
      q.returning=true;
    }
    if(q.alert>0){
      const gap=player-q.x-old;
      q.facing=Math.sign(gap)||q.facing;
      // Leave room to recover from a hit before closing in again.
      const stride=Math.min(158*dt,Math.max(0,Math.abs(gap)-(g.p.inv>.4?40:12)));
      const next=old+q.facing*stride;
      const tile=Math.floor((q.x+next+q.facing*9)/32);
      q.offset=g.area.tiles[q.floor/32][tile]==='#'?next:old;
      q.bracing=false;
    }else if(q.returning){
      // Rejoin the moving patrol without snapping back across the street.
      const step=190*dt;
      if(Math.abs(q.offset-old)<=step)q.returning=false;
      else q.offset=old+Math.sign(q.offset-old)*step;
      q.bracing=false;
    }
    const distance=q.offset-old;
    if(Math.abs(distance)>.05)q.facing=Math.sign(distance);
    q.stride+=Math.abs(distance);
  }
  if(q.role==='ratero'||q.role==='perro')q.rising=q.y<oldY;
  if(q.line&&q.spokeAt===undefined&&Math.abs(player-q.x-q.offset)<213)q.spokeAt=time;
}

// A thief can't hover: when he guards a pit he waits on one rim and
// vaults clear across to the other, landing on solid ground.
function gap(q,g){
  if(q.rims!==undefined)return q.rims;
  const row=g?.area?.tiles?.[Math.round(q.floor/32)],home=Math.floor(q.x/32);
  q.rims=null;
  if(!row||row[home]==='#'||row[home]==='=')return null;
  let a=home,b=home;
  while(a>0&&row[a-1]!=='#')a--;
  while(b<row.length-1&&row[b+1]!=='#')b++;
  if(a===0||b===row.length-1)return null;
  q.rims=[a*32-12-q.x,(b+1)*32+12-q.x];
  return q.rims;
}
function vault(q,cycle,old){
  const [l,r]=q.rims;
  // Each half cycle: crouch on a rim, then one arc to the far rim.
  const u=((cycle*.5/Math.PI)%1+1)%1,half=u<.5,k=Math.max(0,(half?u:u-.5)*2-.4)/.6;
  const from=half?l:r,to=half?r:l;
  q.offset=from+(to-from)*k;
  q.y=q.floor-Math.max(30,(r-l)*.55)*Math.sin(Math.PI*k);
  if(Math.abs(q.offset-old)>.02)q.facing=Math.sign(q.offset-old);
  else q.facing=Math.sign(to-from);
}
