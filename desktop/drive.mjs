// Drive the extracted production window through Chromium over the DevTools
// protocol. Runs on every desktop platform; the caller passes the executable
// and any runtime flags it needs (for example --no-sandbox under CI Linux).
// This file and all test instrumentation stay outside the distributable.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync,appendFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {runKeys} from '../tests/recorrido.js';

const exe=process.argv[2],extra=process.argv.slice(3),profile=dirname(exe)+'-profile';
const log=value=>{
  console.log(value);
  appendFileSync('evidence/result.jsonl',JSON.stringify(value)+'\n');
};
async function wait(fn,label,ms=15000){
  const end=Date.now()+ms;
  do {
    const result=await fn();
    if(result)return result;
    await sleep(80);
  }while(Date.now()<end);
  throw Error('Timed out: '+label);
}

async function launch(attempt,play){
  const port=9441+attempt;
  const child=spawn(exe,['--user-data-dir='+profile,'--remote-debugging-port='+port,...extra],
    {cwd:dirname(exe),stdio:'inherit'});
  const finished=once(child,'exit');
  let socket,send,capture;
  try{
    const page=await wait(async()=>{
      const res=await fetch('http://127.0.0.1:'+port+'/json/list').catch(()=>null);
      return res?.ok&&(await res.json()).find(p=>p.type==='page'&&p.url==='quisqueya://game/index.html');
    },'local renderer',30000);
    socket=new WebSocket(page.webSocketDebuggerUrl);
    await once(socket,'open');
    let id=0;
    const pending=new Map();
    socket.onmessage=({data})=>{
      const msg=JSON.parse(data);
      if(msg.method==='Runtime.exceptionThrown')log(msg.params.exceptionDetails.text);
      if(pending.has(msg.id)){
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    };
    send=(method,params={})=>new Promise((resolve,reject)=>{
      const n=++id;
      const timer=setTimeout(()=>reject(Error(method+' timeout')),90000);
      pending.set(n,msg=>{
        clearTimeout(timer);
        if(msg.error)reject(Error(msg.error.message));else resolve(msg.result);
      });
      socket.send(JSON.stringify({id:n,method,params}));
    });
    await send('Runtime.enable');
    await send('Page.bringToFront');
    const js=async expression=>{
      const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||expression);
      return r.result.value;
    };
    capture=async name=>{
      const {data}=await send('Page.captureScreenshot',{format:'png'});
      writeFileSync('evidence/'+name+'.png',Buffer.from(data,'base64'));
    };
    const tap=async key=>{
      const code=key.length===1?'Key'+key.toUpperCase():key;
      for(const type of ['keyDown','keyUp']){
        await send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:key==='Enter'?13:key.toUpperCase().charCodeAt(0)});
        await sleep(85);
      }
    };
    assert.equal(await js("typeof require+':'+typeof process"),'undefined:undefined');
    await js(`(()=>{
      const ctx=CanvasRenderingContext2D.prototype,paint=ctx.fillText;
      window.words=new Set();
      ctx.fillText=function(str,...args){words.add(str);return paint.call(this,str,...args)};
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){window.clip=this;return play.call(this);};
    })()`);
    const see=async label=>{
      await js('words.clear();true');
      await wait(()=>js('[...words].some(w=>String(w).includes('+JSON.stringify(label)+'))'),label);
      log({seen:label});
    };
    const save=()=>js("JSON.parse(localStorage.getItem('quisqueya.origen.v1'))");
    await play({js,tap,see,capture,save});
    await send('Page.close');
    await wait(()=>child.exitCode!==null,'app shutdown');
    const [exit]=await finished;
    assert.equal(exit,0);
    log({attempt,exit});
  }catch(error){
    if(capture)await capture('failure').catch(()=>{});
    throw error;
  }finally{
    socket?.close();
    if(child.exitCode===null)child.kill();
  }
}

