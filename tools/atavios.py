"""Every outfit drawn on every hero frame it can be worn in.

python3 tools/atavios.py preview [armour] [heroes]  -> /tmp/atavios.png (bare vs dressed, zoomed)
python3 tools/atavios.py build                      -> public/assets/vestuario.png + src/vestuarioAtlas.js

Each outfit is its own painted piece over the body map of the frame
(tools/cuerpos.py: torso edges per row, waist, arms in front): its own
silhouette, materials and details, lit from the chest side like the cast,
with a dark outline where it ends. Arms in front stay on top. Nothing is a
tint of the hero's clothes. Solange's leather coat keeps its hand specs.
"""
import json
import re
import sys
import numpy as np
from PIL import Image

import importlib.util
def _load(name, path):
    s = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
V = _load('vestuario', 'tools/vestuario.py')
C = _load('cuerpos', 'tools/cuerpos.py')

SRC = 'public/assets/generaciones.png'
W, H = 64, 52
hexc = V.hexc


def ramp(*cols):
    return [hexc(c) for c in cols]


# Ramps run outline, dark, mid, light, shine.
PAL = {
    'cotton':  ramp('#3d2f22', '#a8916a', '#d1bd92', '#ece0bf', '#fbf3dc'),
    'steel':   ramp('#1b1f2a', '#4f5a68', '#8792a0', '#c3ccd6', '#f2f6fa'),
    'brass':   ramp('#3a2208', '#8a5a14', '#c58d2a', '#ecc25a', '#fff0a8'),
    'leather': ramp('#2a160b', '#5e3318', '#8e5629', '#b97a43', '#dba06a'),
    'olive':   ramp('#171a10', '#3b4526', '#56653a', '#76874f', '#9cab72'),
    'carrier': ramp('#121416', '#262b30', '#3a424a', '#55606a', '#7a8792'),
    'indigo':  ramp('#141a33', '#25386b', '#3b5596', '#6f8ac4', '#9db4e0'),
    'ochre':   ramp('#3a2208', '#8a5420', '#b97a2e', '#dca552', '#f3cf86'),
    'gold':    ramp('#4a2c0c', '#a8701f', '#e0a83a', '#fde58a', '#fffbe0'),
    'achiote': ramp('#3a0f0a', '#8e2616', '#c93b22', '#f06a3e', '#ff9a6a'),
    'jagua':   ramp('#0b0a12', '#1c1a2a', '#2c2a3e', '#3e3b55', '#55516e'),
    'shell':   ramp('#5a4a3a', '#cdbfa4', '#eee3cc', '#fbf6e8', '#ffffff'),
}


def solid_of(px):
    return px[..., 3] > 40


def lum(px):
    return .3 * px[..., 0] + .59 * px[..., 1] + .11 * px[..., 2]


def skin(px):
    r, g, b = (px[..., k].astype(int) for k in range(3))
    return (r >= 110) & (g >= 60) & (b <= 125) & (r - g >= 35) & (g - b >= 25)


