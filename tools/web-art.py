"""Rebuild the shipped WebP art from the PNG masters in public/assets.

Backdrops are drawn 384 px tall on a 640 x 384 canvas, so they are pre-scaled
to that height. Sheets read by source-pixel crop or colour key stay full size.
Both use lossless WebP, so every drawn pixel matches the PNG path.
Run: python3 tools/web-art.py
"""
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
BACKDROPS = 'batey colonia patria mill tower llegada isla-cave isla-mangle isla-storm origen'.split()
SHEETS = 'terrain ledges yai yucayeque vortice'.split()

for name in BACKDROPS + SHEETS:
    src = os.path.join(ROOT, name + '.png')
    image = Image.open(src).convert('RGB')
    if name in BACKDROPS and image.height > 384:
        image = image.resize((round(image.width * 384 / image.height), 384), Image.LANCZOS)
    out = os.path.join(ROOT, name + '.webp')
    image.save(out, 'WEBP', lossless=True, method=6, quality=100)
    print(f'{name:12s} {image.size} {os.path.getsize(src)//1024:5d} KB -> {os.path.getsize(out)//1024:5d} KB')
