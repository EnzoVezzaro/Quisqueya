"""Puts Firulay, the street dog, into the sprite atlas.

The dog art is generated as a four-pose sheet (sit, run A, run B, bark) and cut
to game scale by tools/estudio.py. This tool maps those four frames into the
dog's fixed rectangles of public/assets/atlas.png (see src/atlas.json), scaling
each pose to fit its rectangle and anchoring it at the feet, so nothing else in
the atlas or the code moves.

Every frame faces right; the renderer mirrors the sprite when the dog walks left.

Usage:
  python3 tools/perro.py --sheet SHEET.png --meta SHEET.json [--check]
  python3 tools/perro.py --preview SHEET.png --meta SHEET.json

SHEET/META are the outputs of:
  python3 -P tools/estudio.py <flow sheet>.jpg --out DIR --cell 96x72 \\
      --height 32 --names sit,run1,run2,bite
"""
import os, sys
from PIL import Image
from dog_frames import load_frames

ROOT = os.path.join(os.path.dirname(__file__), '..')
ATLAS = os.path.join(ROOT, 'public', 'assets', 'atlas.png')

# Frame rectangles from src/atlas.json (x, y, w, h), in pose order.
FRAMES = [
    ('dog_sit', 46, 354, 30, 31),
    ('dog1', 78, 354, 40, 30),
    ('dog2', 120, 354, 42, 29),
    ('dog_bite', 0, 354, 44, 35),
]


def fit(frame, w, h):
    """Scale to fit the rectangle, then harden alpha like the rest of the cast."""
    sw, sh = frame.size
    k = min(w / sw, h / sh, 1.0)
    if k < 1.0:
        frame = frame.resize((max(1, round(sw * k)), max(1, round(sh * k))), Image.LANCZOS)
        pixels = frame.load()
        for y in range(frame.height):
            for x in range(frame.width):
                r, g, b, a = pixels[x, y]
                pixels[x, y] = (r, g, b, 255) if a >= 128 else (0, 0, 0, 0)
    return frame


def place(atlas, frames):
    for (name, x, y, w, h), frame in zip(FRAMES, frames):
        art = fit(frame, w, h)
        atlas.paste((0, 0, 0, 0), (x, y, x + w, y + h))
        # Feet on the bottom row, centred horizontally.
        px = x + (w - art.width) // 2
        py = y + h - art.height
        atlas.alpha_composite(art, (px, py))


def preview(frames):
    pad = 4
    W = sum(w + pad for _, _, _, w, _ in FRAMES) + pad
    H = max(h for _, _, _, _, h in FRAMES) + 2 * pad
    out = Image.new('RGBA', (W, H), (255, 0, 255, 255))
    x = pad
    for (name, _, _, w, h), frame in zip(FRAMES, frames):
        art = fit(frame, w, h)
        out.alpha_composite(art, (x + (w - art.width) // 2, pad + h - art.height))
        x += w + pad
    out = out.resize((out.width * 6, out.height * 6), Image.NEAREST)
    out.save('/tmp/perro-preview.png')
    print('/tmp/perro-preview.png', out.size)


if __name__ == '__main__':
    args = sys.argv[1:]
    sheet = args[args.index('--sheet') + 1] if '--sheet' in args else args[args.index('--preview') + 1]
    meta = args[args.index('--meta') + 1]
    frames = load_frames(sheet, meta)
    if '--preview' in args:
        preview(frames)
    else:
        atlas = Image.open(ATLAS).convert('RGBA')
        before = atlas.copy()
        place(atlas, frames)
        if '--check' in args:
            if atlas.tobytes() != before.tobytes():
                raise SystemExit('atlas.png does not match this sheet')
            print('atlas matches')
        else:
            atlas.save(ATLAS)
            print('atlas.png updated')
