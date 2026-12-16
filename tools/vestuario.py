"""Draw a garment into a hero's own frames, by hand, frame by frame.

python3 tools/vestuario.py preview   -> /tmp/vestuario.png (zoomed, before/after)
python3 tools/vestuario.py build     -> public/assets/vestuario.png + src/vestuarioAtlas.js

Each frame has a hand-written spec: on each row, where the garment's back and
front edges fall (key rows, interpolated between), and rectangles holding the
arms that pass in front of it. The garment is its own piece: it may reach past
the body (a hem that flares with the stride), has an outline where it ends,
light on the chest side, shadow on the back, a stitched front edge and a hem,
and keeps the folds of the cloth under it. Arms are drawn back on top.
"""
import sys
import numpy as np
from PIL import Image

SRC = 'public/assets/generaciones.png'
CELL_W, CELL_H = 64, 52


def frames_of(hero):
    """The hero's 11 cells: idle, run 1-4, jump, two casts, dash, fall, climb."""
    return [hero * 8 + c for c in range(8)] + [18 * 8 + (hero - 1) * 3 + k for k in range(3)]


def cell(sheet, i):
    x, y = i % 8 * CELL_W, i // 8 * CELL_H
    return sheet[y:y + CELL_H, x:x + CELL_W].copy()


def lum(p):
    return .3 * p[..., 0] + .59 * p[..., 1] + .11 * p[..., 2]


def skin(p):
    r, g, b = (p[..., k].astype(int) for k in range(3))
    return (r >= 110) & (g >= 60) & (b <= 125) & (r - g >= 35) & (g - b >= 25)


def edges(keys, y):
    """Interpolate [back, front] at row y from key rows {y: (back, front)}."""
    ys = sorted(keys)
    if y < ys[0] or y > ys[-1]:
        return None
    for a, b in zip(ys, ys[1:]):
        if a <= y <= b:
            u = (y - a) / (b - a) if b > a else 0
            return (round(keys[a][0] + (keys[b][0] - keys[a][0]) * u),
                    round(keys[a][1] + (keys[b][1] - keys[a][1]) * u))
    return keys[ys[-1]]


def hexc(s):
    return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)] + [255], dtype=np.uint8)


LEATHER = {
    'line': hexc('#2a160b'), 'dark': hexc('#5e3318'), 'mid': hexc('#8e5629'),
    'light': hexc('#b97a43'), 'shine': hexc('#dba06a'), 'stitch': hexc('#efc48c'),
}


def red(p):
    r, g, b = (p[..., k].astype(int) for k in range(3))
    return (r > 150) & (r - g > 70) & (g < 120)


