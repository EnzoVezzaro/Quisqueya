import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {script} from '../src/guion.js';
import {genders,neighborCast,eraCast} from '../src/generaciones.js';

const profiles=JSON.parse(readFileSync(new URL('../VOICE_REGISTRY.json',import.meta.url))).profiles;
const fixed={vecina:'f',abuela:'f',vecino:'m'};

test('every neighbor is labelled and voiced as the person drawn speaking',()=>{
  assert.equal(neighborCast.length,30);
  for(const l of script.filter(l=>/\.vecin[ao](\.|$)/.test(l.id))){
    if(l.who==='abuela')continue;
    const drawn=neighborCast[l.zone];
    assert.equal(l.who,drawn.toLowerCase()==='f'?'vecina':'vecino',l.id);
    assert.equal(l.voice.endsWith('.mayor'),drawn===drawn.toUpperCase(),l.id+' age');
  }
});

test('no line is cast with a voice of another gender',()=>{
  for(const l of script){
    if(l.who==='memoria')continue;
    const expected=genders[l.who]??fixed[l.who];
    assert.ok(expected,'unknown speaker '+l.who);
    const profile=profiles[l.voice??l.who];
    assert.ok(profile,'no voice profile for '+(l.voice??l.who));
    assert.equal(profile.gender,expected,l.id);
  }
});

test('every protagonist has a gender and a voice of its own',()=>{
  const cast=[...new Set(eraCast)];
  for(const who of cast)assert.ok(genders[who]&&profiles[who],who);
  for(const lang of ['es','en']){
    const voices=cast.map(who=>JSON.stringify([profiles[who][lang].voice,profiles[who][lang].pitch??0]));
    assert.equal(new Set(voices).size,cast.length,lang+': two protagonists share a voice');
  }
});
