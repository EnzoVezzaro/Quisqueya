import {courier,letterStep} from './carta.js';
import {follow} from './seguidor.js';
import {shoreline,coastalTasks} from "./costa.js";
import {guarded,arenaLedges} from "./guardian.js";
import {watched,lampPlan} from "./vigilancia.js";
// Each pair of locations forms a playable vignette. Characters and actions
// are fiction. The cited record lives independently in libro.js.
// Heights above the street, actions and the assignment at each end of a link.
const routes=[
 null, // Chapter II uses the coastal map.
 ['243020','dsdsds','Abre paso|Oculta a las familias','Clear a path|Shelter families'],
 ['020424','srsrxr','Recupera nombres|Reúne familias','Recover names|Reunite families'],
 ['420202','urdrur','Localiza a vecinos|Guía la mudanza','Find neighbors|Guide the move'],
 ['204240','uxuxux','Lee el mapa|Marca el paso','Read the map|Mark the crossing'],
 ['042024','rdxdrd','Recibe noticias|Cruza el camino','Gather news|Cross the path'],
 ['240042','usurur','Lee el decreto|Escucha a la gente','Read the decree|Ask the community'],
 ['202420','sxsxux','Revisa permisos|Cambia el sello','Check permits|Change the seal'],
 ['420240','xrxrur','Copia la proclama|Abre el debate','Copy the declaration|Start a debate'],
 ['024202','rurusx','Escucha memorias|Guarda voces','Hear memories|Preserve voices'],
 ['402024','xdrdrd','Recoge el mensaje|Corre la voz','Take a message|Spread the word'],
 ['242042','drdrdu','Cruza la loma|Enlaza poblados','Cross the ridge|Connect towns'],
 ['204024','uxuxsx','Lee el recibo|Cuadra las cuentas','Read receipts|Check the books'],
 ['042420','sdxdsd','Correo del ingenio|Entrégalo en el pueblo','Mill mail|Deliver it in town'],
 ['240204','usdsus','Recoge la convocatoria|Avisa al grupo','Collect the invitation|Notify the group'],
 ['424020','srsssr','Recibe la carta|Enlaza la red','Take the letter|Reach the next contact'],
 ['204202','xdxrxr','Recoge las hojas|Reparte las hojas','Collect the leaflets|Hand out leaflets'],
 ['420420','uxdxux','Recibe la ruta|Llévala a la emisora','Receive the route|Reach the radio station'],
 ['242402','susrsu','Recoge la edición|Llévala al barrio','Collect the issue|Reach the neighborhood'],
 ['024240','uxuxux','Recoge el acta|Entrega la copia','Collect the tally|Deliver the copy'],
 ['402042','rdrdrd','Visita hogares|Escucha al barrio','Visit families|Hear the barrio'],
 ['242024','ufufuf','Lee el contrato|Verifica las cifras','Read a contract|Verify the figures'],
 ['420242','fufufu','Comprueba la fecha|Busca el original','Check the date|Find the original'],
 ['024042','frufsr','Denuncia|Moviliza','Report|Mobilize']
];
export const network=[
 ['Corrupción','Corruption','Sigue el contrato','Trace the contract'],
 ['Impunidad','Impunity','Reúne testigos','Gather witnesses'],
 ['Clientelismo','Patronage','Rastrea los favores','Trace favors'],
 ['Desinformación','Disinformation','Coteja las actas','Check the records'],
 ['Espectáculo','Spectacle','Apaga la pantalla','Cut the feed'],
 ['Indiferencia','Indifference','Convoca a la asamblea','Call the assembly']
];
const actions={
 x:['Mantén X','Hold X'],r:['Pulsa X junto a la gente','Use X by the people'],
 u:['Mira arriba + X','Look up + X'],s:['Abajo + X sin moverte','Down + X while still'],
 d:['Atraviesa con C','Dash through with C'],f:['Quieto + X · atención 35+','Stay still + X · focus 35+']
};
export function goalInfo(g,q,lang){
  const i=g.goals.indexOf(q);
  if(g.zone===6)return coastalTasks[i][lang];
  return g.zone===29?network[i][lang+2]:g.area.task[lang].split('|')[i%2];
}
// Only the envelope chapters before the automatic courier exchanges.
const letterPickup=(g,q)=>g.zone>=16&&g.zone<19&&q.kind==='u';
function withinLetterReach(g,q){
  return Math.abs(g.p.y+40-q.y)<39 && Math.hypot(g.p.x+9-q.x,g.p.y+40-q.y)<=56;
}
export function hint(g,q,lang){
  if(letterPickup(g,q))return withinLetterReach(g,q)
    ?['Abajo + X para recoger la carta','Down + X to pick up the letter'][lang]
    :['Acércate a la carta','Move closer to the letter'][lang];
  if(q.kind==='f'&&g.focus<35)return ['Suelta todo para recuperar atención','Let go to recover focus'][lang];
  return actions[q.kind][lang];
}
export function campaign(chapters) {
  return routes.map((route,index)=>{
    const z=6+index,record=chapters[index+1];
    if(index===0)return shoreline(record);
    const [path,verbs,es,en]=route;
    const span=26+index%5,points=[],strips=[],cols=32+5*span+(guarded(z)?22:0);
    const grid=Array.from({length:12},(_,y)=>Array(cols).fill(y>=10?'#':' '));
    const place=(type,x,y,extra)=>points.push({type,x:x*32+16,y:y*32,...extra});
    const ledge=(x,y,w)=>{
      grid[y].fill('=',x,x+w);strips.push([x*32,y*32,w*32,false]);
    };
    strips.push([0,320,cols*32,true]);
    place('npc',5,10);place('checkpoint',Math.floor(cols/2),10);
    for(let j=0;j<6;j++){
      const x=12+j*span,y=10-Number(path[j]);
      const dir=(j+index)%2?1:-1;
      place('goal',x,y,{kind:verbs[j]});
      if(y<10)ledge(x-2,y,5);
      else ledge(x-2,6,5);
      if(y!==8)ledge(x+dir*5-2,8,4);
      if(y===8)ledge(x+dir*4-2,6,4);
      const cache=y===8?x+dir*4:y===6?x+dir*2:x;
      place('fruit',cache,6);
      if(j===2){ledge(x+5,4,4);place('archive',x+6,4);}
      // A third balcony off the high path, on either side of the street.
      // The centre route remains clear for the original archive piece.
      if(j===[0,1,3,4][index%4]){
        const balcony=y===8?x+dir*4:x;
        const ledgeX=balcony+(y===8?dir:-dir)*4;
        ledge(ledgeX-1,4,3);
        place('exhibit',ledgeX,4,{from:balcony*32+16,stop:j+1});
      }
      const hazard=x+8;
      // From chapter V one walker per area becomes a thrower: it stops, raises a
      // bundle and lobs it where the player stood, so it is dodged by moving.
      const pattern=(j+index)%3;
      place('danger',hazard,10,{elite:j===5,pattern:index>=3&&pattern===0&&j>=2&&j<5?3:pattern});
      if(z>=26&&j%2===0)place('buzz',x+4,10,{bit:1<<j});
    }
    // The guardian arena: two low ledges, reachable with a single jump.
    if(guarded(z))for(const [from,w] of arenaLedges)ledge(cols-from,8,w);
    const lamps=watched(z)?lampPlan(span).map(l=>({...l,x:l.col*32+16})):null;
    // A balcony over each lamp: the light never reaches it.
    for(const l of lamps||[]){place('lamp',l.col,10);ledge(l.col-2,8,5);}
    const pits=carve(grid,points,cols,index,place);
    strips.splice(0,1,...ground(grid,cols));
    return {name:record.title,record,task:[es,en],points,cols,rows:12,strips,pits,lamps,
      tiles:grid.map(row=>row.join('')),spawn:{x:71,y:280}};
  });
}
// Terrain beats between the goals. Early chapters teach a short gap, later
// ones test wider gaps, then combine a stepping stone and a bird or loose
// page swooping over the drop. Pits never sit under goals, patrols, rest
// stops or the closing arena. A fall costs one heart and returns the player
// to the last safe ground (conuco.js), never to the start of the chapter.
const beats=[[2,3],[2,3,'stone'],[2,'bird',3,'stone'],['bird',3,'stone','bird',3]];
const widths={2:2,3:3,bird:3,stone:6};
function carve(grid,points,cols,index,place){
  const blocked=new Uint8Array(cols);
  const block=(c,r)=>{for(let i=Math.max(0,c-r);i<=Math.min(cols-1,c+r);i++)blocked[i]=1;};
  block(0,10);
  for(let i=cols-26;i<cols;i++)blocked[i]=1;
  const reach={goal:6,danger:4,checkpoint:4,npc:4,archive:3,buzz:3,lamp:6};
  for(const q of points)if(reach[q.type])block(Math.floor(q.x/32),reach[q.type]);
  const plan=[...beats[Math.min(3,Math.floor(index/5))]];
  const pits=[];
  for(let c=0;c<cols&&plan.length;){
    if(blocked[c]){c++;continue;}
    let end=c;while(end<cols&&!blocked[end])end++;
    let kind=plan[0];
    const room=end-c-2;
    if(widths[kind]>room)kind=room>=3?3:room>=2?2:null;
    if(kind!==null){
      plan.shift();
      const w=widths[kind],from=c+1+Math.floor((room-w)/2);
      for(let i=from;i<from+w;i++)if(!(kind==='stone'&&(i===from+2||i===from+3)))grid[10][i]=grid[11][i]=' ';
      if(kind==='bird')place('danger',from+1,10,{pattern:2,pit:true});
      pits.push({from,w,kind});
    }
    c=end;
  }
  return pits;
}
// Ground strips follow the carved floor so pits read as real drops.
function ground(grid,cols){
  const out=[];
  for(let c=0;c<cols;){
    if(grid[10][c]!=='#'){c++;continue;}
    let end=c;while(end<cols&&grid[10][end]==='#')end++;
    out.push([c*32,320,(end-c)*32,true]);c=end;
  }
  return out;
}
export function activeGoal(g) {
  // Each source must be contacted before its recipient can act.
  return g.goals.find(q=>!(g.bits&q.bit));
}
export function interact(g,q,k,dt,near){
  if(courier(g.zone)){q.charge=q.duration=0;return near&&q===activeGoal(g);}
  const p=g.p;
  const still=Math.abs(p.vx)<18,action=g.action>0;
  if(letterPickup(g,q)){
    near=withinLetterReach(g,q);
    if(k.has('down')){
      q.charge=q.duration=0;
      return near&&action&&q===activeGoal(g);
    }
  }
  const valid=near && q===activeGoal(g) && ({
    r:action,d:p.dash>0,x:action,u:k.has('up')&&action,
    s:k.has('down')&&action&&still,f:action&&still&&g.focus>=35
  })[q.kind];
  q.duration=({r:0,d:0,x:.38,u:.24,s:.42,f:.65})[q.kind];
  q.charge=valid?(q.charge||0)+dt:0;
  return valid&&q.charge>=q.duration;
}

