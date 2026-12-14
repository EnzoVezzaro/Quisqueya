// Runs every guardian with the scripted player and reports the fight.
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';
import {historicalKeys} from '../tests/siglosReplay.js';
import {guarded,guardianName} from '../src/guardian.js';
const difficulty=Number(process.argv[2]??1);
const areas=campaign(chapters);
const rows=[];
for(const [i,area] of areas.entries()){
  const zone=i+6;if(!guarded(zone))continue;
  const g=create(area,zone);g.difficulty=difficulty;
  let last=new Set(),start=null,hits=0,lost=0,falls=0,ended=false,hp=g.health;
  for(const held of historicalKeys(zone,g)){
    const edges=new Set([...held].filter(k=>!last.has(k)));last=held;
    const before=g.health+g.gear.food;
    update(g,1/60,held,edges,e=>{if(e==='guardian'&&start===null)start=g.clock;if(e==='fall')falls++;if(e==='end')ended=true;});
    if(g.guardian&&g.health+g.gear.food<before)lost++;
    if(ended||g.clock>240)break;
  }
  rows.push({ch:i+2,name:guardianName(zone,0),fight:start===null?'none':(g.clock-start).toFixed(1)+'s',wards:g.wards,hurt:lost,falls,ended,total:g.clock.toFixed(1)});
}
console.table(rows);
