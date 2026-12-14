import {earn,maxHP} from './forja.js';

// The storm is fiction. Breaking the current with echoes and guiding the
// turtle to a canoe are two ways to resolve the same four rescues.
const sequences=[
  ['sweep','wave'],
  ['bolt','sweep','wave'],
  ['fan','bolt','wave'],
  ['bolt','fan','sweep','wave']
];
const duration={intro:2.4,sweep:2.15,bolt:1.72,fan:2.65,wave:3.8,open:4.8,break:1.12,miss:1.1,calm:2.4};
export const refuge=end=>({x:end-350,y:184});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Meet the turtle inside a patch of calm water. The safe bank changes
// between waves. Both the on-screen prompt and the input use this check.
export const rescueX=g=>g.area.cols*32-[337,400,206,405][g.round];
export const rescueRadius=g=>[91,65,52][g.difficulty??1];
export function inReach(g){
  const w=g.wave,x=g.p.x+9;
  return !!w && Math.abs(x-w.safeX)<=w.radius && Math.abs(x-w.x)<=w.reach && g.p.y>=133;
}
export function stormStep(g,dt,pressed,emit,harm){
  const end=g.area.cols*32,p=g.p;
  if(!g.boss){
    g.start=refuge(end);
    g.storm=1;g.wave=null;
    g.boss={state:'intro',age:0,time:0,x:end-300,y:150,side:1,index:0,shots:[],hits:0,hit:0};
    emit('storm');
  }
  const b=g.boss;
  p.x=clamp(p.x,end-522,end-30);
  const px=p.x+9,py=p.y+20;
  b.age+=dt;b.time+=dt;b.hit=Math.max(0,b.hit-dt);
  const t=b.age,phase=g.round,dir=b.side;
  const pattern=sequences[phase];
  const difficulty=g.difficulty??1;
  const elapsed=duration[b.state]+(b.state==='open'?[1.6,0,-.6][difficulty]:0);
  const toward=(x,y,speed=4)=>{
    b.x+=(x-b.x)*dt*speed;b.y+=(y-b.y)*dt*speed;
  };
  function enter(state){
    b.state=state;b.age=0;b.shots=[];b.fired=false;
    if(state==='bolt'){
      b.targets=[clamp(px,end-550,end-42)];
      if(phase>=2)b.targets.push(px+(px>end-300?-168:168));
    }
    if(state==='wave'){
      g.wave={x:dir>0?end-594:end-12,dir,safeX:rescueX(g),
        radius:rescueRadius(g),buffer:0,reach:[114,88,74][difficulty]};
      emit('wave');
    }
    if(state==='open'){
      b.hits=0;g.wave=null;
      b.canoe=px>end-210?end-330:end-61;
      emit('rescue');
    }
    if(state==='sweep'||state==='bolt'||state==='fan')emit('warning');
  }
  function restart(){
    b.side=g.round%2?-1:1;
    b.index=0;
    enter(sequences[g.round][0]);
  }
  function clear(method){
    b.method=method;
    earn(g,method==='paddle'?1:2,2);
    g.health=Math.min(maxHP(g),g.health+1);
    g.round++;
    if(g.round===4)g.gear.undertow=true;
    enter(g.round===4?'calm':'break');
    emit('seal');
  }
  if(b.state==='intro'){
    b.y=155+Math.sin(t*3)*7;
    if(t>=elapsed)restart();
    return;
  }
  if(b.state==='calm'){
    toward(end-300,115);
    if(t>=elapsed){g.boss=null;g.storm=0;emit('calm');}
    return;
  }
  if(b.state==='break'||b.state==='miss'){
    toward(end-300,146);
    if(t>=elapsed){
      if(b.state==='miss')enter('wave');
      else restart();
    }
    return;
  }
  if(b.state==='open'){
    const dest=dir>0?end-168:end-430;
    toward(dest,240+5*Math.sin(b.time*5),7);
    if(p.dash&&Math.abs(px-b.canoe)<40&&Math.abs(p.y+40-224)<30){
      clear('paddle');return;
    }
    for(const a of g.shots){
      // A charged shot bends slightly to reach the pearl from either ledge.
      if(a.full && Math.abs(a.x-b.x)<175 && (b.x-a.x)*a.vx>0){
        // The pearl can pull the echo through the one-way canoe ledge.
        a.pearlGuide=true;
        a.vy=clamp((b.y-a.y)*6,-225,225);
      }
      if(Math.hypot(a.x-b.x,a.y-b.y)>a.radius+24)continue;
      g.shots.splice(g.shots.indexOf(a),1);
      b.hit=.19;b.hits+=a.full?3:a.half?2:1;
      if(b.hits>=3){clear('echo');return;}
      emit('bossHit');break;
    }
    if(t>=elapsed)enter('miss');
    return;
  }
  if(b.state==='wave'){
    toward(end-300,151+8*Math.sin(t*3));
    const w=g.wave;
    w.x+=dt*dir*(218+phase*31)*[.79,1,1.1][difficulty];
    const gap=Math.abs(px-w.x);
    // Accept a slightly early tap inside the marked water, never a held
    // action from a previous wave. The turtle must still reach the player.
    const sheltered=Math.abs(px-w.safeX)<=w.radius&&p.y>=133;
    w.buffer=!sheltered?0:pressed.has('throw')?.14:Math.max(0,w.buffer-dt);
    if(inReach(g)&&w.buffer>0){
      enter('open');return;
    }
    if(!sheltered&&gap<22&&py>222)harm(w.x);
    if(w.x>end+30||w.x<end-630){
      g.wave=null;enter('miss');
    }
    return;
  }
  if(b.state==='sweep'){
    const start=end-300-dir*201;
    if(t<.95)toward(start,186,5);
    else{
      const u=clamp((t-.95)/1.2,0,1);
      b.x=start+dir*459*u;
      b.y=180+81*Math.min(1,Math.sin(Math.PI*u)*2.4);
      if(Math.abs(b.x-px)<43&&py>225&&b.y>221)harm(b.x);
    }
  }
  if(b.state==='bolt'){
    toward(end-300+dir*63,143);
    if(t>1.05&&t<1.38&&b.targets.some(x=>Math.abs(px-x)<26))harm(px-1);
  }
  if(b.state==='fan'){
    toward(end-300,137);
    if(t>.79&&!b.fired){
      for(let i=-3;i<=3;i++){
        const angle=i*.39;
        b.shots.push({x:b.x,y:b.y,vx:188*Math.sin(angle),vy:188*Math.cos(angle)});
      }
    }
    for(const a of b.shots){
      a.x+=a.vx*dt;a.y+=a.vy*dt;
      if(Math.hypot(px-a.x,py-a.y)<23)harm(a.x);
    }
  }
  if(!b.fired&&t>=({fan:.79,bolt:1.05,sweep:.95})[b.state]){
    b.fired=true;emit('thunder');
  }
  if(t>=elapsed)enter(pattern[++b.index]);
}