// The assembly can only break a link when both ends have been documented.
// Players move between the three community desks as pressure sweeps the plaza.
export function assembly(g,dt,k,emit,harm) {
  const max=g.area.cols*32,x=g.p.x+9;
  if(!g.council && x<max-540)return;
  const a=g.council??={time:0,progress:[0,0,0],desk:0,finished:false};
  if(a.finished)return;
  a.time+=dt;
  g.p.x=Math.max(max-562,Math.min(max-42,g.p.x));
  const desk=a.desk;
  const near=Math.abs(x-(max-459+desk*168))<51;
  a.phase=(a.time%3);
  // Turning a distraction back buys enough time to finish a publication.
  if(a.phase<2.4)a.returned=false;
  if(a.phase>2.4 && g.p.dash && g.gear.undertow && !a.returned && g.p.y>233){
    a.returned=true;
    g.focus=Math.min(100,g.focus+35);emit('reflect');
  }
  if(a.phase>2.4 && g.p.y>233 && !a.returned && !g.p.dash)harm(x-1);
  if(near&&k.has('throw')&&g.focus>=35) {
    a.progress[desk]=Math.min(1,a.progress[desk]+dt*.75);
    if(a.progress[desk]>=1){
      emit('power');
      if(desk===2)a.finished=true;
      else a.desk++;
    }
  }
}