def dress(px, spec, pal):
    """Paint the garment described by spec into one 64 x 52 cell (facing right)."""
    out = px.copy()
    solid = px[..., 3] > 40
    keys, waist, top = spec['rows'], spec['waist'], spec['top']
    keep = np.zeros(solid.shape, bool)
    for x0, y0, x1, y1 in spec.get('arms', []):
        keep[y0:y1 + 1, x0:x1 + 1] = solid[y0:y1 + 1, x0:x1 + 1]
    # The sash is tied over the coat: it stays on top.
    sash = red(px) & solid
    rows = np.arange(CELL_H)[:, None]
    if spec.get('sash', True):
        keep |= sash & (rows >= waist - 6) & (rows <= waist + 10)
    region = np.zeros(solid.shape, bool)
    span = {}
    for y in range(CELL_H):
        e = edges(keys, y)
        if not e:
            continue
        back, front = e
        # Round shoulders: the collar sits at the back of the neck and the
        # armhole opens towards the chest over the first rows.
        d = y - top
        if d < 3:
            front = min(front, back + (2, 4, 6)[d])
            back += (1, 0, 0)[d]
        span[y] = (back, front)
        for x in range(back, front + 1):
            if solid[y, x] or y >= waist:
                region[y, x] = True
    region &= ~keep
    hem = max(span)
    for y, x in zip(*np.nonzero(region)):
        back, front = span[y]
        t = (x - back) / max(1, front - back)
        k = 'dark' if t < .28 else 'light' if t > .78 else 'mid'
        if y > waist and y < hem:
            # One crease from the waist to the hem, leaning with the stride.
            u = (y - waist) / max(1, hem - waist)
            crease = round(back + (front - back) * (.5 - .12 * u * spec.get('lean', 0)))
            if x == crease:
                k = 'dark'
            elif x == crease + 1:
                k = 'light'
        if x == front and top + 2 <= y <= top + 7:
            k = 'shine'
        elif x == front - 1 and y > top + 2 and y % 2 == 0:
            k = 'stitch'
        if y == hem:
            k = 'dark'
        out[y, x] = pal[k]
    # Outline wherever the garment meets the air or the cloth beside it.
    for y, x in zip(*np.nonzero(region)):
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < CELL_H and 0 <= xx < CELL_W and not region[yy, xx] and not keep[yy, xx]:
                if not solid[yy, xx] or dx == -1 or dy == 1:
                    out[yy, xx] = pal['line']
    for x in range(CELL_W):
        if region[hem, x] and (x + spec.get('phase', 0)) % 3 == 0:
            out[hem, x] = pal['line']
    return out


# Solange (hero 6): sleeveless, knee-length frontier leather coat. Rows are
# {y: (back x, front x)}; arms are [x0, y0, x1, y1] rectangles kept on top.
CUERA_SOLANGE = [
    # 0 idle
    {'top': 14, 'waist': 26, 'rows': {14: (27, 33), 17: (26, 34), 22: (26, 34), 26: (26, 34), 31: (25, 35), 37: (25, 36)},
     'arms': [(23, 19, 27, 31), (37, 17, 41, 31)]},
    # 1 run, stride open
    {'top': 16, 'waist': 26, 'rows': {16: (30, 35), 19: (28, 36), 23: (28, 35), 27: (27, 36), 32: (25, 38), 36: (22, 39)},
     'arms': [(21, 18, 28, 28), (40, 16, 47, 24)], 'phase': 1, 'lean': 1},
    # 2 run, passing
    {'top': 16, 'waist': 27, 'rows': {16: (29, 33), 19: (27, 35), 23: (27, 34), 27: (26, 35), 32: (26, 37), 37: (25, 37)},
     'arms': [(32, 19, 41, 25)], 'phase': 2},
    # 3 run, stride open
    {'top': 15, 'waist': 27, 'rows': {15: (31, 36), 18: (28, 38), 23: (29, 37), 27: (27, 37), 32: (25, 41), 37: (22, 43)},
     'arms': [(20, 19, 27, 27), (41, 15, 50, 24)], 'lean': 1},
    # 4 run, passing
    {'top': 16, 'waist': 27, 'rows': {16: (32, 36), 19: (30, 38), 23: (30, 37), 27: (28, 38), 32: (25, 39), 37: (24, 40)},
     'arms': [(33, 19, 44, 25)], 'phase': 1},    # 5 jump: back arm trails, front knee raised in front of the coat
    {'top': 16, 'waist': 26, 'rows': {16: (29, 34), 18: (26, 36), 22: (26, 37), 26: (25, 38), 31: (21, 40), 37: (18, 39)},
     'arms': [(17, 17, 26, 27), (37, 16, 45, 24), (34, 29, 43, 39)], 'lean': 1},
    # 6 cast, crouched
    {'top': 17, 'waist': 29, 'rows': {17: (30, 35), 19: (28, 39), 23: (28, 39), 28: (28, 40), 33: (25, 42), 38: (21, 43)},
     'arms': [(24, 20, 32, 29), (42, 22, 54, 28)], 'lean': 1},
    # 7 cast, arm thrust forward
    {'top': 18, 'waist': 29, 'rows': {18: (33, 40), 20: (32, 42), 24: (30, 41), 29: (28, 41), 34: (24, 43), 39: (20, 44)},
     'arms': [(44, 15, 63, 23)], 'lean': 1},
    # 8 dash: leaning forward, coat streaming back
    {'top': 25, 'waist': 33, 'rows': {25: (31, 37), 27: (30, 40), 30: (31, 40), 33: (27, 41), 37: (20, 42), 41: (16, 40)},
     'arms': [(20, 25, 30, 30), (40, 19, 46, 25)], 'lean': 1, 'phase': 2},
    # 9 fall: the hem lifts
    {'top': 22, 'waist': 32, 'rows': {22: (34, 39), 24: (32, 41), 28: (31, 41), 32: (28, 40), 36: (23, 43), 39: (24, 42)},
     'arms': [(18, 21, 32, 28), (40, 26, 51, 32)]},
    # 10 climb: one arm up, the other across the chest, a knee raised
    {'top': 14, 'waist': 25, 'rows': {14: (28, 33), 16: (26, 35), 20: (24, 35), 25: (23, 34), 30: (22, 36), 36: (20, 38)},
     'arms': [(26, 19, 34, 23), (36, 1, 47, 14), (36, 23, 44, 37)]},
]


