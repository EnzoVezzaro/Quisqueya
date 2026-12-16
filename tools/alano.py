"""Put the armored Spanish war dog (alano) into row 19 of public/assets/pasos.png.

The art comes from a generated four-pose sheet (crouch, spring, stretch, land -
the order leap() in src/estampas.js picks), cut by tools/estudio.py:

  python3 -P tools/estudio.py <flow sheet>.jpg --out DIR --cell 96x72 \\
      --height 37 --edge '#1b1025' --names a1,a2,a3,a4

The generator draws the poses at different sizes, so each pose is fitted to the
cell on its own, feet on row 49 like the rest of the cast, facing right.

Usage:
  python3 tools/alano.py --sheet SHEET.png --meta SHEET.json [--check]
  python3 tools/alano.py --sheet SHEET.png --meta SHEET.json --preview

After a real run, rebuild the shipped WebP with: python3 tools/web-art.py --sprites
"""
import sys
from pathlib import Path
from PIL import Image
from dog_frames import load_frames

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / 'public/assets/pasos.png'
ROW = 19
CELL_W, CELL_H = 64, 52
FEET = 49  # last opaque row, as the rest of the cast


def fit(frame):
    """Scale to the cell, then harden alpha like the rest of the sheet."""
    k = min((CELL_W - 2) / frame.width, (FEET + 1) / frame.height, 1.0)
    if k < 1.0:
        fw, fh = max(1, round(frame.width * k)), max(1, round(frame.height * k))
        frame = frame.resize((fw, fh), Image.LANCZOS)
        px = frame.load()
        for y in range(fh):
            for x in range(fw):
                r, g, b, a = px[x, y]
                px[x, y] = (r, g, b, 255) if a >= 128 else (0, 0, 0, 0)
    return frame


def compose(pasos, frames, row=ROW):
    for i, frame in enumerate(frames):
        art = fit(frame)
        x = i * CELL_W + (CELL_W - art.width) // 2
        y = FEET + 1 - art.height
        pasos.paste((0, 0, 0, 0), (i * CELL_W, row * CELL_H, (i + 1) * CELL_W, (row + 1) * CELL_H))
        pasos.alpha_composite(art, (x, row * CELL_H + y))


def preview(frames):
    out = Image.new('RGBA', (CELL_W * 4, CELL_H), (255, 0, 255, 255))
    compose(out, frames, row=0)
    out = out.resize((out.width * 4, out.height * 4), Image.NEAREST)
    out.save('/tmp/alano.png')
    print('/tmp/alano.png', out.size)


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--sheet' not in args or '--meta' not in args:
        raise SystemExit(__doc__)
    frames = load_frames(args[args.index('--sheet') + 1], args[args.index('--meta') + 1])
    if '--preview' in args:
        preview(frames)
    else:
        pasos = Image.open(SHEET).convert('RGBA')
        before = pasos.copy()
        compose(pasos, frames)
        if '--check' in args:
            if pasos.tobytes() != before.tobytes():
                raise SystemExit('pasos.png does not match this sheet')
            print('pasos matches')
        else:
            pasos.save(SHEET)
            print('pasos.png updated')
