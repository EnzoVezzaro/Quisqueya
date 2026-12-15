"""Checks that no clip misgenders its speaker.

Measures the median pitch (F0) of every clip in AUDIO_ASSET_MANIFEST.json and
compares it with the gender of the voice profile in VOICE_REGISTRY.json:
women at or above 175 Hz (170 Hz for elders), men at or below 150 Hz.
Needs numpy and FFmpeg. Run: python3 -I tools/voz-genero.py
Exit code 1 lists the clips to review.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 16000


def pitch(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    n, hop, lo, hi = int(.04 * RATE), int(.01 * RATE), RATE // 400, RATE // 70
    found = []
    for start in range(0, len(x) - n, hop):
        frame = x[start:start + n] - x[start:start + n].mean()
        if np.sqrt((frame ** 2).mean()) < .02:
            continue
        ac = np.correlate(frame, frame, 'full')[n - 1:]
        ac /= ac[0] + 1e-9
        lag = lo + int(np.argmax(ac[lo:hi]))
        if ac[lag] > .55:
            found.append(RATE / lag)
    return float(np.median(found)) if found else 0.0


def main():
    profiles = json.loads((ROOT / 'VOICE_REGISTRY.json').read_text())['profiles']
    clips = json.loads((ROOT / 'AUDIO_ASSET_MANIFEST.json').read_text())
    wrong = []
    for file, record in sorted(clips.items()):
        cast = record.get('cast') or record['who']
        gender = profiles[cast]['gender']
        hz = pitch(ROOT / file)
        floor = 170 if cast.endswith('.mayor') or cast == 'abuela' else 175
        if (gender == 'f' and hz < floor) or (gender == 'm' and hz > 150):
            wrong.append(f'{hz:5.0f} Hz  {gender}  {cast:13s} {file}')
    print(len(clips), 'clips;', len(wrong), 'to review')
    for row in wrong:
        print(row)
    return 1 if wrong else 0


if __name__ == '__main__':
    sys.exit(main())
