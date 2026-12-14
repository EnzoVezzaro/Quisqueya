// Rostros de Quisqueya: documented people and groups, browsed by date,
// region or role. Pure functions only; the data lives in
// HISTORICAL_CHARACTERS.json and is passed in by the caller.

export const sorts=['date','region','role'];
export const sortNames={date:['FECHA','DATE'],region:['REGIÓN','REGION'],role:['PAPEL','ROLE']};
const regions=['isla','cibao','capital','este','sur','oeste','exterior'];
const roles=['heroe','aliado','cultural','pueblo','lider','compleja','antagonista'];
export const regionNames={
  isla:['Toda la isla','Whole island'],cibao:['Cibao y norte','Cibao and north'],capital:['Santo Domingo','Santo Domingo'],
  este:['Este','East'],sur:['Sur y suroeste','South and southwest'],oeste:['Oeste (Saint-Domingue / Haití)','West (Saint-Domingue / Haiti)'],
  exterior:['Exilio y exterior','Exile and abroad']
};
const roleNames={
  heroe:[['Héroe','Heroína','Héroes'],['Hero','Heroine','Heroes']],
  aliado:[['Aliado','Aliada','Aliados'],['Ally','Ally','Allies']],
  cultural:[['Cultura y ciencia','Cultura y ciencia','Cultura y ciencia'],['Culture & science','Culture & science','Culture & science']],
  pueblo:[['Pueblo','Pueblo','Pueblo'],['People','People','People']],
  lider:[['Líder','Líder','Líderes'],['Leader','Leader','Leaders']],
  compleja:[['Figura compleja','Figura compleja','Figuras complejas'],['Complex figure','Complex figure','Complex figures']],
  antagonista:[['Antagonista','Antagonista','Antagonistas'],['Antagonist','Antagonist','Antagonists']]
};
// Category colors, picked from the game palette.
export const roleColors={heroe:'#ffcf59',aliado:'#82fce3',cultural:'#b99cff',pueblo:'#9fe07a',lider:'#7fb7ff',compleja:'#ff9f5a',antagonista:'#ff7150'};

export const firstZone=p=>Math.min(...p.chapters);
export const isOpen=(p,reached)=>firstZone(p)<=reached;
export const forZone=(people,zone)=>people.filter(p=>p.chapters.includes(zone));

export function roleName(p,lang){
  const names=roleNames[p.category][lang];
  return p.gender==='f'?names[1]:p.gender==='colectivo'?names[2]:names[0];
}

function byDate(a,b){
  return a.active[0]-b.active[0]||firstZone(a)-firstZone(b)||a.name.localeCompare(b.name);
}
export function ordered(people,sort){
  const rank=sort==='region'?p=>regions.indexOf(p.region):sort==='role'?p=>roles.indexOf(p.category):()=>0;
  return [...people].sort((a,b)=>rank(a)-rank(b)||byDate(a,b));
}
export function groupName(p,sort,lang){
  if(sort==='region')return regionNames[p.region][lang];
  if(sort==='role')return roleNames[p.category][lang][2];
  return null;
}

// Life dates when the sources give them, otherwise the documented activity.
export function lifespan(p,lang){
  if(p.born!==null||p.died!==null)return (p.born??'?')+'–'+(p.died??'?');
  const [a,b]=p.active,approx=p.activeApprox?'c. ':'';
  return (lang?'active ':p.gender==='f'?'activa ':'activo ')+approx+(a===b?a:a+'–'+b);
}

const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV'];
export const chapterOf=zone=>Math.max(1,zone-4);
export const chapterName=zone=>roman[chapterOf(zone)-1];
export function chapterList(p){
  return [...new Set(p.chapters.map(chapterName))].join(' · ');
}

export function shortSource(ref,sources){
  const src=sources[ref.key];
  return src.short+(ref.page?' p. '+ref.page:'');
}
// Entry for the shared source dialog (fuentes.js).
export function sourceFor(p,sources){
  const ref=p.sources[0],src=sources[ref.key];
  const pdf=ref.page&&src.pdfOffset!==undefined?'#page='+(ref.page+src.pdfOffset):'';
  return {title:[p.name,p.name],source:ref.page?'p. '+ref.page:src.title,url:src.url+pdf};
}

// The chapter card lists who appears in this period.
// Names are added while the line stays within `room` characters.
export function chapterFaces(people,zone,room=48){
  const here=forZone(people,zone),names=[];
  for(const p of here){
    if(names.join(' · ').length+p.name.length+3>room)break;
    names.push(p.name);
  }
  return {names,more:here.length-names.length,total:here.length};
}
