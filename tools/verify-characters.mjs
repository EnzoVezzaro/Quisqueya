// Re-checks every page anchor in HISTORICAL_CHARACTERS.json against the text
// of the cited book. The books are not stored in the repo; extract them first:
//   pdftotext -layout Historia-Rep.-Dom.pdf cassa.txt
//   pdftotext -layout dominicanrepubli00metz.pdf metz.txt
//   node tools/verify-characters.mjs <folder with cassa.txt and metz.txt>
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2];
if(!dir){console.error('Uso: node tools/verify-characters.mjs <carpeta con cassa.txt y metz.txt>');process.exit(2);}
const db=JSON.parse(readFileSync(new URL('../HISTORICAL_CHARACTERS.json',import.meta.url),'utf8'));
const books={CA:'cassa.txt',H:'metz.txt'};
const pages={};
for(const [key,file] of Object.entries(books))
  pages[key]=readFileSync(join(dir,file),'utf8').split('\f').map(t=>t.replace(/\s+/g,' '));

let checked=0;const failures=[];
for(const person of db.characters){
  for(const ref of person.sources){
    if(!books[ref.key]||!ref.anchor)continue;
    const offset=db.sources[ref.key].pdfOffset;
    const text=pages[ref.key][ref.page-1+offset]||'';
    checked++;
    if(!text.includes(ref.anchor))failures.push(`${person.id}: ${ref.key} p. ${ref.page} sin «${ref.anchor}»`);
  }
}
console.log(`${checked} anclas comprobadas, ${failures.length} fallos`);
for(const f of failures)console.log('  '+f);
process.exit(failures.length?1:0);
