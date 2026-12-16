"""Body maps for every hero frame, shared by every outfit.

python3 tools/cuerpos.py           -> tools/cuerpos.json + /tmp/cuerpos-<n>.png review sheets
A map holds, for one 64 x 52 cell facing right: the crown row ('top'), the
waist row, the torso's back and front edge on key rows (no arms), the arms
that pass in front of the torso (rectangles kept on top of a garment) and
the knees. Solange's hand-made coat specs (tools/vestuario.py) are the
templates: each hero's frame is the same pose, so the template is slid to
the best overlap with that hero's upper body, then fixed by hand in FIX.
"""
import json
import numpy as np
from PIL import Image

SRC = 'public/assets/generaciones.png'
W, H = 64, 52


def frames_of(hero):
    return [hero * 8 + c for c in range(8)] + [18 * 8 + (hero - 1) * 3 + k for k in range(3)]


def cell(sheet, i):
    return sheet[i // 8 * H:i // 8 * H + H, i % 8 * W:i % 8 * W + W]


def interp(keys, y):
    ys = sorted(keys)
    if y < ys[0] or y > ys[-1]:
        return None
    for a, b in zip(ys, ys[1:]):
        if a <= y <= b:
            u = (y - a) / (b - a) if b > a else 0
            return (round(keys[a][0] + (keys[b][0] - keys[a][0]) * u),
                    round(keys[a][1] + (keys[b][1] - keys[a][1]) * u))
    return keys[ys[-1]]


def template_mask(spec, upto):
    m = np.zeros((H, W), bool)
    for y in range(spec['top'], upto + 1):
        e = interp(spec['rows'], y)
        if e:
            m[y, e[0]:e[1] + 1] = True
    return m


def shifted(spec, dx, dy):
    return {'top': spec['top'] + dy, 'waist': spec['waist'] + dy,
            'rows': {y + dy: (b + dx, f + dx) for y, (b, f) in spec['rows'].items()},
            'arms': [(x0 + dx, y0 + dy, x1 + dx, y1 + dy) for x0, y0, x1, y1 in spec.get('arms', [])],
            **{k: v for k, v in spec.items() if k in ('lean', 'phase')}}


def fit(px, spec):
    """Slide the template: down by the crown difference (the shoulder sits as
    far under the crown as on Solange), then sideways to the best overlap."""
    solid = px[..., 3] > 40
    dy = crown(px) - SOL_CROWN[spec['n']]
    best = None
    for dx in range(-7, 8):
        s = shifted(spec, dx, dy)
        m = template_mask(s, s['waist'] + 2)
        if m.sum() == 0:
            continue
        score = (m & solid).sum() / m.sum()
        if not best or score > best[0] + 1e-9:
            best = (score, dx, dy)
    return best


SOL_CROWN = {}

import importlib.util
_spec = importlib.util.spec_from_file_location('vestuario', 'tools/vestuario.py')
_v = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_v)
TEMPLATES = [dict(s, n=n) for n, s in enumerate(_v.CUERA_SOLANGE)]
SOLANGE = 6

# Hand fixes after looking at the review sheets: (hero, frame) -> fields.
FIX = {}


def crown(px):
    a = np.nonzero((px[..., 3] > 40).any(1))[0]
    return int(a[0]) if len(a) else 0


def maps():
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    for n, i in enumerate(frames_of(SOLANGE)):
        SOL_CROWN[n] = crown(cell(sheet, i))
    out = {}
    for hero in range(1, 15):
        for n, i in enumerate(frames_of(hero)):
            px = cell(sheet, i)
            t = TEMPLATES[n]
            if hero == SOLANGE:
                m = shifted(t, 0, 0)
            else:
                _, dx, dy = fit(px, t)
                m = shifted(t, dx, dy)
            m.update(FIX.get((hero, n), {}))
            m['rows'] = {int(k): v for k, v in m['rows'].items()}
            out[f'{hero}:{n}'] = m
    return out


def review(m, heroes, path, scale=4):
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    tiles = []
    for hero in heroes:
        for n, i in enumerate(frames_of(hero)):
            px = cell(sheet, i).astype(float)
            s = m[f'{hero}:{n}']
            torso = template_mask(s, max(s['rows']))
            img = px.copy()
            bg = np.array([60, 66, 58, 255.0])
            a = img[..., 3:4] / 255
            img = img * a + bg * (1 - a)
            img[torso] = img[torso] * .45 + np.array([255, 40, 220, 255]) * .55
            for x0, y0, x1, y1 in s['arms']:
                img[max(0, y0):y1 + 1, max(0, x0):x1 + 1] = img[max(0, y0):y1 + 1, max(0, x0):x1 + 1] * .6 + np.array([40, 255, 80, 255]) * .4
            if 0 <= s['waist'] < H:
                img[s['waist'], ::2] = [255, 255, 0, 255]
            tiles.append(Image.fromarray(img.astype(np.uint8)).resize((W * scale, H * scale), Image.NEAREST))
    cols = 11
    out = Image.new('RGBA', (W * scale * cols, H * scale * len(heroes)), (20, 20, 26, 255))
    for k, t in enumerate(tiles):
        out.paste(t, (k % cols * W * scale, k // cols * H * scale))
    out.save(path)


if __name__ == '__main__':
    m = maps()
    with open('tools/cuerpos.json', 'w') as f:
        json.dump(m, f)
    groups = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14]]
    for g in groups:
        review(m, g, f'/tmp/cuerpos-{g[0]}.png', 2)
    print('maps', len(m))


def load():
    with open('tools/cuerpos.json') as f:
        raw = json.load(f)
    for m in raw.values():
        m['rows'] = {int(k): tuple(v) for k, v in m['rows'].items()}
        m['arms'] = [tuple(a) for a in m['arms']]
    return raw
