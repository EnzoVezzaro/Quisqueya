"""Build public/assets/mayoral.png: the overseer's standing frame from
pasos.png (row 1, frame 1) with his near arm removed, so the game can draw
that arm at any angle while he raises and cracks the whip."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sheet = Image.open(ROOT / 'public/assets/pasos.png').convert('RGBA')
body = sheet.crop((64, 52, 128, 104))
px = body.load()
CLEAR = (0, 0, 0, 0)
SHIRT, SHADE, OUTLINE = (0xf9, 0xd6, 0x99, 255), (0xc0, 0x86, 0x4c, 255), (0x1a, 0x0f, 0x1c, 255)
BAG, BAG_DARK, SASH = (0x96, 0x3e, 0x2a, 255), (0x71, 0x25, 0x1f, 255), (0x9a, 0x28, 0x3d, 255)

LIGHT = (0xe8, 0xbb, 0x84, 255)
def sash(c):
    r, g, b, a = c
    return a and r > 0x60 and g < r * .55 and b > g * .8
# The near arm, sleeve to fist, covers the shirt's back half and the pouch.
for y in range(17, 31):
    for x in range(22, 34):
        r, g, b, a = px[x, y]
        skin = a and r > 0xb0 and 0x40 < g < 0xc0 and b < 0x70
        if x < 27:
            if not (y >= 26 and sash(px[x, y])):
                px[x, y] = CLEAR
        elif y < 23:
            continue
        elif skin or x < 30:
            px[x, y] = SASH if y >= 29 else (SHADE if x == 27 else LIGHT if x < 30 else BAG)
# Back edge of the shirt.
for y in range(17, 29):
    px[26, y] = OUTLINE
body.save(ROOT / 'public/assets/mayoral.png')

# Second frame: the same armless torso over the striding legs of walk frame 2,
# so the lash lands with the front foot planted.
stride = sheet.crop((128, 52, 192, 104))
both = Image.new('RGBA', (128, 52))
both.paste(body, (0, 0))
lunge = body.copy()
lunge.paste(stride.crop((0, 31, 64, 52)), (0, 31))
both.paste(lunge, (64, 0))
both.save(ROOT / 'public/assets/mayoral.png')

# ---------------------------------------------------------------------------
# Baked lash frames. Each of the eight key poses (three wind-up, three snap,
# two recovery) becomes one full 64 x 52 cel with the arm and fist painted
# in, on the same canvas and foot anchor as the walk cycle, so the overseer
# never changes size when he switches from walking to lashing. The game only
# draws the leather thong from the fist; the fist positions are written to
# src/mayoralFrames.js.
import json, math

REST, BACK, FWD, SNAP = 1.35, -2.55, .22, .065
SHOULDER_X, SHOULDER_Y, UPPER, FORE, EIGHTH = -4, -33, 6, 6, math.pi / 8
def lerp(a, b, u): return a + (b - a) * u
def smooth(u): return u * u * (3 - 2 * u)
def clamp01(u): return max(0, min(1, u))
def jsround(v): return math.floor(v + .5)
def handle(T, W):
    if T <= 0: return REST
    if T < W: return lerp(REST, BACK, smooth(clamp01(T / (W * .8))))
    s = T - W
    if s < SNAP: u = s / SNAP; return lerp(BACK, FWD, u * u)
    return lerp(FWD, REST, smooth(clamp01((s - SNAP - .08) / .35)))

W = .65
# (whip clock, torso lean, striding legs) for each key, as in lashKey().
KEYS = [(.1 * W, 0, 0), (.45 * W, -1, 0), (.97 * W, -2, 0),
        (W + .035, 0, 1), (W + .08, 2, 1), (W + .14, 2, 1),
        (W + .24, 1, 1), (W + .4, 0, 0)]

def stamp(img, x0, y0, x1, y1, w, color):
    p = img.load()
    n = max(1, math.ceil(math.hypot(x1 - x0, y1 - y0)))
    for i in range(n + 1):
        x, y = lerp(x0, x1, i / n), lerp(y0, y1, i / n)
        for yy in range(jsround(y - w / 2), jsround(y - w / 2) + w):
            for xx in range(jsround(x - w / 2), jsround(x - w / 2) + w):
                if 0 <= xx < 64 and 0 <= yy < 52: p[xx, yy] = color
def rect(img, x, y, w, h, color):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < 64 and 0 <= yy < 52: img.load()[xx, yy] = color
def elbow(sx, sy, hx, hy):
    d = min(UPPER + FORE - .2, math.hypot(hx - sx, hy - sy)); base = math.atan2(hy - sy, hx - sx)
    bend = math.acos(max(-1, min(1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d or 1))))
    a = [(sx + math.cos(k) * UPPER, sy + math.sin(k) * UPPER) for k in (base + bend, base - bend)]
    return a[0] if a[0][1] > a[1][1] else a[1]
def hexc(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

frames, hands = Image.new('RGBA', (64 * len(KEYS), 52)), []
for k, (T, lean, step) in enumerate(KEYS):
    cel = Image.new('RGBA', (64, 52))
    cel.paste((lunge if step else body).crop((0, 31, 64, 52)), (0, 31))
    top = body.crop((0, 0, 64, 31))
    cel.alpha_composite(top, (lean, -1 if lean < 0 else 0))
    sx, sy = 32 + SHOULDER_X + lean, 50 + SHOULDER_Y - (1 if lean < 0 else 0)
    Ha = round(handle(T, W) / EIGHTH) * EIGHTH
    hx, hy = jsround(sx + math.cos(Ha) * 10), jsround(sy + math.sin(Ha) * 10 + 2)
    ex, ey = elbow(sx, sy, hx, hy)
    stamp(cel, ex, ey, hx, hy, 5, OUTLINE); stamp(cel, sx, sy, ex, ey, 5, OUTLINE)
    stamp(cel, ex, ey, hx, hy, 3, hexc('#e5793a'))
    stamp(cel, (sx + ex) / 2, (sy + ey) / 2, ex, ey, 3, hexc('#e5793a'))
    stamp(cel, sx, sy, lerp(sx, ex, .5), lerp(sy, ey, .5), 3, SHIRT)
    rect(cel, jsround(sx) - 1, jsround(sy) - 2, 2, 2, hexc('#fff2c8'))
    rect(cel, hx - 2, hy - 2, 5, 5, OUTLINE); rect(cel, hx - 1, hy - 1, 3, 3, hexc('#ffae57'))
    rect(cel, hx - 1, hy + 1, 3, 1, hexc('#bb4f1e'))
    frames.paste(cel, (64 * k, 0))
    hands.append([hx - 32, hy - 50, round(Ha / EIGHTH)])
frames.save(ROOT / 'public/assets/mayoral.png')
(ROOT / 'src/mayoralFrames.js').write_text(
    '// Generated by tools/mayoral.py: the fist in each baked lash cel of\n'
    '// public/assets/mayoral.png, relative to the feet when facing right, and\n'
    '// the handle angle in eighths of a half turn.\n'
    f'export const lashHands={json.dumps(hands, separators=(",", ":"))};\n')
