"""Pixel the river-gold nugget for Chapter II into public/assets/oro.png.

Usage: python3 -I tools/oro.py <photo> [out]
The photo is a real placer gold nugget, "Gold fluvial cobble (placer gold) 1"
by James St. John (Wikimedia Commons, CC BY 2.0; see ASSET_LICENSES.md). The
gold of Hispaniola that the 1490s tribute demanded was washed from rivers.
One 96 x 96 cell, object base on the bottom rows like objetos.png.
"""
import sys
from PIL import Image, ImageFilter

W, H, SCALE = 78, 46, 1
RAMP = [(70, 38, 8), (118, 70, 14), (168, 112, 22), (212, 156, 34), (240, 196, 66), (252, 226, 128), (255, 246, 200)]
INK = (40, 24, 8)


def main(src, out):
    im = Image.open(src).convert('RGB')
    px = im.load()
    mask = Image.new('L', im.size)
    m = mask.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            gray = abs(r - g) < 22 and abs(g - b) < 22
            bluish = b > r + 6
            m[x, y] = 0 if (bluish or (gray and r < 150)) else 255
    # Paint the white museum clips with the gold around them.
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            if min(r, g, b) > 175 and abs(r - b) < 45:
                px[x, y] = (150, 120, 40)
                m[x, y] = 255
    mask = mask.filter(ImageFilter.MedianFilter(9))
    box = mask.getbbox()
    im, mask = im.crop(box), mask.crop(box)
    # Silhouette: the nugget's real outline with its pits filled and smoothed.
    mask = mask.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3.2)).point(lambda v: 255 if v > 128 else 0)
    mp = mask.load()
    outside = {(0, 0)}
    stack = [(0, 0)]
    while stack:
        x, y = stack.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in outside and not mp[nx, ny]:
                outside.add((nx, ny)); stack.append((nx, ny))
    inside = {(x, y) for y in range(H) for x in range(W) if (x, y) not in outside}
    # Height: a dome from the distance to the edge plus the photo's big bumps.
    dist = {}
    frontier = [(x, y) for (x, y) in inside if any((x + dx, y + dy) not in inside for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for p in frontier: dist[p] = 1
    d = 1
    while frontier:
        d += 1; nxt = []
        for x, y in frontier:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in inside and q not in dist: dist[q] = d; nxt.append(q)
        frontier = nxt
    bumps = im.convert('L').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.4)).load()
    top = max(dist.values())
    h = {p: (dist[p] / top) ** .5 * 14 + bumps[p] / 255 * 9 for p in inside}
    small = Image.new('RGBA', (W + 2, H + 2))
    sp = small.load()
    lx, ly, lz = -.55, -.65, .52
    for (x, y) in inside:
        gx = h.get((x + 1, y), 0) - h.get((x - 1, y), 0)
        gy = h.get((x, y + 1), 0) - h.get((x, y - 1), 0)
        n = (-gx, -gy, 2.2)
        k = (n[0] ** 2 + n[1] ** 2 + n[2] ** 2) ** .5
        lit = (n[0] * lx + n[1] * ly + n[2] * lz) / k
        v = max(0, min(1, (lit + .15) / 1.05))
        sp[x + 1, y + 1] = RAMP[min(len(RAMP) - 2, int(v * (len(RAMP) - 1)))] + (255,)
    # Specular glints only on the brightest facets.
    for (x, y) in inside:
        if sp[x + 1, y + 1][:3] == RAMP[-2] and (x * 13 + y * 7) % 11 == 0:
            sp[x + 1, y + 1] = RAMP[-1] + (255,)
    edge = [(x, y) for y in range(H + 2) for x in range(W + 2) if not sp[x, y][3] and any(
        0 <= x + dx < W + 2 and 0 <= y + dy < H + 2 and sp[x + dx, y + dy][3] == 255
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in edge:
        sp[x, y] = INK + (255,)
    big = small.resize(((W + 2) * SCALE, (H + 2) * SCALE), Image.NEAREST)
    cell = Image.new('RGBA', (96, 96))
    cell.alpha_composite(big, ((96 - big.width) // 2, 96 - 2 - big.height))
    cell.save(out)
    print(out, cell.size)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'public/assets/oro.png')
