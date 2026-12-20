import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create} from '../src/conuco.js';
import {guardianStep,sole,restY} from '../src/guardian.js';

// Every prop a guardian throws touches the world it lands in: it falls with
// gravity, comes to rest on the yard or on an arena ledge, and never sinks
// through either or vanishes in mid-air.
const areas=campaign(chapters);
const FLOOR=320;

function fight(zone,wards,place){
  const g=create(areas[zone-6],zone,{goals:63});
  g.difficulty=1;g.wards=wards;
  const end=g.area.cols*32;
  if(place)Object.assign(g.p,place(end));
  return g;
}
// Run one full defense and report every falling prop's track.
function watch(zone,wards,place){
  const g=fight(zone,wards,place),tracks=new Map();
  for(let i=0;i<60*30;i++){
    if(place)Object.assign(g.p,place(g.area.cols*32),{vx:0,vy:0});
    guardianStep(g,1/60,()=>{},()=>{},new Set());
    const b=g.guardian;
    for(const h of b.hazards){
      if(h.kind!=='drop'&&h.kind!=='flutter')continue;
      const t=tracks.get(h)??{look:h.look,ys:[],speeds:[],landed:null,x:h.x,ground:null};
      t.ys.push(h.y);t.speeds.push(h.vy);t.x=h.x;
      if(h.landed!=null&&t.landed==null){t.landed=h.y;t.ground=h.ground;}
      tracks.set(h,t);
    }
    if(b.state==='open')b.age=99;
    if(b.state==='rest'&&b.cycle>0)break;
  }
  return {g,tracks:[...tracks.values()]};
}

test('Lo que lanza el guardián cae con gravedad y se apoya en el suelo',()=>{
  const looks=new Set();
  for(let z=7;z<=28;z++)for(const wards of [0,1,2]){
    const {g,tracks}=watch(z,wards);
    for(const t of tracks){
      looks.add(t.look);
      // Over a ledge a prop lands on its planks, unless it drifted under them.
      const ground=t.ground;
      assert.ok(ground===FLOOR||ground===restY(g,t.x),`${z} ${t.look} lands on ${ground}`);
      const lowest=Math.max(...t.ys)+sole[t.look];
      assert.ok(lowest<=ground+.01,`${z} ${t.look} sinks ${(lowest-ground).toFixed(1)} px into the ground`);
      assert.ok(t.landed!=null,`${z} ${t.look} vanished before touching the ground`);
      assert.ok(Math.abs(t.landed+sole[t.look]-ground)<.01,`${z} ${t.look} rests ${(ground-t.landed-sole[t.look]).toFixed(1)} px above the ground`);
      // Nothing heavy balances on a ledge's corner.
      if(t.ground===256&&t.look!=='flyer'&&t.look!=='cash')for(const dx of [-8,8])assert.equal(restY(g,t.x+dx),256,`${z} ${t.look} overhangs the ledge`);
      if(t.look!=='flyer'&&t.look!=='cash'){
        const falling=t.speeds.filter(v=>v>0);
        assert.ok(Math.max(...falling)>falling[0]*1.5,`${z} ${t.look} speeds up as it falls`);
      }
    }
  }
  for(const look of ['bale','ball','letter','flyer','coin','seal','lance','cash'])assert.ok(looks.has(look),look);
});

test('Lo que apunta al borde de una cornisa cae entero sobre ella o junto a ella',()=>{
  // Walk the player across both ledges' ends.
  for(let dx=-40;dx<=40;dx+=4)for(const end of [17,13,11,8]){
    const {g,tracks}=watch(12,1,e=>({x:e-end*32+dx-9,y:280,onGround:true}));
    for(const t of tracks)if(t.ground===256)for(const off of [-8,8])
      assert.equal(restY(g,t.x+off),256,`${t.look} at ${t.x} overhangs`);
  }
});

test('Una cornisa detiene lo que cae sobre ella',()=>{
  // Stand on the right-hand ledge: drops aimed at the player land on its planks.
  const onLedge=end=>({x:end-10*32-9,y:256-40,onGround:true});
  let checked=0;
  for(const z of [7,12,18,24])for(const wards of [0,1,2]){
    const {g,tracks}=watch(z,wards,onLedge);
    for(const t of tracks){
      if(t.ground!==256)continue;
      checked++;
      assert.ok(Math.max(...t.ys)+sole[t.look]<=256.01,`${z} ${t.look} passes through the ledge`);
      assert.ok(Math.abs(t.landed+sole[t.look]-256)<.01,`${z} ${t.look} rests on the ledge`);
    }
  }
  assert.ok(checked>4,'some props land on the ledge');
});

test('Lo que rueda o patina va pegado al suelo',()=>{
  for(const z of [7,12,18,24]){
    const g=fight(z,2);
    for(let i=0;i<60*25;i++){
      guardianStep(g,1/60,()=>{},()=>{},new Set());
      for(const h of g.guardian.hazards)if(h.kind==='roll'||h.kind==='sweep')assert.equal(h.y,FLOOR,h.look);
      if(g.guardian.state==='open')g.guardian.age=99;
    }
  }
});

