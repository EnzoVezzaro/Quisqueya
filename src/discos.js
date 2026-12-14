import { span } from './episodios.js';
import { TILE } from './levels.js';

const key='radioBarrio.discos.v1';
// Column and floor of the receiver, then column of the reward ledge.
const locations=[[8,10,6],[78+span,5,80+span],[38,6,39],[65,7,67],[26,7,28],[109+span,6,111+span]];
export function readDiscs() {
  try { return Number(localStorage.getItem(key)) & 63; } catch { return 0; }
}
export function saveDiscs(mask) {
  try { localStorage.setItem(key,String(mask|readDiscs())); } catch { /* Session only */ }
}
export function countDiscs(mask) {
  return locations.reduce((n,_,i)=>n+((mask>>i)&1),0);
}
export function receiver(index) {
  const [x,y,col]=locations[index], row=y-3;
  return {x:x*TILE+3,y:y*TILE-30,w:26,h:30,row,col,live:false,
    disc:{x:(col+1)*TILE+4,y:row*TILE-34,w:24,h:28}};
}
export function activate(level,box) {
  const {row,col}=box;
  const tiles=level.tiles[row];
  level.tiles[row]=tiles.slice(0,col)+'==='+tiles.slice(col+3);
  box.live=true;
}
