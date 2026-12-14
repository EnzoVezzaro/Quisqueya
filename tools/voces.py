# Kokoro-82M synthesis for tools/voces.mjs. Reads a JSON job list on stdin:
# [{"out": "...wav", "text": "...", "voice": "em_alex", "lang": "es", "speed": 1}]
# and writes one WAV per job, skipping files that already exist.
# Usage: python voces.py MODEL_DIR < jobs.json
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

model_dir = sys.argv[1]
kokoro = Kokoro(os.path.join(model_dir, 'kokoro-v1.0.fp16.onnx'), os.path.join(model_dir, 'voices-v1.0.bin'))
jobs = json.load(sys.stdin)
for n, job in enumerate(jobs, 1):
    if os.path.exists(job['out']):
        continue
    voice = job['voice']
    if isinstance(voice, dict):
        if any(v < 0 for v in voice.values()) or abs(sum(voice.values()) - 1) > 1e-5:
            raise ValueError('Expected nonnegative preset weights adding up to one')
        voice = sum(kokoro.get_voice_style(k) * v for k,v in voice.items())
    audio, rate = kokoro.create(job['text'], voice=voice, speed=job.get('speed', 1.0), lang=job['lang'])
    tmp = job['out'] + '.part.wav'
    sf.write(tmp, audio, rate)
    os.replace(tmp, job['out'])
    print(f'{n}/{len(jobs)} {os.path.basename(job["out"])}', flush=True)
