"""Estudio: turn an image-model sheet into game-ready sprite frames.

The generative step happens in OhMyGame (generate_image with Codex Image and
project references, on a flat key colour). This script is the deterministic
half, the same split Pixel Studio and SpriteGameGen use:

  key  → remove the key colour by measured hue (from the borders, and inside
         gaps between limbs), plus its fringe
  grid → recover the model's apparent pixel grid (Pixel Studio detect_grid)
  cut  → one sprite per connected figure, ordered in reading order
  fit  → one common scale for every frame (relative sizes stay true), reduced
         by block mode so no new colours appear
  pal  → optional strict palette from a reference sprite of the game
  pin  → soles on one row, centred on the feet, in fixed cells
  pack → sheet PNG + JSON metadata + an enlarged preview with labels
  check→ per-frame numbers: height, colours, half-transparent pixels, strays

  python3 -P tools/estudio.py SHEET.png --out DIR --cell 64x52 --height 48 \
      [--sole 49] [--palette REF.png] [--colors 32] [--names a,b,c] [--cols N]

Pixel Studio's pipeline is vendored in tools/vendor/pixel-studio (MIT, commit
cd5a9ca); only its grid detection, block mode and palette mapping are used.
"""
from __future__ import annotations

import argparse
import re
import colorsys
import hashlib
import json
import sys
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent / 'vendor' / 'pixel-studio'))
from pixel_pipeline.operations import _block_mode, _palette_pixels, detect_grid  # noqa: E402


