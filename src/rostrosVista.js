// Draws the Rostros de Quisqueya encyclopedia. Layout in the 640×384 canvas:
// list on the left, the selected person on the right, two detail pages.
import {sorts,sortNames,isOpen,firstZone,roleName,roleColors,lifespan,chapterList,chapterName,groupName,shortSource} from './rostros.js';

const gold='#ffcf59',sea='#82fce3',cream='#fff4d3',dim='#49657b';
const ROWS=13;
const skip=new Set(['de','del','la','y','los','las','en']);

function lines(str,width,size){
  const out=[];let line='';
  for(const w of str.split(' ')){
    if(line&&(line.length+w.length+1)*size>width){out.push(line);line='';}
    line+=(line?' ':'')+w;
  }
  if(line)out.push(line);
  return out;
}
const fit=(str,n)=>str.length>n?str.slice(0,n-1)+'.':str;
function initials(name){
  return name.split(' ').filter(w=>!skip.has(w.toLowerCase())).slice(0,2).map(w=>w[0]).join('').toUpperCase();
}

export function drawFaces(s,k){
  const {c,text,rect,panel,pick}=k,L=s.lang,K=L?'en':'es',list=s.faceList,i=s.faceIndex,p=list[i];
  const open=isOpen(p,s.reach),sort=sorts[s.faceSort],large=s.large;
  rect(0,0,640,384,'#001127f7');panel(16,10,608,364);
  text(pick('ROSTROS DE QUISQUEYA','FACES OF QUISQUEYA'),32,25,12,gold,'left');
  text(list.filter(q=>isOpen(q,s.reach)).length+' / '+list.length,560,27,9,sea,'right');
  text('ESC',604,27,9,cream,'right');
  sorts.forEach((name,j)=>{
    const x=32+j*84;
    if(j===s.faceSort)rect(x,45,80,17,'#245666');
    text(sortNames[name][L][0]+sortNames[name][L].slice(1).toLowerCase(),x+40,50,8,j===s.faceSort?gold:cream);
  });
  text(pick('^v  ordenar','^v  sort'),300,50,7,sea,'left');
  const note=open&&p.depiction==='colectivo'?pick('Grupo real','Real group'):pick('Persona real','Real person');
  text(note,604,50,7,sea,'right');

  // List
  const start=Math.max(0,Math.min(list.length-ROWS,i-6));
  for(let r=0;r<ROWS&&start+r<list.length;r++){
    const q=list[start+r],y=74+r*19,known=isOpen(q,s.reach);
    if(start+r===i)rect(26,y-5,196,18,'#245666');
    rect(32,y-1,6,6,known?roleColors[q.category]:dim);
    text(known?fit(q.name,20):'? ? ?  '+pick('cap. ','ch. ')+chapterName(firstZone(q)),44,y-2,8,known?(start+r===i?gold:cream):dim,'left');
    if(known&&!s.seenFaces.has(q.id))rect(214,y,4,4,gold);
  }

  // Detail
  rect(232,68,380,262,'#0a223680');
  const ring=open?roleColors[p.category]:dim;
  c.fillStyle=ring;c.beginPath();c.arc(266,102,25,0,7);c.fill();
  c.fillStyle='#102c40';c.beginPath();c.arc(266,102,21,0,7);c.fill();
  text(open?initials(p.name):'?',266,96,12,open?cream:dim);
  if(!open){
    text(pick('Rostro por descubrir','Undiscovered face'),302,84,10,gold,'left');
    text(pick('Llega al capítulo ','Reach chapter ')+chapterName(firstZone(p)),302,104,8,cream,'left');
    lines(pick('Sigue la historia para conocer a esta persona o grupo. Las fichas se abren al llegar a su época.','Keep playing to meet this person or group. Entries open when you reach their era.'),352,8)
      .forEach((l,j)=>text(l,244,158+j*15,8,cream,'left'));
  }else{
    text(p.name,302,82,Math.min(11,Math.floor(300/p.name.length)),gold,'left');
    const life=lifespan(p,L)+' · '+p.role[K];
    text(life,302,100,life.length>37?7:8,cream,'left');
    text(fit(roleName(p,L)+' · '+p.place[K],42),302,116,7,sea,'left');
    const group=groupName(p,sort,L);
    text(fit(pick('Capítulos ','Chapters ')+chapterList(p)+(group?'  ·  '+group:''),50),244,138,7,gold,'left');
    let y=160;
    const put=(str,size,color,gap)=>{
      for(const l of lines(str,356,size)){if(y>318)return;text(l,244,y,size,color,'left');y+=size+gap;}
    };
    if(!s.facePage){
      put(p.summary[K],large?9:8,cream,large?8:7);
      y=Math.max(y+4,292);
      put(p.depiction==='colectivo'?pick('Grupo real. Quienes lo representan en el juego son personajes de ficción.','Real group. The game characters who represent it are fictional.')
        :pick('Persona real. No es jefe ni personaje jugable: ninguna partida cambia su historia.','Real person. Not a boss or playable: no playthrough changes their history.'),7,sea,5);
    }else{
      if(p.controversy){put(pick('DEBATE','DEBATE'),7,gold,5);put(p.controversy[K],7,cream,5);y+=4;}
      const doubt=[p.lifeNote?.[K],p.uncertainty?.[K]].filter(Boolean).join(' ');
      if(doubt){put(pick('LO QUE NO SABEMOS','WHAT WE DO NOT KNOW'),7,gold,5);put(doubt,7,cream,5);y+=4;}
      put(pick('FUENTES','SOURCES'),7,gold,5);
      put([...new Set(p.sources.map(r=>shortSource(r,s.faceSources)))].join(' · '),7,sea,5);
    }
  }
  const more=s.facePage?pick('C  resumen','C  summary'):pick('C  debate y fuentes','C  debate and sources');
  text(pick('< >  persona','< >  person')+'     '+(open?more+'     '+pick('X  abrir fuente','X  open source'):''),320,344,7,cream);
}
