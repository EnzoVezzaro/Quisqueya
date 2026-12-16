// Chapter II. Distances are tiles. The community's errand, coastal route
// and scales are fictional. The documented record stays in libro.js.
import {coast} from './isla.js';
import {earn} from './forja.js';

export const coastalTasks=[
  ['Mira las velas','Watch the sails'],
  ['Avisa a la aldea','Warn the village'],
  ['Busca la nueva flota','Spot the new fleet'],
  ['Guía a la familia','Guide the family'],
  ['Lee la exigencia','Read the demand'],
  ['Reúne al poblado','Gather the village']
];

export function shoreline(record){
  const area=coast(record.title,'dawn',216,[
    [0,16,10],[17,30,10,true],[31,42,10],[43,49,8],[50,55,6],[56,68,10],
    [69,96,10,true],[97,112,10],[113,119,8],[120,127,6],[128,139,10],
    [140,155,10,true],[156,167,10],[168,174,8],[175,181,6],[182,215,10]
  ],[
    [8,12,8],[14,18,6],[22,26,7],[32,36,8],[39,44,5],[48,52,3],
    [58,61,7],[64,69,8],[71,76,6],[78,82,4],[85,90,5],[93,97,7],
    [104,108,8],[110,114,6],[117,121,4],[128,132,8],[134,138,6],
    [142,146,7],[150,154,6],[156,160,8],[163,167,6],[171,175,4],[181,186,8],
    [188,192,6],[198,201,8],[202,205,6]
  ],{
    npc:[[5,10]],checkpoint:[[100,10]],archive:[[119,4]],exhibit:[[79,4]],
    goal:[[12,10],[35,8],[53,6],[106,8],[161,10],[179,6]],
    fruit:[[15,6],[24,7],[41,5],[49,3],[81,4],[111,6],[135,6],[153,6],[173,4]],
    danger:[[39,10],[61,10],[110,10],[132,10],[165,10],[188,10]]
  });
  area.record=record;
  area.task=coastalTasks[0];
  area.points.filter(q=>q.type==='goal').forEach((q,i)=>q.kind='xrurxr'[i]);
  area.points.filter(q=>q.type==='danger').forEach((q,i)=>q.pattern=[0,2,0,1,2,0][i]);
  return area;
}

export function chooseRoute(g,emit){
  const x=g.p.x+9,y=g.p.y+40;
  if(g.route||x<78*32||x>83*32)return;
  if(g.p.boat){
    g.route='boat';
    g.gear.food=Math.min(9,g.gear.food+2);
  }else if(g.p.onGround&&y===128){
    g.route='ridge';
    earn(g,2,3);
  }else return;
  emit('route');
}

export const landing=end=>({x:end-555,y:280});
const windows=[3.2,2.8,2.5];
export function tributeStep(g,dt,emit,harm){
  const end=g.area.cols*32,p=g.p;
  if(!g.scales){
    g.start=landing(end);
    g.scales={state:'rise',age:0,hits:0,wave:null,marks:[],flash:0};
    emit('scales');
  }
  const b=g.scales;
  if(b.state==='free')return;
  const phase=g.seals;
  b.age+=dt;b.flash=Math.max(0,b.flash-dt);
  p.x=Math.min(end-170,Math.max(end-604,p.x));
  b.x=end-105;// Hoist from the last broken seal to the next, never through the floor.
  const level=Math.min(2,phase-(b.state==='break'?1:0));
  const lift=b.state==='rise'&&level?1-Math.min(1,b.age/.65):0;
  b.y=282-64*level+64*lift*lift*(3-2*lift);
  function enter(state){
    b.state=state;b.age=0;
  }
  if(b.state==='rise'&&b.age>1.4||b.state==='rest'&&b.age>.9)enter('warn');
  if(b.state==='warn'&&b.age>.92){
    b.wave=end-190;
    enter('surge');emit('wave');
  }
  if(b.state==='surge'){
    b.wave-=dt*(240+phase*38);
    // A forged Tide echo can dissolve the surf. Jumping always works.
    const tide=g.shots.find(a=>a.id===1&&Math.abs(a.x-b.wave)<38&&Math.abs(a.y-295)<36);
    if(tide){
      g.particles.push({x:b.wave,y:289,row:9,t:.38,vx:0,vy:-60});
      b.wave=end-660;
      emit('splash');
    }else if(Math.abs(b.wave-p.x-9)<26&&p.y+40>279)harm(b.wave);
    if(b.wave<end-650){
      b.wave=null;
      if(phase){
        const anchor=Math.max(end-570,Math.min(end-210,p.x+9));
        b.marks=phase===1?[anchor]:[anchor,anchor+(anchor>end-400?-110:110)];
        enter('falling');emit('charge');
      }else enter('open');
    }
  }
  if(b.state==='falling'){
    const fall=Math.max(0,b.age-.92);
    b.fallY=Math.min(306,55+420*fall*fall);
    b.impact=Math.max(0,fall-Math.sqrt(251/420));
    if(!b.impact)for(const x of b.marks)if(Math.abs(x-p.x-9)<23&&Math.abs(b.fallY-p.y-20)<31)harm(x);
    if(b.impact>.24){b.marks=[];enter('open');}
  }
  if(b.state==='open'){
    for(const a of g.shots){
      if(a.hits.has(b)||Math.hypot(a.x-b.x,a.y-b.y)>a.radius+25)continue;
      a.hits.add(b);b.hits+=a.full?3:1;b.flash=.16;emit('hit');
      if(b.hits<3)continue;
      g.seals++;b.hits=0;
      enter('break');
      if(g.seals===3)g.gear.current=true;
      emit('tribute');
      break;
    }
    if(b.state==='open'&&b.age>windows[phase])enter('rest');
  }
  if(b.state==='break'&&b.age>1.1){
    if(g.seals===3){enter('free');emit('current');}
    else enter('rise');
  }
}