def put(out, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        out[y, x] = c


def kept(px, m):
    """Arms that pass in front of the torso: their pixels stay on top."""
    solid = solid_of(px)
    keep = np.zeros(solid.shape, bool)
    for x0, y0, x1, y1 in m['arms']:
        x0, y0 = max(0, x0), max(0, y0)
        keep[y0:y1 + 1, x0:x1 + 1] = solid[y0:y1 + 1, x0:x1 + 1]
    return keep


def torso(px, m, first, last, bulk=0, below=False):
    """Garment region between crown-relative rows, inside the torso edges.
    bulk widens it past the body (padding, plates); below lets it hang past
    the body under the waist (a hem)."""
    solid = solid_of(px)
    reg = np.zeros(solid.shape, bool)
    spans = {}
    for y in range(m['top'] + first, m['top'] + last + 1):
        e = C.interp(m['rows'], y)
        if not e or not (0 <= y < H):
            continue
        back, front = e
        d = y - (m['top'] + first)
        if first == 0 and d < 2:         # round shoulders
            back += (1, 0)[d]; front -= (2, 1)[d]
        back -= bulk; front += bulk
        spans[y] = (back, front)
        for x in range(max(0, back), min(W, front + 1)):
            if solid[y, x] or (below and y > m['waist']) or (bulk and (x <= back + bulk or x >= front - bulk) and solid[y, max(0, min(W - 1, (back + front) // 2))]):
                reg[y, x] = True
    reg &= ~kept(px, m)
    return reg, spans


def shade(out, px, reg, spans, pal, folds=True):
    """Light on the chest side, shadow on the back; the cloth's own folds
    from the body under it move it one step."""
    L = lum(px)
    for y, x in zip(*np.nonzero(reg)):
        back, front = spans[y]
        t = (x - back) / max(1, front - back)
        k = 1 if t < .3 else 3 if t > .74 else 2
        if folds and solid_of(px)[y, x]:
            row = L[y, max(0, back):front + 1]
            if len(row) > 2 and L[y, x] < np.median(row) - 38:
                k = max(1, k - 1)
        out[y, x] = pal[k]


def outline(out, px, reg, keep, pal, hem_only_dark=False):
    solid = solid_of(px)
    for y, x in zip(*np.nonzero(reg)):
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and not reg[yy, xx] and not keep[yy, xx]:
                if not solid[yy, xx] or dx == -1 or dy == 1 or dx == 1:
                    out[yy, xx] = pal[0]
    # Arms in front get a line where they cross the garment.
    for y, x in zip(*np.nonzero(keep)):
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and reg[yy, xx] and not keep[yy, xx]:
                out[yy, xx] = pal[0]


def head_box(px, m):
    """Crown row, skull edges and face front, looked for above the shoulders
    and around the neck, so a raised arm is never taken for the head."""
    solid = solid_of(px) & ~arm_mask(px, m)
    e = C.interp(m['rows'], m['top']) or (28, 36)
    x0, x1 = max(0, e[0] - 5), min(W, e[1] + 6)
    rows = [y for y in range(max(0, m['top'] - 15), m['top']) if solid[y, x0:x1].any()]
    top = rows[0] if rows else max(0, m['top'] - 12)
    xs = [np.nonzero(solid[y, x0:x1])[0] + x0 for y in range(top, min(H, top + 9))]
    xs = [r for r in xs if len(r)]
    back = int(np.median([r[0] for r in xs])); front = int(np.median([r[-1] for r in xs]))
    return top, back, front


def arm_mask(px, m):
    k = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in m['arms']:
        k[max(0, y0):y1 + 1, max(0, x0):x1 + 1] = True
    return k


def hair_like(p):
    r, g, b = int(p[0]), int(p[1]), int(p[2])
    return b >= r and .3 * r + .59 * g + .11 * b < 100


def unhat(px, out, top, cx, brim, half):
    """Hats come off under a helmet: crown pixels go, and below the brim a
    hat's brim beyond the skull goes too (hair and skin stay)."""
    arms = np.zeros((H, W), bool)
    for y in range(0, brim):
        for x in range(W):
            if px[y, x, 3] > 40 and abs(x - cx) <= 12:
                out[y, x] = 0
    for y in range(brim, min(H, brim + 7)):
        for x in range(W):
            if px[y, x, 3] > 40 and abs(x - cx) > half and not hair_like(px[y, x]) and not skin(px[y:y + 1, x:x + 1])[0, 0]:
                out[y, x] = 0


# --- outfits ---------------------------------------------------------------

def escaupil(px, m, out):
    """Quilted cotton jacket to the hip, padded one pixel past the body,
    quilted in diagonal stitch lines."""
    pal = PAL['cotton']
    reg, sp = torso(px, m, 0, m['waist'] - m['top'] + 5, bulk=1)
    keep = kept(px, m)
    shade(out, px, reg, sp, pal)
    for y, x in zip(*np.nonzero(reg)):
        if (x + y) % 4 == 0 or (x - y) % 4 == 0:
            if out[y, x][0] == pal[3][0]:
                out[y, x] = pal[2]
            else:
                out[y, x] = pal[1]
    hem = max(sp)
    for x in range(W):
        if reg[hem, x]:
            out[hem, x] = pal[1]
    outline(out, px, reg, keep, pal)


def coraza(px, m, out):
    """Peascod breastplate: rounded at the neck, swelling at the chest and
    drawn in at a belt, with two lames of tassets below and a morion."""
    pal = PAL['steel']
    keep = kept(px, m)
    solid = solid_of(px)
    reg = np.zeros((H, W), bool); sp = {}
    t0, w = m['top'] + 1, m['waist']
    for y in range(t0, w + 5):
        e = C.interp(m['rows'], y)
        if not e or not 0 <= y < H:
            continue
        back, front = e
        d, up = y - t0, w - y
        if d == 0: back, front = back + 2, front - 2
        elif d == 1: back, front = back + 1, front - 1
        elif 2 <= d <= 4: front += 1                       # the peascod swell
        elif 0 < up <= 2: front -= 1                       # drawn in to the belt
        if y > w and w in sp:                              # tassets flare from the belt
            back, front = sp[w][0] - (y - w + 1) // 3, sp[w][1] + (y - w + 1) // 3
        sp[y] = (back, front)
        for x in range(max(0, back), min(W, front + 1)):
            if solid[y, x] or y > w or 2 <= d <= 4:
                reg[y, x] = True
    reg &= ~keep
    for y, x in zip(*np.nonzero(reg)):
        back, front = sp[y]
        t = (x - back) / max(1, front - back)
        k = 1 if t < .2 else 2 if t < .5 else 3 if t < .86 else 2
        if y == w: k = None
        if k is None:
            out[y, x] = PAL['leather'][2 if t > .5 else 1]
            continue
        if y > w:
            k = 1 if (y - w) % 2 == 1 and t < .5 else k
            if (y - w) in (2, 4): k = 0 if x in (back, front) else 1
        out[y, x] = pal[k]
        if t0 + 2 <= y <= t0 + 4 and abs(t - .7) < .1:
            out[y, x] = pal[4]                             # the shine on the swell
    if w in sp:
        put(out, sp[w][1] - 2, w, PAL['brass'][3])          # buckle
    for y in (t0 + 1,):
        if y in sp:
            for x in range(sp[y][0] + 1, sp[y][1]):
                if reg[y, x] and (x - sp[y][0]) % 3 == 0: out[y, x] = pal[4]   # rivets
    outline(out, px, reg, keep, pal)
    morion(px, m, out)


MORION = [
    "........oo.........",
    ".......omlo........",
    "......odmlso.......",
    ".....oodmmllo......",
    "....oddmmmmlso.....",
    "...oddmmmmmmllo....",
    "o..odmmmmmmmmllo..o",
    "mlooddmmmmmmmlllool",
    ".oddddmmmmmmmmllso.",
    "..ooooooooooooooo..",
]


def helmet(px, m, out, art, pal, below_crown):
    """Paints a side-view helmet template on the skull, the hero's hair and
    any hat above the brim taken off first. Templates face right; heroes
    facing left are not drawn here (every cell faces right)."""
    top, back, front = head_box(px, m)
    cx = (back + front) // 2 + 1
    rows = len(art)
    y0 = top + below_crown - rows + 1
    unhat(px, out, top, cx, top + 1, 6)
    key = {'o': 0, 'd': 1, 'm': 2, 'l': 3, 's': 4}
    half = len(art[0]) // 2
    for r, line in enumerate(art):
        for i, ch in enumerate(line):
            if ch in key:
                put(out, cx - half + i, y0 + r, pal[key[ch]])


def morion(px, m, out):
    """Crested morion: a half-moon comb along the top, a round skull and a
    brim that rises to points at the front and back, just above the brow."""
    pal = PAL['steel']
    top, back, front = head_box(px, m)
    cx = (back + front) / 2 + .5
    unhat(px, out, top, round(cx), top + 1, 6)
    brim = top + 4
    skull = np.zeros((H, W), bool); comb = np.zeros((H, W), bool); rim = np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            dx = x - cx
            if top - 1 <= y < brim and (dx / 6) ** 2 + ((y - brim + .5) / (brim - top + 1)) ** 2 <= 1:
                skull[y, x] = True
            if top - 4 <= y < top and abs(dx + .5) <= 3.2 - .7 * (top - 1 - y) * (y < top - 2):
                comb[y, x] = True
            if abs(dx) <= 9.6:
                lift = max(0., abs(dx) - 6.4)                   # the brim sweeps up to points
                yb = brim - round(lift * .9)
                if yb <= y <= yb + (1 if lift < 2.5 else 0):
                    rim[y, x] = True
    reg = skull | comb | rim
    for y, x in zip(*np.nonzero(reg)):
        t = (x - cx) / 7
        k = 1 if t < -.45 else 2 if t < .25 else 3
        if rim[y, x] and not skull[y, x]: k = 2 if y > brim else 3 if t > 0 else 1
        if rim[y, x] and y == brim + 1: k = 1
        out[y, x] = pal[k]
    for x in range(W):                                    # comb seam
        if comb[top - 1, x] and skull[top - 1, x]: out[top - 1, x] = pal[1]
    put(out, round(cx + 3), top + 1, pal[4]); put(out, round(cx + 3), top + 2, pal[4])
    for x in range(W):
        if reg[brim, x] and skull[brim - 1, x]: out[brim, x] = pal[3] if x > cx else pal[2]
    outline(out, px, reg, np.zeros((H, W), bool), pal)


def cuera(px, m, out):
    """Sleeveless knee-length coat of hide (Solange's design, any hero)."""
    spec = {'top': m['top'] + 0, 'waist': m['waist'], 'rows': m['rows'], 'arms': m['arms'],
            'lean': m.get('lean', 0), 'phase': m.get('phase', 0), 'sash': False}
    out[:] = V.dress(px, spec, V.LEATHER)
    belt(px, m, out)


def belt(px, m, out):
    """A plain leather belt with a brass buckle at the waist of a coat."""
    w = m['waist']
    e = C.interp(m['rows'], w)
    if not e:
        return
    keep = kept(px, m)
    for x in range(e[0], e[1] + 1):
        if out[w, x, 3] > 40 and not keep[w, x]:
            out[w, x] = PAL['leather'][1]
    put(out, e[1] - 2, w, PAL['brass'][3]); put(out, e[1] - 1, w, PAL['brass'][2])


def casco(px, m, out):
    """20th-century steel helmet: a round dome, a rim at the brow and a chinstrap."""
    pal = PAL['olive']
    top, back, front = head_box(px, m)
    cx = (back + front) // 2 + 1
    unhat(px, out, top, cx, top + 2, 7)
    reg = np.zeros((H, W), bool)
    rows = {}
    for dy, half in enumerate((3, 5, 6, 7, 7, 7, 8)):
        y = top - 2 + dy
        rows[y] = (cx - half, cx + half)
        if 0 <= y < H: reg[y, max(0, cx - half):min(W, cx + half + 1)] = True
    for y, x in zip(*np.nonzero(reg)):
        a, b = rows[y]; t = (x - a) / max(1, b - a)
        out[y, x] = pal[3] if t > .66 else pal[1] if t < .28 else pal[2]
    rim = top + 4
    for x in range(W):
        if 0 <= rim < H and reg[rim, x]: out[rim, x] = pal[1]
    if 0 <= top - 1 < H: out[top - 1, min(W - 1, cx + 3)] = pal[4]
    for y in range(rim + 1, rim + 6):            # chinstrap at the jaw
        put(out, cx + 3 + (y - rim) // 3, y, pal[1])
    outline(out, px, reg, np.zeros((H, W), bool), pal)


def chaleco(px, m, out):
    """Plate carrier: two straps over the shoulders with the neck open, front
    plate with webbing rows, three magazine pouches with flaps at the belly,
    a grab handle at the back of the collar."""
    pal = PAL['carrier']
    reg, sp = torso(px, m, 1, m['waist'] - m['top'] + 2, bulk=1)
    keep = kept(px, m)
    ys = sorted(sp)
    if not ys:
        return
    # Straps: the first rows only at the back and the chest edge.
    for y in ys[:3]:
        b, f = sp[y]
        for x in range(b + 3, f - 2):
            reg[y, x] = False
    shade(out, px, reg, sp, pal, folds=False)
    plate = ys[3:]
    for y in plate:
        b, f = sp[y]
        put(out, f - 1, y, pal[4]) if reg[y, f - 1] else None      # lit plate edge
        if (y - plate[0]) % 3 == 2:                                 # webbing
            for x in range(b + 2, f - 1):
                if reg[y, x]: out[y, x] = pal[1]
    # Pouches: three flapped boxes on the lower front.
    for y in plate[-4:]:
        b, f = sp[y]
        mid = b + (f - b) // 2
        for x in range(mid, f + 1):
            if not reg[y, x]: continue
            k = (x - mid) % 3
            if y == plate[-4]: out[y, x] = pal[4] if k != 2 else pal[0]     # flap edge
            else: out[y, x] = pal[0] if k == 2 else pal[3] if y == plate[-3] else pal[2]
    b, f = sp[ys[0]]
    put(out, b + 1, ys[0] - 1, pal[2]); put(out, b + 2, ys[0] - 1, pal[2])   # handle
    reg[max(0, ys[0] - 1), max(0, b + 1):b + 3] = True
    outline(out, px, reg, keep, pal)


def bija(px, m, out):
    """Red annatto bands on the arms and legs, black genipap dots between them
    and a genipap line across the cheek."""
    sk = skin(px) & solid_of(px)
    top = m['top']
    for y, x in zip(*np.nonzero(sk)):
        if y <= top:
            continue
        r = y % 6
        if r in (0, 1):
            out[y, x] = PAL['achiote'][2 if r == 0 else 1]
        elif r == 3 and x % 3 == 0:
            out[y, x] = PAL['jagua'][1]
    t, b, f = head_box(px, m)
    for yy in (t + 7, t + 8):                     # cheek line under the eye
        for x in range(f - 5, f - 1):
            if 0 <= yy < H and sk[yy, x]: out[yy, x] = PAL['achiote'][1] if yy == t + 7 else PAL['jagua'][1]


def guanin(px, m, out):
    """A gold-copper disk on the chest, hung from a cotton cord."""
    keep = kept(px, m)
    e = C.interp(m['rows'], m['top'] + 3) or C.interp(m['rows'], min(m['rows']))
    cx = round(e[0] + (e[1] - e[0]) * .66); cy = m['top'] + 4
    for y in range(cy - 3, cy):
        put(out, cx - (cy - y), y, PAL['shell'][1])
        put(out, cx + (cy - y) - 1, y, PAL['shell'][1])
    disk = [(dx, dy) for dy in range(-2, 3) for dx in range(-2, 3) if dx * dx + dy * dy <= 5]
    for dx, dy in disk:
        x, y = cx + dx, cy + 1 + dy
        if 0 <= y < H and 0 <= x < W and not keep[y, x]:
            k = 4 if (dx, dy) == (1, -1) else 3 if dx + dy < 0 else 2 if dx + dy < 2 else 1
            out[y, x] = PAL['gold'][k]
    for dx, dy in disk:
        for ex, ey in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (dx + ex, dy + ey) not in disk:
                x, y = cx + dx + ex, cy + 1 + dy + ey
                if 0 <= y < H and 0 <= x < W and not keep[y, x]: out[y, x] = PAL['gold'][0]


def cemi(px, m, out):
    """Cotton belt of white shell beads with a carved cemí face at the front."""
    pal = PAL['shell']
    w = m['waist']
    keep = kept(px, m)
    solid = solid_of(px)
    reg = np.zeros((H, W), bool)
    for y in (w, w + 1):
        e = C.interp(m['rows'], y)
        if e:
            for x in range(e[0], e[1] + 1):
                if solid[y, x] and not keep[y, x]: reg[y, x] = True
    for y, x in zip(*np.nonzero(reg)):
        out[y, x] = pal[3] if (x + (y == w)) % 2 else pal[1]
    e = C.interp(m['rows'], w)
    if e:
        fx = e[1] - 2                                       # the cemí: eyes and mouth on a stone plaque
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1, 2):
                y, x = w + dy, fx + dx
                if 0 <= y < H and solid[y, x] and not keep[y, x]:
                    out[y, x] = PAL['shell'][1]
        for x, y in ((fx - 1, w), (fx + 1, w), (fx, w + 1)):
            if solid[y, x] and not keep[y, x]: out[y, x] = PAL['jagua'][0]
        reg[w - 1:w + 3, fx - 1:fx + 2] |= solid[w - 1:w + 3, fx - 1:fx + 2] & ~keep[w - 1:w + 3, fx - 1:fx + 2]
    outline(out, px, reg, keep, PAL['leather'])


def penacho(px, m, out):
    """Parrot and macaw feathers set in a cotton band and swept back from the
    crown; cotton ligas bound under the knees."""
    top, back, front = head_box(px, m)
    band = top + 2
    for x in range(back + 1, front):                       # the head band
        if out[band, x, 3] > 40 and not skin(px[band:band + 1, x:x + 1])[0, 0]:
            out[band, x] = PAL['shell'][2]
    root = back + 3
    feathers = [(PAL['achiote'], 0, 7), (PAL['gold'], 2, 6), (PAL['indigo'], -2, 6), (PAL['olive'], 4, 4)]
    for pal, off, length in feathers:
        for k in range(length):
            x = root + off - round(k * .55)
            y = band - 1 - k
            if y < 0:
                break
            put(out, x, y, pal[4] if k == length - 1 else pal[3] if k % 2 else pal[2])
            put(out, x + 1, y, pal[0])
        put(out, root + off, band, pal[1])
    # Ligas: a band hugging each bare leg just under the skirt or knee.
    sk = skin(px) & solid_of(px)
    knee = m['waist'] + round((49 - m['waist']) * .55)
    for x in range(W):
        ys = [y for y in range(knee, min(H, knee + 9)) if sk[y, x]]
        if ys:
            y = ys[0]
            put(out, x, y, PAL['shell'][3]); put(out, x, y + 1, PAL['shell'][1])


def amuletos_camisa(px, m, out):
    """War shirt of undyed cotton with leather amulet packets sewn on in
    staggered rows, hanging to the hip."""
    pal = PAL['cotton']
    reg, sp = torso(px, m, 0, m['waist'] - m['top'] + 4, bulk=0, below=True)
    keep = kept(px, m)
    shade(out, px, reg, sp, pal)
    lp = PAL['leather']
    for y, x in zip(*np.nonzero(reg)):
        b, f = sp[y]
        row = (y - m['top'] - 2) // 4
        if (y - m['top'] - 2) % 4 in (0, 1) and (x - b - 1 + 2 * (row % 2)) % 4 in (0, 1) and b < x < f:
            top_px = (y - m['top'] - 2) % 4 == 0
            out[y, x] = lp[3 if top_px and (x - b) % 4 else 2] if top_px else lp[1]
    hem = max(sp)
    for x in range(W):
        if reg[hem, x]: out[hem, x] = pal[1]
    outline(out, px, reg, keep, PAL['leather'])


def amuletos(px, m, out):
    """Two leather mandinga pouches: one at the chest on a cord, one at the hip."""
    keep = kept(px, m)
    pal = PAL['leather']
    e = C.interp(m['rows'], m['top'] + 3) or C.interp(m['rows'], min(m['rows']))
    for cx, cy, cord in ((round(e[0] + (e[1] - e[0]) * .7), m['top'] + 4, True),
                         (None, m['waist'] + 2, False)):
        if cx is None:
            f = C.interp(m['rows'], m['waist']) or e
            cx = f[1] - 1
        if cord:
            for y in range(cy - 3, cy):
                put(out, cx - (cy - y) + 1, y, pal[1])
        for dy in range(4):
            for dx in range(3):
                x, y = cx + dx - 1, cy + dy
                if 0 <= y < H and 0 <= x < W and not keep[y, x]:
                    out[y, x] = pal[0] if dx in (0, 2) and dy == 3 or dy == 3 else pal[3] if dx == 2 and dy < 2 else pal[2]
        put(out, cx, cy, PAL['gold'][3])


def cauris(px, m, out):
    """A cowrie-shell bandolier from the back shoulder across to the front hip."""
    keep = kept(px, m)
    ys = [y for y in range(m['top'] + 1, m['waist'] + 3) if C.interp(m['rows'], y)]
    if not ys:
        return
    n = len(ys)
    for k, y in enumerate(ys):
        b, f = C.interp(m['rows'], y)
        x = round(b + 1 + (f - b - 2) * k / max(1, n - 1))
        for dx in (0, 1, 2):
            if 0 <= y < H and 0 <= x + dx < W and not keep[y, x + dx]:
                out[y, x + dx] = PAL['leather'][0] if dx == 0 else (PAL['shell'][3] if (k + dx) % 2 else PAL['leather'][2])


PAINT = {0: escaupil, 1: coraza, 2: cuera, 3: casco, 4: chaleco, 5: bija, 6: guanin,
         7: cemi, 8: penacho, 9: amuletos_camisa, 10: amuletos, 11: cauris}


def zones():
    """(first, last) zone of each outfit, read from src/equipo.js."""
    text = open('src/equipo.js').read()
    block = text[text.index('export const armors'):text.index('];', text.index('export const armors'))]
    return [tuple(map(int, r)) for r in re.findall(r"\['[^']*','[^']*',(\d+),(\d+),", block)]


def generations():
    text = open('src/generaciones.js').read()
    return list(map(int, re.search(r'generations\s*=\s*\[([^\]]*)\]', text).group(1).split(',')))


def combos():
    gen = generations()
    out = []
    for a, (z0, z1) in enumerate(zones()):
        for h in sorted({gen[z] for z in range(z0, z1 + 1)}):
            if h > 0:
                out.append((h, a))
    return out


def despeck(c):
    """Bits left alone by a hat taken off or a brim tip: groups of under three
    pixels touching nothing else are dropped."""
    a = c[..., 3] > 40
    seen = np.zeros_like(a)
    for y, x in zip(*np.nonzero(a)):
        if seen[y, x]:
            continue
        group, stack = [], [(y, x)]
        seen[y, x] = True
        while stack:
            cy, cx = stack.pop(); group.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = cy + dy, cx + dx
                    if 0 <= yy < H and 0 <= xx < W and a[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True; stack.append((yy, xx))
        if len(group) < 3:
            for gy, gx in group:
                c[gy, gx] = 0
    return c


def dressed(sheet, maps, hero, armour):
    cells = []
    for n, i in enumerate(C.frames_of(hero)):
        px = C.cell(sheet, i).copy()
        m = maps[f'{hero}:{n}']
        if armour == 2 and hero == 6:
            out = V.dress(px, V.CUERA_SOLANGE[n], V.LEATHER)
        else:
            out = px.copy(); PAINT[armour](px, m, out)
        cells.append(despeck(out))
    return cells


def build():
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    maps = C.load()
    rows = combos()
    out = np.zeros((H * len(rows), W * 11, 4), np.uint8)
    index = []
    for r, (h, a) in enumerate(rows):
        for n, c in enumerate(dressed(sheet, maps, h, a)):
            out[r * H:(r + 1) * H, n * W:(n + 1) * W] = c
        index.append(f"'{h}:{a}':{r}")
    Image.fromarray(out, 'RGBA').save('public/assets/vestuario.png', optimize=True)
    with open('src/vestuarioAtlas.js', 'w') as f:
        f.write('// Generated by tools/atavios.py: every outfit drawn on the frames of\n')
        f.write('// every hero who can wear it. "hero:armour" -> row in vestuario.png;\n')
        f.write("// each row holds that hero's 11 cells (idle, run 1-4, jump, two casts, dash, fall, climb).\n")
        f.write('export const dressedRows={' + ','.join(index) + '};\n')
    print(out.shape, len(rows), 'rows')


def preview(armour, heroes, path='/tmp/atavios.png', scale=3):
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    maps = C.load()
    bg = np.array([74, 92, 70, 255.0])
    tiles = []
    for h in heroes:
        pairs = (('bare', [C.cell(sheet, i) for i in C.frames_of(h)]), ('dressed', dressed(sheet, maps, h, armour)))
        for pair in (pairs[1:] if ONLY else pairs):
            for c in pair[1]:
                a = c[..., 3:4] / 255
                img = (c * a + bg * (1 - a)).astype(np.uint8)
                tiles.append(Image.fromarray(img).resize((W * scale, H * scale), Image.NEAREST))
    out = Image.new('RGBA', (W * scale * 11, H * scale * len(heroes) * (1 if ONLY else 2)), (20, 20, 26, 255))
    for k, t in enumerate(tiles):
        out.paste(t, (k % 11 * W * scale, k // 11 * H * scale))
    out.save(path)


import os
ONLY = bool(os.environ.get('ONLY'))

if __name__ == '__main__':
    if sys.argv[1:2] == ['build']:
        build()
    elif sys.argv[1:2] == ['combos']:
        print(combos())
    else:
        a = int(sys.argv[2]) if len(sys.argv) > 2 else 4
        hs = list(map(int, sys.argv[3].split(','))) if len(sys.argv) > 3 else [12, 13, 14]
        preview(a, hs, os.environ.get('OUT', '/tmp/atavios.png'))
