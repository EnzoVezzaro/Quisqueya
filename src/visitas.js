// Replaying a visit never moves the campaign checkpoint or farms materials.
// Historical items and the one-time conuco discovery are the only exceptions.
export function destination(s){
  if(s.visit||!s.saved&&s.back==='title')return -1;
  const z=s.mode==='timeline'?(s.index===0?0:s.index+5):s.index;
  if(s.mode==='timeline'&&s.index===0&&s.g.zone<6)return -1;
  return z<s.g.zone||s.saved?.done&&z===s.g.zone?z:-1;
}
export function keepDiscovery(s){
  s.saved.archive|=s.g.archive;
  if(s.g.gallery)s.saved.gallery|=s.g.gallery;
  if(s.g.gear.wind)s.saved.gear.wind=true;
}