# Each drawn set: (hero, armour index in src/equipo.js, specs, palette).
SETS = {'cuera-solange': (6, 2, CUERA_SOLANGE, LEATHER)}


def specs_for(name):
    hero, _, specs, pal = SETS[name]
    return hero, specs, pal


def build():
    """One row of 11 dressed cells per set, and the index the game reads."""
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    names = list(SETS)
    out = np.zeros((CELL_H * len(names), CELL_W * 11, 4), np.uint8)
    index = []
    for row, name in enumerate(names):
        hero, armour, specs, pal = SETS[name]
        assert len(specs) == 11, name
        for n, (i, spec) in enumerate(zip(frames_of(hero), specs)):
            out[row * CELL_H:(row + 1) * CELL_H, n * CELL_W:(n + 1) * CELL_W] = dress(cell(sheet, i), spec, pal)
        index.append(f"'{hero}:{armour}':{row}")
    Image.fromarray(out, 'RGBA').save('public/assets/vestuario.png', optimize=True)
    with open('src/vestuarioAtlas.js', 'w') as f:
        f.write('// Generated by tools/vestuario.py: hand-drawn outfit frames.\n')
        f.write('// "hero:armour" -> row in public/assets/vestuario.png; each row holds\n')
        f.write('// that hero\'s 11 cells (idle, run 1-4, jump, two casts, dash, fall, climb).\n')
        f.write('export const dressedRows={' + ','.join(index) + '};\n')
    print(out.shape, index)


def preview(name='cuera-solange', scale=8):
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    hero, specs, pal = specs_for(name)
    cells = frames_of(hero)[:len(specs)]
    tiles = []
    for i, spec in zip(cells, specs):
        px = cell(sheet, i)
        for img in (px, dress(px, spec, pal)):
            bg = np.zeros_like(img); bg[...] = (74, 92, 70, 255)
            a = img[..., 3:4] / 255
            bg[..., :3] = (img[..., :3] * a + bg[..., :3] * (1 - a)).astype(np.uint8)
            tiles.append(Image.fromarray(bg[:, 8:56]).resize((48 * scale, CELL_H * scale), Image.NEAREST))
    w = tiles[0].width
    out = Image.new('RGB', (w * len(tiles) // 2, tiles[0].height * 2), (20, 20, 26))
    for n, t in enumerate(tiles):
        out.paste(t, ((n // 2) * w, (n % 2) * t.height))
    out.save('/tmp/vestuario.png')
    print(out.size)


if __name__ == '__main__':
    if sys.argv[1:2] == ['build']:
        build()
    else:
        preview(*(sys.argv[2:3] or []))
