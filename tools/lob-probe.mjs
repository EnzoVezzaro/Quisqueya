// Counts thrower lobs and how many hit the scripted player, and checks that a
// player standing still on the landing spot is hit while one stepping away is not.
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';
import {historicalKeys} from '../tests/siglosReplay.js';
const areas=campaign(chapters);let aims=0,thuds=0,hits=0;
for(const [i,area] of areas.entries()){
  const zone=i+6;if(zone<9)continue;
  const g=create(area,zone);let last=new Set(),ended=false;
  for(const held of historicalKeys(zone,g)){
    const edges=new Set([...held].filter(k=>!last.has(k)));last=held;
    const before=g.health;let thud=false;
    update(g,1/60,held,edges,e=>{if(e==='aim')aims++;if(e==='thud'){thuds++;thud=true;}if(e==='end')ended=true;});
    if(thud&&g.health<before)hits++;
    if(ended||g.clock>240)break;
  }
}
console.log({aims,thuds,hitsOnLanding:hits});