let checkpoint;
await launch(1,async({js,tap,see,capture,save})=>{
  await see('COMENZAR');
  assert.equal(await save(),null);
  await capture('01-menu');
  await tap('f');
  await wait(()=>js('!!document.fullscreenElement'),'fullscreen');
  await capture('02-fullscreen');
  await tap('f');
  await wait(()=>js('!document.fullscreenElement'),'windowed');
  // Exercise the menu polling path only. No claim of physical hardware support.
  await js(`Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[
    {connected:true,buttons:[{},{},{},{pressed:true}],axes:[0,0]}]});true`);
  await see('MUSEO DE LA ISLA');
  await js('delete navigator.getGamepads');
  await tap('i');
  await see('COMENZAR');
  await tap('Enter');
  await sleep(1200);
  await tap('c');
  await see('Conuco del alba');
  await capture('03-start');
  await tap('p');await see('PAUSA');await capture('04-pause');
  await tap('p');await see('Conuco del alba');

  // Run the repository's input trace on the production renderer at 60 Hz.
  // Only schedule frame times and DOM keyboard events, never write game state.
  const frames=[];
  for(const keys of runKeys(0,{p:{}})){
    frames.push([...keys]);
    if(frames.length===780)break;
  }
  await js(`new Promise(resolve=>{
    const frames=${JSON.stringify(frames)};
    const codes={right:'ArrowRight',left:'ArrowLeft',down:'ArrowDown',up:'ArrowUp',jump:'KeyZ',throw:'KeyX',dash:'KeyC'};
    const raf=window.requestAnimationFrame;
    let last=[],start;
    const input=keys=>{
      for(const k of last)if(!keys.includes(k))window.dispatchEvent(new KeyboardEvent('keyup',{code:codes[k]}));
      for(const k of keys)if(!last.includes(k))window.dispatchEvent(new KeyboardEvent('keydown',{code:codes[k]}));
      last=keys;
    };
    window.requestAnimationFrame=callback=>raf.call(window,time=>{
      if(start===undefined)start=time;
      else if(frames.length){
        input(frames.shift());
        start+=1000/60;
      }else{
        input([]);
        const offset=start-time+1000/60;
        window.requestAnimationFrame=cb=>raf.call(window,t=>cb(t+offset));
        resolve(true);
        start=time+offset;
      }
      callback(start);
    });
  })`);
  checkpoint=await save();
  log({checkpoint});
  assert.ok(checkpoint.checkpoint&&checkpoint.archive&1&&checkpoint.goals);
  await capture('05-checkpoint');
  await tap('i');
  await see('MUSEO DE LA ISLA');
  for(const lang of ['es','en']){
    if(lang==='en'){await tap('l');await see('ISLAND MUSEUM');}
    await js('window.clip=null');
    await tap('e');
    await wait(()=>js(`clip && clip.currentSrc.endsWith('/voz/${lang}/museo-0.mp3') && !clip.paused && clip.currentTime>.3`),'audio '+lang);
    const audio=await js(`(async()=>{
      const url=clip.currentSrc;
      const buffer=await (new OfflineAudioContext(1,1,22050)).decodeAudioData(await (await fetch(url)).arrayBuffer());
      return {url,seconds:buffer.duration,played:clip.currentTime,nonSilent:buffer.getChannelData(0).some(v=>Math.abs(v)>.03)};
    })()`);
    assert.ok(audio.nonSilent&&audio.played>.3);
    log(audio);
    await capture('06-guide-'+lang);
    await tap('e');
  }
  await tap('x');await wait(()=>js("document.querySelector('#source').open"),'source dialog');
  await capture('07-source');
  await tap('x');await tap('i');await see('Garden at dawn');
});
await launch(2,async({js,see,capture,tap,save})=>{
  await see('CONTINUE');
  assert.deepEqual(await save(),checkpoint);
  await capture('08-continue');
  await tap('Enter');
  await see('Garden at dawn');
  await see('4/6');
  await capture('09-resumed');
  assert.ok((await save()).checkpoint);
  log({resumed:await save(),lang:await js("localStorage.getItem('origen.lang')")});
});
