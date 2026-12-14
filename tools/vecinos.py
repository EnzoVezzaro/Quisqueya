"""Cut the generated townsfolk sheet into public/assets/vecinos.png.

Usage: python3 -I tools/vecinos.py <generated sheet> [out]
Rows are civilians, columns are stand + four walking frames. Each cell of
the output is 48 x 64 with the feet on the bottom row and the head centered.
"""
import sys
from PIL import Image

CELL_W, CELL_H, ROWS, COLS = 48, 64, 6, 5

def key(im):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if g > 120 and g > r + 40 and g > b + 40:
                px[x, y] = (0, 0, 0, 0)
            elif g > max(r, b):
                px[x, y] = (r, max(r, b), b, a)
    return im

def spans(mask, n):
    """Split a 1-D occupancy profile into n runs separated by empty gaps."""
    runs, start = [], None
    for i, v in enumerate(mask + [0]):
        if v and start is None: start = i
        if not v and start is not None:
            runs.append([start, i]); start = None
    while len(runs) > n:  # merge the closest neighbours
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = gaps.index(min(gaps))
        runs[i:i + 2] = [[runs[i][0], runs[i + 1][1]]]
    assert len(runs) == n, (len(runs), n)
    return runs

def main(src, out):
    im = key(Image.open(src).convert('RGBA'))
    a = im.getchannel('A')
    w, h = im.size
    rows = spans([any(a.getpixel((x, y)) for x in range(0, w, 2)) for y in range(h)], ROWS)
    sheet = Image.new('RGBA', (CELL_W * COLS, CELL_H * ROWS))
    for r, (y0, y1) in enumerate(rows):
        band = im.crop((0, y0, w, y1))
        ba = band.getchannel('A')
        cols = spans([any(ba.getpixel((x, y)) for y in range(0, y1 - y0, 2)) for x in range(w)], COLS)
        cells = [band.crop((x0, 0, x1, y1 - y0)) for x0, x1 in cols]
        tall = max(c.getbbox()[3] - c.getbbox()[1] for c in cells)
        scale = (CELL_H - 2) / tall
        for c_i, cell in enumerate(cells):
            box = cell.getbbox()
            fig = cell.crop(box)
            # Head centre: mean x of opaque pixels in the top fifth.
            top = fig.crop((0, 0, fig.width, max(1, fig.height // 5)))
            xs = [x for x in range(top.width) for y in range(top.height) if top.getpixel((x, y))[3]]
            head = sum(xs) / len(xs)
            small = fig.resize((max(1, round(fig.width * scale)), max(1, round(fig.height * scale))), Image.LANCZOS)
            px = small.load()
            for y in range(small.height):
                for x in range(small.width):
                    p = px[x, y]
                    px[x, y] = p[:3] + ((255,) if p[3] > 110 else (0,))
            # Feet on the bottom row; the head on the cell's centre line.
            ox = round(CELL_W / 2 - head * scale)
            oy = CELL_H - small.height - (len(rows) and 0)
            sheet.alpha_composite(small, (c_i * CELL_W + ox, r * CELL_H + oy))
    sheet.save(out)
    print(out, sheet.size)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'public/assets/vecinos.png')
