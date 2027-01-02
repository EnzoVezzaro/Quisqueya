#!/usr/bin/env python3
"""Compare actual Chromium RGBA and draw/raster time for the water batch.
Usage: python tools/bench-water.py OUTPUT_JSON [CHROMIUM]
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
base=Path(__file__).resolve().parents[1];source=(base/'src/waterSurface.js').read_text().replace('export function','function');ref=(base/'tests/water-render.test.js').read_text().split('function reference(')[1].split("\ntest('")[0];ref='function reference('+ref
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=sys.argv[2] if len(sys.argv)>2 else None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);p=b.new_page()
 js='''()=>{REPLACE_SOURCE
 REPLACE_REFERENCE
 const make=()=>{const c=document.createElement('canvas');c.width=640;c.height=384;return c.getContext('2d',{willReadFrequently:true})};
 let total=0,changed=0;const a=make(),b=make();
 for(const x of [-311,-19,0,17,637])for(const t of [0,.1,1.28,10.2])for(const storm of [false,true]){a.clearRect(0,0,640,384);b.clearRect(0,0,640,384);reference(a,x,217,627,t,storm);drawWaterCrest(b,x,217,627,t,storm);const p=a.getImageData(0,0,640,384).data,q=b.getImageData(0,0,640,384).data;for(let i=0;i<p.length;i+=4){total++;if(p[i]!==q[i]||p[i+1]!==q[i+1]||p[i+2]!==q[i+2]||p[i+3]!==q[i+3])changed++}}
 const rounds=[];
 for(let j=0;j<6;j++)for(const label of ['baseline','batched','batched','baseline']){const fun=label==='baseline'?reference:drawWaterCrest;const k=make();const start=performance.now();for(let i=0;i<180;i++){k.clearRect(0,0,640,384);fun(k,0,217,640,i/60,false);k.getImageData(0,217,640,100)}rounds.push({label,ms:performance.now()-start})}
 return {total,changed,rounds};}'''.replace('REPLACE_SOURCE',source).replace('REPLACE_REFERENCE',ref)
 data=p.evaluate(js);print(json.dumps(data,indent=2));Path(sys.argv[1]).write_text(json.dumps(data,indent=2));assert data['changed']==0;b.close()
