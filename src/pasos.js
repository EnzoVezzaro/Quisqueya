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
  parrot:8,barrel:9,paper:10,moto:11
};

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
    q.stride=0;
    if(q.elite){
      q.role=lead;
      // Only objects and birds follow the airborne path.
      if(q.pattern===2)q.pattern=0;
    }else if(q.pattern===2){
      q.role=zone>=21?'paper':'parrot';
    }else{
      q.role=watch||count%2===0?lead:other;
      if(count===0)q.line=[es,en];
      count++;
    }
  }
}

export function patrol(q,time,zone,player){
  const cycle=time*(2+zone*.02)+q.x;
  const old=q.offset;
  if(q.pattern===3){
    // Throwers hold their ground and keep the player in sight.
    q.offset=0;
    q.facing=player<q.x?-1:1;
  }else if(q.pattern===2){
    q.y=q.floor-82*Math.max(0,Math.sin(cycle));
    q.offset=31*Math.cos(cycle);
    if(Math.abs(q.offset-old)>.02)q.facing=Math.sign(q.offset-old);
  }else{
    q.offset=q.pattern===0?60*Math.sin(cycle):95*Math.pow(Math.sin(cycle*.55),5);
    // A low crouch marks the half-beat before a rush, not the return.
    const wind=Math.sin(cycle*.55);
    q.bracing=q.pattern===1&&Math.abs(wind)<.6&&wind*Math.cos(cycle*.55)>0;
    const distance=q.offset-old;
    if(Math.abs(distance)>.05)q.facing=Math.sign(distance);
    q.stride+=Math.abs(distance);
  }
  if(q.line&&q.spokeAt===undefined&&Math.abs(player-q.x-q.offset)<213)q.spokeAt=time;
}
