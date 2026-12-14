"""Local Mac audition desk. Candidate files never replace the game's clips."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import queue

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'voice-masters' / 'audition'
MODEL = Path(os.environ.get('KOKORO_DIR', Path.home() / '.cache/kokoro-onnx'))
VOICES = {'es': ['em_alex','ef_dora','em_santa','Paulina'],
          'en': ['am_michael','af_heart','am_fenrir','af_bella','am_echo','af_sky','am_onyx','Samantha']}
RATES = {'Natural':1, 'Íntima':.93, 'Urgente':1.08, 'Solemne':.9}

def synthesize(take):
    key = hashlib.sha256(json.dumps(take,sort_keys=True).encode()).hexdigest()
    CACHE.mkdir(exist_ok=True, parents=True)
    out = CACHE / (key+'.wav')
    if out.exists():
        return out
    voice = take['voice']
    speed = take['speed']*RATES[take['direction']]
    with tempfile.TemporaryDirectory() as work:
        raw = Path(work)/'raw.wav'
        if voice in ('Paulina','Samantha'):
            raw = raw.with_suffix('.aiff')
            subprocess.run(['say','-v',voice,'-r',str(round(speed*170)),'-o',raw],input=take['text'],text=True,check=True)
        else:
            jobs = [dict(text=take['text'],speed=speed,voice=voice,out=str(raw),
                         lang='es' if take['lang']=='es' else 'en-us')]
            subprocess.run([sys.executable,ROOT/'tools/voces.py',MODEL],input=json.dumps(jobs),text=True,check=True)
        tmp = out.with_suffix('.part.wav')
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',raw,'-af','loudnorm=I=-16:TP=-1.5:LRA=9',
                        '-ar','24000','-ac','1',tmp],check=True)
        tmp.replace(out)
    return out

def studio():
    import tkinter as tk
    from tkinter import ttk
    registry = json.loads((ROOT/'VOICE_REGISTRY.json').read_text())['profiles']
    assets = json.loads((ROOT/'AUDIO_ASSET_MANIFEST.json').read_text())
    scripts = json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {jobs} from './tools/voice-jobs.mjs'; console.log(JSON.stringify(Object.fromEntries(jobs.map(j=>[j.file,j.text]))))"],cwd=ROOT))
    win = tk.Tk()
    win.title('Quisqueya · Audición local')
    root = ttk.Frame(win,padding=18)
    root.pack(fill='both',expand=True)
    def combo(label,values):
        ttk.Label(root,text=label).pack(anchor='w')
        field = ttk.Combobox(root,values=list(values),state='readonly',width=60)
        field.pack(fill='x',pady=(2,9))
        if values: field.current(0)
        return field
    role = combo('Personaje',registry)
    lang = combo('Idioma',['es','en'])
    line = combo('Toma en juego',[])
    voice = combo('Candidata · Paulina y Samantha usan la voz del sistema',[])
    direction = combo('Ritmo de interpretación',RATES)
    speed = tk.DoubleVar(value=1)
    tk.Scale(root,from_=.8,to=1.2,resolution=.02,orient='horizontal',variable=speed,label='Velocidad').pack(fill='x')
    script = tk.Text(root,height=5,width=65,wrap='word')
    script.pack(fill='both',expand=True)
    def fill(event=None):
        script.delete('1.0','end')
        script.insert('end',scripts[line.get()])
    def load(event=None):
        profile = registry[role.get()][lang.get()]
        voice['values']=VOICES[lang.get()]
        voice.set(profile['voice'])
        speed.set(profile['speed'])
        line['values']=[f for f,v in assets.items() if v['who']==role.get() and f.startswith('public/voz/'+lang.get()+'/')]
        line.current(0)
        fill()
    for widget in [role,lang]: widget.bind('<<ComboboxSelected>>',load)
    line.bind('<<ComboboxSelected>>',fill)
    load()
    status = tk.StringVar(value='Las pruebas quedan fuera de la exportación.')
    takes = {}
    results = queue.Queue()
    player = None
    def stop():
        if player and player.poll() is None: player.terminate()
    def listen(path):
        nonlocal player
        stop()
        player = subprocess.Popen(['afplay',str(path)])
    def generate(slot):
        take = dict(character=role.get(),lang=lang.get(),source=line.get(),voice=voice.get(),
                    speed=speed.get(),direction=direction.get(),text=script.get('1.0','end').strip())
        if not take['text']: return
        def worker():
            try: results.put((synthesize(take),None))
            except Exception as error: results.put((None,str(error)))
        def check():
            if results.empty():
                win.after(100,check)
                return
            path,error = results.get()
            for button in buttons: button.configure(state='normal')
            if error:
                status.set(error)
                return
            takes[slot]=(take,path)
            status.set(slot+' · '+take['character']+' · '+take['voice'])
        for button in buttons: button.configure(state='disabled')
        status.set('Generando '+slot+'…')
        threading.Thread(target=worker,daemon=True).start()
        check()
    def judge(slot,verdict):
        if slot not in takes: return
        take,path=takes[slot]
        with (CACHE/'reviews.jsonl').open('a') as f:
            print(json.dumps(dict(take,file=path.name,verdict=verdict),ensure_ascii=False),file=f)
        status.set(verdict+' · '+take['voice']+' · '+take['character'])
    buttons=[]
    for slot in ['A','B']:
        row=ttk.Frame(root)
        row.pack(pady=4)
        btn=ttk.Button(row,text='Generar '+slot,command=lambda s=slot:generate(s))
        btn.pack(side='left')
        buttons.append(btn)
        ttk.Button(row,text='Escuchar '+slot,command=lambda s=slot:s in takes and listen(takes[s][1])).pack(side='left')
        for verdict in ['Aprobar','Rechazar']:
            ttk.Button(row,text=verdict,command=lambda s=slot,v=verdict:judge(s,v)).pack(side='left')
    ttk.Button(root,text='Escuchar versión del juego',command=lambda:listen(ROOT/line.get())).pack()
    ttk.Button(root,text='Detener',command=stop).pack()
    ttk.Label(root,textvariable=status,wraplength=490).pack(pady=4)
    win.protocol('WM_DELETE_WINDOW',lambda:(stop(),win.destroy()))
    win.mainloop()

if __name__=='__main__':
    studio()
