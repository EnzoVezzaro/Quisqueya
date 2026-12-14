// Counts pit falls, hits and time per chapter for the scripted player.
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';
import {historicalKeys} from '../tests/siglosReplay.js';
const areas=campaign(chapters),rows=[];
for(const [i,area] of areas.entries()){
  const zone=i+6;if(zone<7)continue;
  const g=create(area,zone);let last=new Set(),pits=0,ended=false,hurt=0;
  for(const held of historicalKeys(zone,g)){
    const edges=new Set([...held].filter(k=>!last.has(k)));last=held;
    update(g,1/60,held,edges,e=>{if(e==='pit')pits++;if(e==='hit')hurt++;if(e==='end')ended=true;});
    if(ended||g.clock>240)break;
  }
  rows.push({ch:i+2,pitsInMap:area.pits.length,kinds:area.pits.map(p=>p.kind).join(','),falls:pits,hits:hurt,s:g.clock.toFixed(1),ended});
}
console.table(rows);
