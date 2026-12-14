// Campaign save protection: a rolling backup of the last good save, and a
// damaged copy kept aside so no progress is ever silently overwritten.
import {saveKey,readSave} from './conuco.js';

export const backupKey=saveKey+'.backup';
export const damagedKey=saveKey+'.damaged';

const get=(store,key)=>{try{return store?.getItem(key)??null;}catch{return null;}};
const parse=raw=>raw==null?null:readSave({getItem:()=>raw});

// Returns {save, note}: note is null, 'backup' (restored from the backup) or
// 'damaged' (unreadable save set aside; a new campaign starts).
export function recoverSave(store) {
  const raw=get(store,saveKey);
  const save=parse(raw);
  if(save||raw==null)return {save,note:null};
  try{if(get(store,damagedKey)==null)store.setItem(damagedKey,raw);}catch{/* keep going */}
  const backup=parse(get(store,backupKey));
  return backup?{save:backup,note:'backup'}:{save:null,note:'damaged'};
}

// Writes the save, keeping the previous valid one as backup. Returns false when
// the browser refused the write or it did not read back intact.
export function storeSave(store,data) {
  if(!store)return false;
  const text=JSON.stringify(data);
  try {
    const previous=get(store,saveKey);
    if(previous!==text&&parse(previous))store.setItem(backupKey,previous);
    store.setItem(saveKey,text);
    return get(store,saveKey)===text;
  } catch { return false; }
}
