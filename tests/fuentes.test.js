import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceEntry,citation} from '../src/fuentes.js';
import {chapters} from '../src/libro.js';
import {entries} from '../src/memoria.js';

test('La cronología da acceso a cada referencia sin desbloquear el archivo',()=>{
  chapters.forEach((chapter,index)=>{
    assert.equal(sourceEntry({mode:'timeline',index,g:{archive:0}}),chapter);
  });
});
test('El archivo respeta los hallazgos y la transición entre las seis primeras fichas y el capítulo II',()=>{
  [...entries,...chapters.slice(1)].forEach((entry,index)=>{
    const s={mode:'archive',index,g:{archive:1<<index}};
    assert.equal(sourceEntry(s),entry);
    s.g.archive^=(1<<index);
    assert.equal(sourceEntry(s),undefined);
  });
});
test('Las fichas conservan las páginas impresas aunque el enlace use el número del visor',()=>{
  assert.match(citation(chapters[0]),/Roberto Cassá.*pp\. 14–18/);
  assert.match(citation(chapters[7]),/pp\. 268–272/);
  assert.match(chapters[7].url,/#page=300$/);
  assert.match(citation(entries[4]),/316831/);
});
