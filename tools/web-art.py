"""Rebuild the shipped WebP art from the PNG masters in public/assets.

Backdrops are drawn 384 px tall on a 640 x 384 canvas, so they are pre-scaled
to that height. Sheets read by source-pixel crop or colour key stay full size.
Both use lossless WebP, so every drawn pixel matches the PNG path.
Run: python3 tools/web-art.py
"""
import os, sys
from io import BytesIO
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
BACKDROPS = 'batey colonia patria mill tower llegada isla-cave isla-mangle isla-storm origen'.split()
SHEETS = 'terrain ledges yai yucayeque vortice yai-poses armas balanza cornisas destellos era-icons generaciones museo objetos pasos vecinos vestuario'.split()

for name in (SHEETS if '--sprites' in sys.argv else BACKDROPS + SHEETS):
    src = os.path.join(ROOT, name + '.png')
    image = Image.open(src).convert('RGB' if name in BACKDROPS else 'RGBA')
    if name in BACKDROPS and image.height > 384:
        image = image.resize((round(image.width * 384 / image.height), 384), Image.LANCZOS)
    out = os.path.join(ROOT, name + '.webp')
    def matches(data):
        decoded = Image.open(BytesIO(data)).convert(image.mode)
        return decoded.size == image.size and decoded.tobytes() == image.tobytes()

    if '--check' in sys.argv:
        with open(out, 'rb') as existing:
            if not matches(existing.read()):
                raise ValueError(f'{name}: pixel mismatch')
    else:
        buf = BytesIO()
        image.save(buf, 'WEBP', lossless=True, exact=True, method=6, quality=100)
        data = buf.getvalue()
        if not matches(data):
            raise ValueError(f'{name}: pixel mismatch')
        if os.path.exists(out) and os.path.getsize(out) <= len(data):
            with open(out, 'rb') as existing:
                if matches(existing.read()):
                    continue
        with open(out, 'wb') as target:
            target.write(data)
    print(f'{name:12s} {image.size} {os.path.getsize(src)//1024:5d} KB -> {os.path.getsize(out)//1024:5d} KB')
