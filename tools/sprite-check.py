#!/usr/bin/env python3
"""Checks the shipped sprite sheets for the faults that break in play.

python3 tools/sprite-check.py          every sheet; exit 1 on any error
python3 tools/sprite-check.py --verbose  also lists warnings per cell

Hero cells are 64x52, soles on row 50 (lowest opaque row 49), waist near x 32.
Errors: a missing or unexpected cell, soles off the ground row, a cell drifted
off centre, a dressed frame whose head moved (the pivot no longer matches).
Warnings: translucent pixels (halo from a resize or an image model) and loose
specks away from the figure. Masters retain their source colours. See tests/tintas.test.js for the
runtime palette and tools/ESTILO.md for the sprite generation contract.
"""
import json, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'public' / 'assets'
CW, CH, SOLE = 64, 52, 50
HEROES = 15
AIR = 18 * 8  # first airborne cell: dash, fall, climb per hero after Yaí

errors, warnings = [], []


def cell(img, i, w=CW, h=CH, cols=8):
    return img.crop(((i % cols) * w, (i // cols) * h, (i % cols) * w + w, (i // cols) * h + h))


def specks(alpha):
    """Opaque groups of under 3 pixels that touch nothing else (8-connected)."""
    w, h = alpha.size
    px = alpha.load()
    seen, loose = set(), 0
    for y in range(h):
        for x in range(w):
            if px[x, y] == 0 or (x, y) in seen:
                continue
            stack, size = [(x, y)], 0
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                size += 1
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny))
                            stack.append((nx, ny))
            loose += size < 3
    return loose


def figure(sheet, name, i, im):
    tag = f'{name} cell {i}'
    a = im.getchannel('A')
    box = a.getbbox()
    if not box:
        errors.append(f'{tag}: empty')
        return
    if box[3] != SOLE:
        errors.append(f'{tag}: lowest pixel on row {box[3] - 1}, soles belong on row {SOLE - 1}')
    mid = (box[0] + box[2]) / 2
    if abs(mid - CW / 2) > 8:
        errors.append(f'{tag}: centred at x {mid:.0f}, the waist is at x {CW // 2}')
    soft = sum(1 for v in a.get_flattened_data() if 0 < v < 255)
    if soft:
        warnings.append(f'{tag}: {soft} translucent pixels')
    n = specks(a.point(lambda v: 255 if v else 0))
    if n:
        warnings.append(f'{tag}: {n} loose speck(s)')


def heroes():
    path = ASSETS / 'generaciones.png'
    img = Image.open(path).convert('RGBA')
    if img.size != (8 * CW, 24 * CH):
        errors.append(f'generaciones.png is {img.size}, expected {(8 * CW, 24 * CH)}')
        return img
    expected = set(range(HEROES * 8)) | set(range(AIR, AIR + (HEROES - 1) * 3))
    for i in range(8 * 24):
        im = cell(img, i)
        if i in expected:
            figure(img, 'generaciones', i, im)
        elif 18 * 8 <= i and im.getchannel('A').getbbox():
            errors.append(f'generaciones cell {i}: drawn but no hero uses it')
    return img


HEADWEAR = {1, 3, 5, 8}   # morion, steel helmet, genipap on the face, feathers


def dressed(base):
    atlas = (ROOT / 'src' / 'vestuarioAtlas.js').read_text()
    rows = {k: int(v) for k, v in re.findall(r"'(\d+:\d+)':(\d+)", atlas)}
    path = ASSETS / 'vestuario.png'
    if not rows:
        return
    img = Image.open(path).convert('RGBA')
    if img.size[1] < (max(rows.values()) + 1) * CH or img.size[0] != 11 * CW:
        errors.append(f'vestuario.png is {img.size}: too small for {len(rows)} dressed row(s) of 11 cells')
        return
    for key, row in rows.items():
        hero, armour = map(int, key.split(':'))
        cells = [hero * 8 + k for k in range(8)] + [AIR + (hero - 1) * 3 + k for k in range(3)]
        for k, src in enumerate(cells):
            im = img.crop((k * CW, row * CH, k * CW + CW, row * CH + CH))
            figure(img, f'vestuario {key}', k, im)
            # The pivot never moves: the feet stay put, and the head too unless
            # the outfit is worn on it (helmets, feathers, face paint).
            was = cell(base, src)
            top = was.getchannel('A').getbbox()
            if top:
                head = (0, top[3] - 4, CW, top[3]) if armour in HEADWEAR else (0, top[1], CW, top[1] + 8)
                a, b = im.crop(head), was.crop(head)
                if armour in HEADWEAR:            # paint may colour the feet; their outline may not move
                    a, b = a.getchannel('A'), b.getchannel('A')
                if a.tobytes() != b.tobytes():
                    errors.append(f'vestuario {key} cell {k}: ' + ('feet' if armour in HEADWEAR else 'head') + f' differ from generaciones cell {src}')


def blast():
    path = ASSETS / 'estallido.png'
    img = Image.open(path).convert('RGBA')
    if img.size != (8 * 96, 3 * 96):
        errors.append(f'estallido.png is {img.size}, expected (768, 288)')
        return
    for i in range(18):
        if not cell(img, i, 96, 96).getchannel('A').getbbox():
            errors.append(f'estallido frame {i}: empty (the blast would blink)')


def yai_poses():
    sheet = Image.open(ASSETS / 'yai-poses.webp').convert('RGBA')
    source = (ROOT / 'src/ancestralArt.js').read_text().split('public/assets/yai-poses.png')[-1].split('];')[0]
    crops = re.findall(r'\[(\d+),(\d+),(\d+),(\d+)', source)
    if len(crops) != 8:
        errors.append('expected eight Yaí pose crops')
    for i, rect in enumerate(crops):
        x, y, w, h = map(int, rect)
        bounds = cell(sheet, i, 64, 64).getchannel('A').getbbox()
        if (x-i*64, y, x-i*64+w, y+h) != bounds:
            errors.append(f'Yaí pose {i}: runtime crop differs from visible bounds {bounds}')


def main():
    yai_poses()
    base = heroes()
    dressed(base)
    blast()
    verbose = '--verbose' in sys.argv
    for e in errors:
        print('ERROR', e)
    if verbose:
        for w in warnings:
            print('warn ', w)
    print(json.dumps({'errors': len(errors), 'warnings': len(warnings)}))
    sys.exit(1 if errors else 0)


if __name__ == '__main__':
    main()