test('Lo que ya tocó el suelo no hace daño',()=>{
  let parked=0;
  for(const z of [12,24])for(const wards of [0,1,2]){
    const g=fight(z,wards);
    let resting=null;
    // Any hit must come from something still moving: a prop in the air, a
    // roll, a shot or the leader. A prop lying on the ground never hurts.
    const harm=from=>{
      const b=g.guardian;
      const live=b.x===from||b.hazards.some(h=>h.x===from&&h.landed==null&&!h.spent);
      assert.ok(live,`${z} hurt by a prop lying at ${from}`);
    };
    for(let i=0;i<60*25;i++){
      guardianStep(g,1/60,()=>{},harm,new Set());
      resting=g.guardian.hazards.find(h=>h.landed!=null&&(h.kind==='drop'||h.kind==='flutter'))||null;
      // Park the player on the resting prop.
      if(resting){parked++;Object.assign(g.p,{x:resting.x-9,y:restY(g,resting.x)-40,vx:0,vy:0});}
      if(g.guardian.state==='open')g.guardian.age=99;
    }
  }
  assert.ok(parked>20);
});

// Chapter V embers: they accelerate, break into sparks on solid ground, and
// over a gap they fall on into it, with no ring and no harm on empty air.
import {quemaStep,surfaceUnder} from '../src/quema.js';
import {emberY} from '../src/quemaArt.js';
test('Las brasas caen con gravedad, chispean en el suelo y siguen cayendo en un hueco',()=>{
  const area=areas[9-6];
  const g=create(area,9,{goals:0});
  const tiles=area.tiles[10],cols=area.cols;
  const pit=[...tiles].findIndex((ch,i)=>i>20&&ch!=='#');
  assert.ok(pit>0,'chapter V has a gap');
  const ledge=area.tiles.findIndex(row=>row.includes('='));
  const plank=area.tiles[ledge].indexOf('=');
  for(const [col,solid] of [[pit,false],[pit-3,true],[plank,true]]){
    const land=surfaceUnder(area,col*32+16);
    assert.equal(land!=null,solid);
    g.blaze={x:0,lit:1,wait:99,embers:[{x:col*32+16,t:0,dur:.95,seed:0,solid,land:land??384}],sparks:[]};
    g.goals.forEach(q=>g.bits|=q.bit);
    const ys=[];let sparked=false;
    Object.assign(g.p,{x:col*32+200,y:280});
    for(let i=0;i<120&&g.blaze.embers.length;i++){
      const e=g.blaze.embers[0];
      ys.push(emberY(e));
      quemaStep(g,1/60,()=>{},()=>{});
      if(g.blaze.sparks.length)sparked=true;
    }
    assert.ok(ys[40]-ys[39]>ys[2]-ys[1],'speeds up');
    if(solid){
      assert.ok(sparked,'sparks on the ground');
      const bottom=Math.max(...ys)+13;
      assert.ok(bottom<=land+.01&&bottom>land-12,'the ember stops on the first surface '+land+' at '+bottom);
    }else{
      assert.ok(!sparked,'no sparks over a gap');
      assert.ok(Math.max(...ys)>330,'falls on into the gap');
    }
    void cols;
  }
});

// Throwers in the levels: a bundle aimed at a player on a ledge lands on the
// ledge's planks, one aimed over a gap drops through without a blast.
import {lob} from '../src/conuco.js';
import {surfaceBelow} from '../src/travesia.js';
import {enemyAttack} from '../src/ataques.js';
test('Los bultos lanzados caen en la cornisa, en el suelo o al hueco',()=>{
  const g=create(areas[7-6],7,{goals:63});
  const end=g.area.cols*32,row=g.area.tiles[10];
  const ledgeX=end-10*32+16;
  const gap=[...row].findIndex((ch,i)=>i>12&&ch!=='#');
  assert.ok(gap>0,'the chapter has a gap');
  for(const [target,want] of [[ledgeX,256],[end-22*32+16,320],[gap*32+16,null]]){
    const q={x:target-120,floor:320,wind:0};
    const events=[];let hurt=0;
    const feet=want??320;
    lob(g,q,1/60,target,feet,120,e=>events.push(e),()=>hurt++);
    assert.equal(q.toss.y1,want);
    let lowest=-Infinity;
    for(let i=0;i<120&&q.toss;i++){lob(g,q,1/60,target,feet,120,e=>events.push(e),()=>hurt++);if(q.toss)lowest=Math.max(lowest,q.toss.y);}
    if(want===null){
      assert.ok(!events.includes('blast'),'no blast over a gap');
      assert.equal(hurt,0);
      assert.ok(lowest>384,'drops out of sight');
    }else{
      assert.ok(events.includes('blast'));
      assert.equal(q.landed.y,want);
      assert.ok(lowest<=want+.01,'never below the surface it hits');
      assert.equal(hurt,1,'hits the player standing there');
    }
  }
  assert.equal(surfaceBelow(g.area,ledgeX,0),256);
  assert.equal(surfaceBelow(g.area,ledgeX,300),320);
});

test('El fajo del operador cae en la superficie bajo la marca',()=>{
  const g=create(areas[26-6],26,{goals:63});
  const row=g.area.tiles[10];
  const gap=[...row].findIndex((ch,i)=>i>12&&ch!=='#');
  const qx=gap*32+16-150;
  const q={x:qx,offset:0,floor:320,role:'broker',bit:1,cool:0,facing:1};
  let hurt=0,tossed=false;
  const px=gap*32+16;
  for(let i=0;i<200;i++){
    enemyAttack(g,q,1/60,px,320,()=>{},()=>hurt++);
    if(q.attack?.toss){
      tossed=true;
      assert.equal(q.attack.toss.y1,null,'over the gap');
      assert.ok(q.attack.toss.y<=430);
    }
  }
  assert.ok(tossed,'the fixer threw');
  assert.equal(hurt,0,'nothing to hit over a gap');
});
