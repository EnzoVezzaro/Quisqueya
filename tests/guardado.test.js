import test from 'node:test';
import assert from 'node:assert/strict';
import {saveKey} from '../src/conuco.js';
import {recoverSave,storeSave,backupKey,damagedKey} from '../src/guardado.js';

function memory(seed={},{failWrites=false}={}) {
  const data=new Map(Object.entries(seed));
  return {
    data,
    getItem:k=>data.has(k)?data.get(k):null,
    setItem:(k,v)=>{if(failWrites)throw new Error('quota');data.set(k,String(v));},
    removeItem:k=>data.delete(k)
  };
}
const good=(zone,goals=0)=>JSON.stringify({version:1,zone,goals,archive:0,gear:null,fruit:0});

test('a healthy save loads with no recovery note', () => {
  const store=memory({[saveKey]:good(9,7)});
  const {save,note}=recoverSave(store);
  assert.equal(save.zone,9);
  assert.equal(save.goals,7);
  assert.equal(note,null);
});

test('each write keeps the previous valid save as a backup', () => {
  const store=memory({[saveKey]:good(9,7)});
  assert.equal(storeSave(store,JSON.parse(good(10,1))),true);
  assert.equal(JSON.parse(store.getItem(saveKey)).zone,10);
  assert.equal(JSON.parse(store.getItem(backupKey)).zone,9);
});

test('a corrupted save falls back to the backup and keeps the damaged copy', () => {
  const store=memory({[saveKey]:'{"version":1,"zone":1',[backupKey]:good(12,3)});
  const {save,note}=recoverSave(store);
  assert.equal(save.zone,12);
  assert.equal(note,'backup');
  assert.equal(store.getItem(damagedKey),'{"version":1,"zone":1');
});

test('an unreadable save without backup is set aside, never silently overwritten', () => {
  const raw=JSON.stringify({version:7,zone:20,goals:63});
  const store=memory({[saveKey]:raw});
  const {save,note}=recoverSave(store);
  assert.equal(save,null);
  assert.equal(note,'damaged');
  assert.equal(store.getItem(damagedKey),raw);
  storeSave(store,JSON.parse(good(0)));
  assert.equal(store.getItem(damagedKey),raw,'the damaged copy survives the next save');
});

test('a damaged primary never replaces a good backup', () => {
  const store=memory({[saveKey]:'garbage',[backupKey]:good(15,2)});
  storeSave(store,JSON.parse(good(15,3)));
  assert.equal(JSON.parse(store.getItem(backupKey)).goals,2);
  assert.equal(JSON.parse(store.getItem(saveKey)).goals,3);
});

test('failing storage reports a session-only save instead of throwing', () => {
  const store=memory({},{failWrites:true});
  assert.equal(storeSave(store,JSON.parse(good(3))),false);
  assert.deepEqual(recoverSave(null),{save:null,note:null});
});

test('a write that does not read back identically is reported as failed', () => {
  const store=memory();
  store.setItem=(k,v)=>store.data.set(k,String(v).slice(0,10));
  assert.equal(storeSave(store,JSON.parse(good(4))),false);
});
