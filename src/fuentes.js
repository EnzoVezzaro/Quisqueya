import {selected,owned} from './museo.js';
import {chapters} from './libro.js';
import {entries} from './memoria.js';

export const records=entries.concat(chapters.slice(1));
export function sourceEntry({mode,index,g,faceEntry,museum,extra}){
  if(mode==='faces')return faceEntry;
  if(mode==='timeline')return chapters[index];
  if(mode==='archive'&&museum){
    const item=selected({index,extra});
    return owned(g,item.id)?item:undefined;
  }
  if(mode==='archive'&&(g.archive&(1<<index)))return records[index];
}

// Full publication names from HISTORICAL_SOURCES.md. Keep the printed page
// from the citation, which can differ from the PDF viewer's page number.
const editions={
  'juanbosch.org':'Roberto Cassá · Historia de la República Dominicana. Desde los aborígenes hasta la guerra de abril (2009)',
  'resources.metmuseum.org':'James A. Doyle · Arte del Mar. Art of the Early Caribbean (2020)',
  'www.metmuseum.org':'The Metropolitan Museum of Art · 316831',
  'tile.loc.gov':'Helen Chapin Metz (ed.) · Dominican Republic and Haiti. Country Studies (2001)',
  'documents1.worldbank.org':'Francisco Galrão Carneiro & Sophie Sirtaine · When Growth Is Not Enough. Explaining the Rigidity of Poverty in the Dominican Republic (2017)',
  'books.google.com':'Raúl Pérez Peña · Primer libro sobre Marcha Verde. Testimonio inconcluso, mancha morada (2018)',
  'democraciadigital.pe':'Román Andrés Jáquez Liranzo · Desinformación y democracia. Retos para los organismos electorales (2024)'
};
export function citation(entry){
  if(entry.place)return entry.source;
  const title=editions[new URL(entry.url).hostname];
  const page=entry.source.match(/pp?\. [0-9–]+/);
  return title?title+(page?' · '+page[0]:''):entry.source;
}

export function setupSources(dialog){
  const link=dialog.querySelector('a'),url=dialog.querySelector('textarea');
  const status=dialog.querySelector('[role=status]');
  const back=dialog.querySelector('#source-back'),copy=dialog.querySelector('#source-copy');
  back.onclick=()=>dialog.close();
  // Let native link/button activation and text selection bypass gameplay.
  dialog.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '||e.ctrlKey||e.metaKey)e.stopPropagation();
  };
  return function showSource(s){
    const entry=sourceEntry(s);
    if(!entry)return;
    const pick=(es,en)=>s.lang?en:es;
    dialog.lang=s.lang?'en':'es';
    dialog.querySelector('header span').textContent=pick('FUENTE','SOURCE');
    dialog.querySelector('h2').textContent=entry.title[s.lang];
    dialog.querySelector('p').textContent=citation(entry);
    url.value=link.href=entry.url;
    status.textContent=pick('Si el visor no abre otra pestaña, copia el enlace en tu navegador.','If the viewer blocks new tabs, copy the link into your browser.');
    link.textContent=pick('VER REFERENCIA','VIEW REFERENCE');
    back.textContent=pick('X VOLVER','X BACK');
    copy.textContent=pick('COPIAR ENLACE','COPY LINK');
    copy.onclick=async()=>{
      url.focus();
      url.select();
      let copied=false;
      try{
        await navigator.clipboard.writeText(entry.url);
        copied=true;
      }catch{
        // Some embedded viewers only support copying the current selection.
        if(document.activeElement===url&&url.value===entry.url){
          try{copied=document.execCommand('copy');}catch{/* Keep the URL selected for manual copy. */}
        }
      }
      if(!dialog.open||url.value!==entry.url)return;
      status.textContent=copied?pick('Enlace copiado.','Link copied.'):
        pick('Enlace seleccionado. Usa Ctrl+C, ⌘C o mantén pulsado para copiar.','Link selected. Use Ctrl+C, ⌘C or long press to copy.');
    };
    dialog.showModal();
    dialog.scrollTop=0;
    url.scrollTop=0;
  };
}