def border_key(im: Image.Image) -> tuple[float, float]:
    """Median hue of saturated border pixels, and the share of the border it covers."""
    w, h = im.size
    px = im.load()
    pts = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    hues = []
    for x, y in pts:
        r, g, b, a = px[x, y]
        hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if a and s > .45 and v > .35:
            hues.append(hh)
    hues.sort()
    return (hues[len(hues) // 2] if hues else -1.0), len(hues) / len(pts)


def remove_key(im: Image.Image, tol: float = 22 / 360) -> tuple[Image.Image, int]:
    """Clear every pixel of the key hue (the key never appears in the art), then
    one ring of fringe pixels that lean toward it."""
    key, share = border_key(im)
    if key < 0 or share < .5:
        raise SystemExit('no flat key colour on the borders: ask the model for a flat magenta or green background')
    w, h = im.size
    px = im.load()

    def dist(r, g, b):
        hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        d = min(abs(hh - key), 1 - abs(hh - key))
        return d, s, v

    removed = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            d, s, v = dist(r, g, b)
            if a == 0 or (d <= tol and s > .35 and v > .25):
                px[x, y] = (0, 0, 0, 0)
                removed += 1
    # Fringe: half-blended edge pixels still pulled toward the key.
    fringe = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            if any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                d, s, v = dist(*px[x, y][:3])
                if d <= tol * 2.2 and s > .18:
                    fringe.append((x, y))
    for x, y in fringe:
        px[x, y] = (0, 0, 0, 0)
    return im, removed + len(fringe)


def components(im: Image.Image, merge: int) -> tuple[list, list[int]]:
    """Bounding boxes of figures: connected opaque pixels, and pieces closer than
    `merge` px joined (a weapon, a loose strand of hair). Returns each figure's
    box with its piece ids, and the per-pixel piece labels."""
    w, h = im.size
    a = im.getchannel('A').load()
    seen = bytearray(w * h)
    label = [0] * (w * h)
    boxes = []
    for y in range(h):
        for x in range(w):
            if seen[y * w + x] or a[x, y] < 128:
                continue
            q = deque([(x, y)])
            seen[y * w + x] = 1
            lid = len(boxes) + 1
            pix = []
            x0 = x1 = x
            y0 = y1 = y
            n = 0
            while q:
                cx, cy = q.popleft()
                n += 1
                pix.append(cy * w + cx)
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and a[nx, ny] >= 128:
                        seen[ny * w + nx] = 1
                        q.append((nx, ny))
            if n >= 12:
                for i in pix:
                    label[i] = lid
                boxes.append([x0, y0, x1 + 1, y1 + 1, n, {lid}])
    # Merge pieces into the figure they belong to.
    changed = True
    while changed:
        changed = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                A, B = boxes[i], boxes[j]
                gx = max(0, max(A[0], B[0]) - min(A[2], B[2]))
                gy = max(0, max(A[1], B[1]) - min(A[3], B[3]))
                # Only a loose piece joins a figure; two whole poses never merge,
                # even when their boxes touch (hair over the next pose's knees).
                loose = min(A[4], B[4]) < .25 * max(A[4], B[4])
                if loose and gx <= merge and gy <= merge:
                    boxes[i] = [min(A[0], B[0]), min(A[1], B[1]), max(A[2], B[2]), max(A[3], B[3]), A[4] + B[4], A[5] | B[5]]
                    boxes.pop(j)
                    changed = True
                    break
            if changed:
                break
    big = max(b[4] for b in boxes)
    boxes = [b for b in boxes if b[4] >= big * .08]
    # Reading order: rows by vertical centre, then left to right.
    boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
    rows, row = [], []
    for b in boxes:
        if row and (b[1] + b[3]) / 2 - (row[-1][1] + row[-1][3]) / 2 > (b[3] - b[1]) * .5:
            rows.append(row)
            row = []
        row.append(b)
    rows.append(row)
    return [(tuple(b[:4]), b[5]) for r in rows for b in sorted(r, key=lambda b: b[0])], label


def binarize(im: Image.Image) -> Image.Image:
    a = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    out = Image.composite(im, Image.new('RGBA', im.size, (0, 0, 0, 0)), a)
    out.putalpha(a)
    return out


def drop_strays(im: Image.Image) -> int:
    """Remove opaque pixels with no opaque 4-neighbour."""
    w, h = im.size
    px = im.load()
    lone = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] and not any(
        0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in lone:
        px[x, y] = (0, 0, 0, 0)
    return len(lone)


def palette_from(path: Path, n: int) -> list[str]:
    """N representative colours of a reference sprite (median cut over its
    opaque pixels), so a painted atlas with thousands of near-equal shades
    still gives its real ramps, not N variants of the outline."""
    ref = Image.open(path).convert('RGBA')
    keep = [(r, g, b) for r, g, b, a in ref.get_flattened_data()
            if a >= 128 and not (min(r, b) - g > 85)]  # skip a magenta key
    strip = Image.new('RGB', (len(keep), 1))
    strip.putdata(keep)
    q = strip.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    flat = q.getpalette()[:3 * n]
    used = sorted(set(q.get_flattened_data()))
    return ['#%02x%02x%02x' % tuple(flat[3 * i:3 * i + 3]) for i in used]


def edge_colour(ref: Path | None, pal: list[str], im: Image.Image) -> str:
    """The house outline colour: the median of the reference sprite's outer
    ring (its real ink), else the darkest palette colour."""
    if ref and ref.suffix != '.json':
        r = Image.open(ref).convert('RGBA')
        r.thumbnail((512, 512), Image.NEAREST)
        px = r.load()
        w, h = r.size
        key = lambda c: min(c[0], c[2]) - c[1] > 85
        solid = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] >= 128 and not key(px[x, y])
        ring = [px[x, y][:3] for y in range(h) for x in range(w) if solid(x, y) and any(
            not solid(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        if ring:
            ring.sort(key=lambda c: .299 * c[0] + .587 * c[1] + .114 * c[2])
            return '#%02x%02x%02x' % ring[len(ring) // 2]
    cols = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in pal] or \
        [p[:3] for p in im.get_flattened_data() if p[3]]
    return '#%02x%02x%02x' % min(cols, key=lambda c: .299 * c[0] + .587 * c[1] + .114 * c[2])


def ink_edge(im: Image.Image, color: str) -> Image.Image:
    """Grow a 1 px outline outside the silhouette in one ink colour: the
    downscale averages the source outline away, and the house style keeps one.
    Returns a new image 2 px wider and taller."""
    out = Image.new('RGBA', (im.width + 2, im.height + 2), (0, 0, 0, 0))
    out.paste(im, (1, 1))
    w, h = out.size
    px = out.load()
    ink = tuple(int(color[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    grow = [(x, y) for y in range(h) for x in range(w) if not px[x, y][3] and any(
        0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in grow:
        px[x, y] = ink
    return out

def feet_x(im: Image.Image) -> float:
    """Centre of the lowest 3 opaque rows: where the figure stands."""
    a = im.getchannel('A')
    box = a.getbbox()
    low = a.crop((0, box[3] - 3, im.width, box[3])).getbbox()
    return (low[0] + low[2]) / 2


def metrics(im: Image.Image) -> dict:
    a = im.getchannel('A')
    box = a.getbbox()
    colors = {p[:3] for p in im.get_flattened_data() if p[3]}
    half = sum(1 for v in a.get_flattened_data() if 0 < v < 255)
    return {'w': box[2] - box[0], 'h': box[3] - box[1], 'top': box[1], 'sole': box[3] - 1, 'colors': len(colors), 'halfAlpha': half}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('sheet', type=Path)
    ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--cell', default='64x52')
    ap.add_argument('--height', type=int, required=True, help='height in px of the tallest frame (standing pose)')
    ap.add_argument('--sole', type=int, help='row of the soles (last opaque row); default cell height - 3')
    ap.add_argument('--palette', type=Path, help='reference sprite or JSON array of #RRGGBB colours')
    ap.add_argument('--colors', type=int, default=32)
    ap.add_argument('--names', default='')
    ap.add_argument('--cols', type=int)
    ap.add_argument('--merge', type=int, default=6, help='join pieces closer than this many source px')
    ap.add_argument('--keep-strays', action='store_true')
    ap.add_argument('--edge', nargs='?', const='auto', help="ink the silhouette's outer ring: a #rrggbb colour, or the darkest palette colour when given alone")
    ap.add_argument('--scale-from', type=int, default=0, help='frame whose height becomes --height (the standing pose)')
    args = ap.parse_args()

    cw, ch = map(int, args.cell.lower().split('x'))
    sole = args.sole if args.sole is not None else ch - 3
    args.out.mkdir(parents=True, exist_ok=True)
    raw = args.sheet.read_bytes()
    src = Image.open(args.sheet).convert('RGBA')
    report: dict = {'source': str(args.sheet), 'sha256': hashlib.sha256(raw).hexdigest(), 'size': list(src.size)}

    cut, removed = remove_key(src.copy())
    report['keyRemoved'] = removed
    figs, label = components(cut, args.merge)
    boxes = [b for b, _ in figs]
    names = [n for n in args.names.split(',') if n] or [f'f{i}' for i in range(len(boxes))]
    if len(names) != len(boxes):
        print(f'warning: {len(boxes)} figures found, {len(names)} names given', file=sys.stderr)
        names = (names + [f'f{i}' for i in range(len(boxes))])[:len(boxes)]

    # Recover the model's pixel grid on the whole cutout when it has one.
    grid = detect_grid(cut, .9)
    report['grid'] = {'detected': bool(grid and grid.get('native') is not None),
                      'cell': [round(c, 2) for c in grid['cell']] if grid and grid.get('cell') else None}

    # Scale from the standing pose (first frame unless --scale-from), so a
    # raised weapon does not count as body height.
    ref = boxes[min(args.scale_from, len(boxes) - 1)]
    k = (args.height - (2 if args.edge else 0)) / (ref[3] - ref[1])  # outline adds 1 px each side
    report['scale'] = round(k, 4)
    if args.palette and args.palette.suffix == '.json':
        pal = json.loads(args.palette.read_text())
        if not pal or any(not re.fullmatch(r'#[0-9a-fA-F]{6}', c) for c in pal):
            ap.error('Expected a JSON array of #RRGGBB colours')
    else:
        pal = palette_from(args.palette, args.colors) if args.palette else None
    frames, rows = [], []
    allowed = {bytes.fromhex(c[1:]) for c in pal} if pal else None
    W = cut.width
    for name, ((x0, y0, x1, y1), ids) in zip(names, figs):
        # Cut by the figure's own pixels so a neighbour inside its box stays out.
        mask = Image.new('L', (x1 - x0, y1 - y0))
        mask.putdata([255 if label[y * W + x] in ids else 0 for y in range(y0, y1) for x in range(x0, x1)])
        piece = cut.crop((x0, y0, x1, y1))
        piece.putalpha(Image.composite(piece.getchannel('A'), mask, mask))
        size = (max(1, round(piece.width * k)), max(1, round(piece.height * k)))
        small = binarize(_block_mode(piece, size))
        strays = 0 if args.keep_strays else drop_strays(small)
        pal_report = None
        if pal:
            pal_report = _palette_pixels(small, pal, strict=True)
            small = small  # _palette_pixels remaps in place in strict mode
        if args.edge:
            small = ink_edge(small, args.edge if args.edge != 'auto' else edge_colour(args.palette, pal or [], small))
        if small.getchannel('A').getbbox() is None:
            continue
        small = small.crop(small.getchannel('A').getbbox())
        cell = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
        fx = feet_x(small)
        ox, oy = round(cw / 2 - fx), sole + 1 - small.height
        cell.alpha_composite(small, (max(0, min(cw - small.width, ox)), max(0, oy)))
        m = metrics(cell)
        m.update(name=name, strays=strays, clipped=small.width > cw or small.height > sole + 1,
                 source=[x0, y0, x1 - x0, y1 - y0], offPalette=pal_report['offPalettePixels'] if pal_report else None)
        if allowed:
            m['offPaletteFinal'] = sum(1 for r,g,b,a in cell.get_flattened_data()
                                       if a and bytes((r,g,b)) not in allowed)
            if args.palette.suffix == '.json' and m['offPaletteFinal']:
                raise SystemExit(f'{name}: colours outside the supplied palette after outlining')
        frames.append(cell)
        rows.append(m)

    cols = args.cols or len(frames)
    nrows = (len(frames) + cols - 1) // cols
    sheet = Image.new('RGBA', (cw * cols, ch * nrows), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, ((i % cols) * cw, (i // cols) * ch))
    stem = args.out / args.sheet.stem
    sheet.save(f'{stem}.sheet.png')
    meta = {'frame': {'w': cw, 'h': ch, 'cols': cols, 'rows': nrows, 'count': len(frames), 'sole': sole, 'anchor': 'feet centre at x = w/2'},
            'frames': rows, 'palette': pal, **report}
    Path(f'{stem}.json').write_text(json.dumps(meta, indent=1, ensure_ascii=False))

    # Preview: ×4 on a checker, labels above, plus a 1× strip.
    S, lab = 4, 12
    prev = Image.new('RGB', (cw * S * cols, (ch * S + lab) * nrows + ch + 8), (24, 24, 30))
    d = ImageDraw.Draw(prev)
    for i, f in enumerate(frames):
        x, y = (i % cols) * cw * S, (i // cols) * (ch * S + lab)
        bg = Image.new('RGB', (cw * S, ch * S))
        bd = ImageDraw.Draw(bg)
        for j in range(0, ch * S, 8):
            for q in range(0, cw * S, 8):
                bd.rectangle([q, j, q + 7, j + 7], fill=(58, 58, 66) if (q + j) // 8 % 2 else (46, 46, 52))
        bd.line([0, (sole + 1) * S, cw * S, (sole + 1) * S], fill=(90, 160, 120))
        big = f.resize((cw * S, ch * S), Image.Resampling.NEAREST)
        bg.paste(big, (0, 0), big)
        prev.paste(bg, (x, y + lab))
        d.text((x + 3, y), f'{i} {rows[i]["name"]}', fill=(230, 230, 230))
    strip_y = (ch * S + lab) * nrows + 4
    for i, f in enumerate(frames):
        prev.paste(f, (i * (cw + 2), strip_y), f)
    prev.save(f'{stem}.preview.png')

    print(json.dumps({k_: v for k_, v in meta.items() if k_ != 'palette'}, ensure_ascii=False, indent=1))
    hs = [r['h'] for r in rows]
    bad = [r['name'] for r in rows if r['halfAlpha'] or r['clipped'] or r['sole'] != sole]
    print(f'\n{len(frames)} frames · heights {min(hs)}–{max(hs)} · colours {min(r["colors"] for r in rows)}–{max(r["colors"] for r in rows)}'
          f' · {"CHECK: " + ", ".join(bad) if bad else "all soles on row %d, no half-alpha, nothing clipped" % sole}')
    print(f'{stem}.sheet.png\n{stem}.json\n{stem}.preview.png')


if __name__ == '__main__':
    main()