// Each departure/arrival pair also has a voluntary challenge. Missing it
// forfeits the bonus, never the historical objective or the archive entry.
export function beginLink(g){
  const kind=g.zone<12?'escort':g.zone<19?'relay':g.zone<26?'letter':'verify';
  g.link={kind,seconds:7,clean:true,exposure:0};
  g.trail=[];g.friend=null;
}
export function linkTick(g,k,dt){
  const a=g.link;
  if(a?.kind==='escort'){
    // Followers use the actual path, including jumps and ledge drops. A
    // crumb is laid every few pixels of travel, not every frame; when the
    // player stops, the follower settles on the ground behind (seguidor.js).
    const trail=g.trail??=[];
    const here={x:g.p.x+9,y:g.p.y+40,face:g.p.face,jump:!g.p.onGround,water:g.p.boat||g.p.swim};
    const last=trail[trail.length-1];
    trail.moving=!last||Math.abs(here.x-last.x)+Math.abs(here.y-last.y)>=3||here.water!==last.water;
    if(trail.moving)trail.push(here);
    else last.face=here.face;
    if(trail.length>14)trail.shift();
    g.friend=follow(g.friend,here,trail,dt);
  }
  if(a?.kind==='letter')return letterStep(g,k,dt);
  if(!a||!a.clean)return;
  if(a.kind==='relay'){
    a.seconds=Math.max(0,a.seconds-dt);
    if(a.seconds<=0)a.clean=false;
  }

}
export function challenge(g,lang){
  const a=g.link;
  if(!a.clean)return ['Sin bono · sigue','Bonus lost · go on'][lang];
  if(a.kind==='relay')return ['Relevo  ','Relay  '][lang]+a.seconds.toFixed(1)+'s';
  if(a.kind==='escort')return ['Guía sin daño','Escort unharmed'][lang];
  if(a.kind==='verify')return ['Evita lo viral','Ignore viral posts'][lang];
  if(a.tucked||g.p.dash)return ['Agachada · no te ven','Crouched · unseen'][lang];
  if(a.watched)return ['¡Te ven! Agáchate','Seen! Crouch'][lang];
  return ['Carta oculta · agáchate si te ven','Letter hidden · crouch if seen'][lang];
}
