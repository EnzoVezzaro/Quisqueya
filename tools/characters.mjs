// Builds the derived character files from HISTORICAL_CHARACTERS.json.
//   node tools/characters.mjs          writes them
//   node tools/characters.mjs --check  fails if any is out of date
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {lifespan,chapterList,roleName,chapterOf,regionNames} from '../src/rostros.js';

const root=new URL('../',import.meta.url);
const read=f=>readFileSync(new URL(f,root),'utf8');
const db=JSON.parse(read('HISTORICAL_CHARACTERS.json'));
const people=db.characters;
const links=JSON.parse(read('CHARACTER_RELATIONSHIPS.json')).relationships;

const cite=r=>{
  const s=db.sources[r.key];
  return s.short+(r.page?' p. '+r.page:'');
};
const header=(title,intro)=>`# ${title}\n\n> Archivo generado por \`node tools/characters.mjs\` desde [HISTORICAL_CHARACTERS.json](HISTORICAL_CHARACTERS.json). No lo edites a mano: cambia la base y vuelve a generarlo.\n\n${intro}\n`;

function entry(p){
  const out=[`### ${p.name} · ${lifespan(p,0)}`,'',
    `- **${roleName(p,0)}** · ${p.role.es} · ${p.place.es} · ${regionNames[p.region][0]}`,
    `- Capítulos: ${chapterList(p)}`,
    `- ${p.summary.es}`];
  if(p.lifeNote)out.push(`- Fecha disputada: ${p.lifeNote.es}`);
  if(p.controversy)out.push(`- Debate: ${p.controversy.es}`);
  if(p.uncertainty)out.push(`- Lo que no sabemos: ${p.uncertainty.es}`);
  if(p.gameplay)out.push(`- En el juego: ${p.gameplay.es}`);
  out.push(`- Fuentes: ${p.sources.map(cite).join(' · ')}`,'');
  return out.join('\n');
}
function section(title,list){
  return `## ${title} (${list.length})\n\n`+list.map(entry).join('\n');
}
const byDate=list=>[...list].sort((a,b)=>a.active[0]-b.active[0]||a.name.localeCompare(b.name));
const pick=(...cats)=>byDate(people.filter(p=>cats.includes(p.category)));

export function buildFiles(){
  const files={};
  files['CHARACTER_TIMELINE.json']=JSON.stringify({
    version:1,generatedFrom:'HISTORICAL_CHARACTERS.json',
    chapters:Array.from({length:25},(_,i)=>{
      const zones=i===0?[0,1,2,3,4,5]:[i+5];
      return {chapter:i+1,zones,people:byDate(people.filter(p=>p.chapters.some(z=>zones.includes(z)))).map(p=>({id:p.id,name:p.name,category:p.category,active:p.active}))};
    })
  },null,1)+'\n';

  files['HISTORICAL_HEROES.md']=header('Héroes, heroínas y aliados históricos',
    'Personas reales cuyo papel documentado fue la resistencia, la libertad o la defensa de otras personas. “Héroe” describe su papel en esta historia, no una canonización: las fichas recogen también sus contradicciones.')+'\n'+
    section('Héroes y heroínas',pick('heroe'))+'\n'+section('Aliados',pick('aliado'));

  files['HISTORICAL_ANTAGONISTS.md']=header('Antagonistas y figuras complejas',
    'Personas reales cuyo papel documentado fue la conquista, la represión o la dictadura, y figuras con hechos que no caben en un solo lado. Ninguna aparece como jefe de combate: los jefes del juego son ficción simbólica ([BOSS_CHARACTER_BIBLE.md](BOSS_CHARACTER_BIBLE.md)). Ninguna nacionalidad, etnia ni religión es enemiga: se nombran individuos y sus actos documentados.')+'\n'+
    section('Antagonistas',pick('antagonista'))+'\n'+section('Figuras complejas',pick('compleja'))+'\n'+section('Líderes y autoridades',pick('lider'));

  files['CULTURAL_FIGURES.md']=header('Cultura, ciencia y pueblo',
    'Educadoras, escritores, científicas y colectivos de gente común. Las figuras del deporte y de la música popular siguen pendientes de fuentes (ver [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md)).')+'\n'+
    section('Cultura y ciencia',pick('cultural'))+'\n'+section('Pueblo y colectivos',pick('pueblo'));

  const women=byDate(people.filter(p=>p.gender==='f'));
  const eras=[...new Set(women.map(p=>chapterOf(Math.min(...p.chapters))))].sort((a,b)=>a-b);
  files['HISTORICAL_WOMEN.md']=header('Mujeres en la historia',
    `${women.length} mujeres documentadas, con primera aparición en ${eras.length} capítulos distintos (${eras.join(', ')}). Los colectivos (familias taínas, personas esclavizadas, desplazadas, campesinas) también incluyen mujeres. Las mujeres sin fuente verificable figuran como pendientes en [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md), no como fichas.`)+'\n'+
    section('Mujeres',women);

  const used={};
  for(const p of people)for(const r of p.sources)(used[r.key]??=new Set()).add(p.name);
  files['HISTORICAL_CHARACTER_SOURCES.md']=header('Fuentes de los personajes históricos',
    'Cada hecho de la base remite a una de estas fuentes. Las páginas de Cassá y Metz llevan además un “ancla”, un fragmento literal de la página, que `node tools/verify-characters.mjs <carpeta>` vuelve a buscar en el texto extraído de los PDF. Wikipedia no se cita. Las fuentes de prensa se usan solo para fechas y hechos que citan a su vez documentación académica, y se marcan como prensa.')+'\n'+
    '| Clave | Tipo | Obra | Consultada | Fichas |\n|---|---|---|---|---|\n'+
    Object.entries(db.sources).map(([k,s])=>`| ${k} | ${s.kind} | [${s.title}](${s.url})${s.note?' — '+s.note:''} | ${s.accessed||'—'} | ${used[k]?.size||0} |`).join('\n')+'\n';
  files['HISTORICAL_CHARACTER_SOURCES.md']+=`\n## Relaciones\n\n${links.length} relaciones en [CHARACTER_RELATIONSHIPS.json](CHARACTER_RELATIONSHIPS.json), cada una con su fuente. No se infieren amistades, romances ni conversaciones.\n`;
  return files;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const check=process.argv.includes('--check');
  let stale=0;
  for(const [name,content] of Object.entries(buildFiles())){
    const url=new URL(name,root);
    let current='';
    try{current=readFileSync(url,'utf8');}catch{/* New file. */}
    if(current===content)continue;
    if(check){console.log('Desactualizado: '+name);stale++;}
    else{writeFileSync(url,content);console.log('Escrito: '+name);}
  }
  process.exit(stale?1:0);
}
