#!/usr/bin/env python3
"""Exercise the actual Vite game in Chromium with input events and the DEV replay.

Run `npm run dev` separately. Python Playwright and a Chromium executable are
required. The replay changes no state except through the game's ordinary fixed
step and inputs. Browser frames use actual Canvas rendering; the accelerated
campaign's wall time is NOT a frame-rate benchmark.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright


def run(args):
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        flags=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']
        browser=pw.chromium.launch(executable_path=args.chromium, headless=True, args=flags)
        page=browser.new_page(viewport={'width':1280,'height':800},device_scale_factor=1)
        errs=[]
        page.on('pageerror',lambda e:errs.append(str(e)))
        page.on('response',lambda r:errs.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
        def snap():return page.evaluate('window.__OHMYGAME_PLAYTEST__.snapshot()')
        def step(ms):return page.evaluate('(ms)=>{window.advanceTime(ms);return window.__OHMYGAME_PLAYTEST__.snapshot()}',ms)
        def goto(query=''):
            page.goto(args.url+query,wait_until='domcontentloaded')
            page.wait_for_function("window.__OHMYGAME_PLAYTEST__?.snapshot().mode !== 'loading' && window.__OHMYGAME_PLAYTEST__?.snapshot().zone != null",timeout=60000)
        def shot(name):page.locator('canvas#game').screenshot(path=str(args.out/(name+'.png')))
        def key(key):page.keyboard.press(key);page.wait_for_timeout(110)
        # Actual menus, browser keyboard and persistence without replay overrides.
        goto();assert snap()['mode']=='title';shot('title')
        for k,mode in [('o','options'),('i','archive'),('r','timeline'),('e','forge'),('g','faces')]:
            key(k);assert snap()['mode']==mode,(k,snap()['mode']);shot(mode)
            if mode=='timeline':
                key('x');assert snap()['source'];page.screenshot(path=str(args.out/'timeline-source.png'));key('x');assert not snap()['source']
            key('Escape');assert snap()['mode']=='title'
        key('Enter');page.wait_for_timeout(500);shot('opening');key('c');page.wait_for_timeout(350)
        assert snap()['mode']=='play';shot('gameplay')
        page.keyboard.down('ArrowRight');page.keyboard.down('KeyD');step(400)
        start=snap()['player']['x'];page.keyboard.up('ArrowRight');step(500);end=snap()['player']['x'];page.keyboard.up('KeyD');step(300)
        assert end-start>40,('overlapping keyboard aliases',start,end)
        x=snap()['player']['x'];page.keyboard.down('Control');page.keyboard.down('KeyD');step(400);page.keyboard.up('KeyD');page.keyboard.up('Control');x2=snap()['player']['x']
        assert abs(x2-x)<2,('browser shortcut moved character',x,x2)
        key('Escape');assert snap()['mode']=='pause';shot('pause');saved=page.evaluate("JSON.parse(localStorage.getItem('quisqueya.origen.v1'))")
        assert saved['zone']==0 and saved['version']==1
        goto();assert snap()['saved']['zone']==0;key('Enter');assert snap()['mode']=='play'
        key('l');assert snap()['lang']==1;key('l');assert snap()['lang']==0
        print('Menus, dual-key input, browser shortcut, pause and save/reload passed',flush=True)
        # Complete the real app campaign, starting at area 1, advancing via the
        # game's own transitions. The dev manual flag only drives the clock.
        goto('?area=1&replay&manual&route='+args.route)
        rows=[]
        for i in range(30):
            state=snap();assert state['zone']==i and state['mode']=='play',(i,state['zone'],state['mode'])
            shot(f'area-{i+1:02d}-start');n=0;encounter=False
            while n<190 and state['mode']=='play' and state['zone']==i:
                state=step(1000);n+=1
                if not encounter and (state.get('boss') or (state.get('guardian') and state['guardian']['state']!='free') or state.get('scales')):
                    shot(f'area-{i+1:02d}-encounter');encounter=True
                if n==15:shot(f'area-{i+1:02d}-mid')
            assert state['goals']==63 and state['archive']&(1<<i) and state['checkpoint'],(i,state['goals'],state['archive'],state['checkpoint'])
            assert state['mode'] in ('transition','arrival','ending'),(i,state['mode'])
            shot(f'area-{i+1:02d}-end')
            rows.append({'area':i+1,'mode':state['mode'],'goals':state['goals'],'archive':state['archive'],'health':state['health'],'simulatedSeconds':n,'timing':state['timing']})
            print('Area',i+1,state['mode'],state['goals'],'archive',state['archive'],flush=True)
            (args.out/'campaign.json').write_text(json.dumps({'route':args.route,'areas':rows,'errors':errs},indent=2)+'\n')
            if i==29:break
            # Skip cinematics using the same C input; chapter cards use Enter.
            if state['mode']=='transition' and not state['narration']['reel']:
                state=step(2150)
            else:
                step(350);page.keyboard.down('KeyC');state=step(100);page.keyboard.up('KeyC')
            if state['mode']=='chapter':
                step(300);page.keyboard.down('Enter');state=step(100);page.keyboard.up('Enter')
            assert state['zone']==i+1 and state['mode']=='play',(i,state['zone'],state['mode'])
        assert state['mode']=='ending' and state['archive']==(1<<30)-1 and state['saved']['done']
        assert not errs,errs
        print('All 30 areas, all 180 objectives, ending and browser checks passed.',flush=True)
        browser.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:5173/')
    parser.add_argument('--chromium',default=None)
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--route',choices=['boat','ridge'],default='boat')
    run(parser.parse_args())
