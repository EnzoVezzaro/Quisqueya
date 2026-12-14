import {stamp,oro} from './estampas.js';

// The chapter's medium also appears in the archive. A special action
// overrides it when a dash, a protected letter or a search is required.
export function emblem(c,z,kind,x,y,lit=true){
  const id=kind==='d'?14:kind==='f'?13:kind==='s'?9:
    z===6?6:z<10?7:z<16?8:z<22?9:z===23?11:z<27?10:12;
  c.save();
  if(!lit)c.globalAlpha=.52;
  // Chapter II: river gold, the tribute of the 1490s, not a ship.
  if(id===6)oro(c,x,y-2,48);
  else stamp(c,id,x,y-2,48);
  c.restore();
}
