#!/usr/bin/env python3
"""Paired real Chromium Canvas/RAF benchmark, two dev servers (same scene).
Usage: python tools/bench-render.py BASE_URL CANDIDATE_URL OUTPUT_JSON CHROMIUM
Fixed preview state is only used for matching rendering; this is not full play FPS.
"""
import sys,json
from playwright.sync_api import sync_playwright
bases={'base':sys.argv[1],'candidate':sys.argv[2]}; out=sys.argv[3]; results=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[4] if len(sys.argv)>4 else None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 p=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=1)
 for area,point in [(3,3),(10,3),(22,3),(23,4),(30,4)]:
  for label in ['base','candidate','candidate','base']:
   p.goto(bases[label]+f'?area={area}&point={point}&replay&manual',wait_until='domcontentloaded');p.wait_for_function("window.__OHMYGAME_PLAYTEST__?.snapshot().mode==='play'",timeout=60000);p.wait_for_timeout(450)
   row=p.evaluate('''async()=>{const stats=a=>{const s=[...a].sort((x,y)=>x-y);return {p50:s[Math.floor(s.length*.5)],p95:s[Math.floor(s.length*.95)],p99:s[Math.floor(s.length*.99)],max:s.at(-1)}};
    let frames=[]; await new Promise(resolve=>{let last=null;const loop=t=>{if(last!==null)frames.push(t-last);last=t;if(frames.length<60)requestAnimationFrame(loop);else resolve()};requestAnimationFrame(loop)});
    // Synchronous Canvas draw calls on identical held state: no physics advance.
    const calls={};const proto=CanvasRenderingContext2D.prototype;const names=['fillRect','drawImage','createLinearGradient','createRadialGradient','save','restore','beginPath','fill','stroke'];const originals={};
    for(const name of names){const fn=originals[name]=proto[name];calls[name]=0;proto[name]=function(...a){calls[name]++;return fn.apply(this,a)}}
    for(let i=0;i<3;i++)window.advanceTime(0);for(const name of names)proto[name]=originals[name];
    const work=[];for(let i=0;i<60;i++){const start=performance.now();window.advanceTime(0);work.push(performance.now()-start)}
    const s=window.__OHMYGAME_PLAYTEST__.snapshot();return {gaps:stats(frames),fps:1000*frames.length/frames.reduce((x,y)=>x+y,0),work:stats(work),calls,zone:s.zone,x:s.player.x,cam:s.cam};}''')
   row.update(area=area,label=label); results.append(row);print(json.dumps(row),flush=True);open(out,'w').write(json.dumps(results,indent=2))
 b.close()
