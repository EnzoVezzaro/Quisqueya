"""Draw the floating higüero (calabash) net float into public/assets/higuero.png.

Usage: python3 -I tools/higuero.py [out]
The shape and colours follow a photo of a real dried Crescentia cujete fruit
(Muséum de Toulouse MHNT.BOT.2011.18.25, Wikimedia Commons, CC BY-SA 3.0; see
ASSET_LICENSES.md). Taíno fishers tied dried gourds to their nets as floats.
Four 96 x 96 cells bob in place; the waterline sits on row 72 of each cell so
the game anchors the sprite on the water surface.
"""
import math
import sys
from PIL import Image

N, SCALE, WATER = 48, 2, 36
INK = (28, 18, 8)
BODY = [(58, 42, 16), (77, 61, 26), (101, 80, 36), (128, 104, 52), (170, 146, 92)]
STEM = [(92, 70, 38), (150, 124, 78)]
CORD = [(150, 120, 74), (226, 206, 160)]
FOAM = (232, 251, 255)
SEA = (47, 159, 168)


def noise(x, y):
    v = math.sin(x * 12.9898 + y * 78.233) * 43758.5453
    return v - math.floor(v)


def inside(x, y):
    # Pear: a wide bowl plus a narrower shoulder rising to the stem, as in the photo.
    bowl = ((x - 24) / 13.5) ** 2 + ((y - 31) / 12.5) ** 2
    neck = ((x - 21) / 7.5) ** 2 + ((y - 20) / 8.5) ** 2
    return min(bowl, neck) <= 1


def frame(dy, tilt, phase):
    grid = {}
    for y in range(N):
        for x in range(N):
            sx = x + round(tilt * (WATER - y) / 18)
            if inside(sx, y - dy):
                # Light from the upper left, like the rest of objetos.png.
                nx, ny = (sx - 23) / 13, (y - dy - 27) / 14
                light = .5 + .55 * (-.62 * nx - .72 * ny) - .25 * max(0, nx * nx + ny * ny - .7)
                mottle = noise(sx // 2, (y - dy) // 2)
                level = light - (.2 if mottle > .84 else 0)
                grid[x, y] = BODY[max(0, min(4, int(level * 5)))]
    # Specular sheen on the shoulder.
    for x, y in ((14, 23), (15, 22), (15, 23), (16, 22), (14, 24), (17, 21)):
        p = (x - round(tilt * (WATER - y) / 18), y + dy)
        if p in grid:
            grid[p] = (214, 192, 140)
    # Outline.
    out = {}
    for (x, y) in grid:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if (nx, ny) not in grid:
                out[nx, ny] = INK
    grid.update(out)
    # Dry stem and its collar, leaning like the photographed fruit.
    body = [x for (x, y) in grid if grid[x, y] != INK]
    top = min(y for (x, y) in grid if grid[x, y] != INK)
    cx = round(sum(x for (x, y) in grid if y == top and grid[x, y] != INK) / max(1, sum(1 for (x, y) in grid if y == top and grid[x, y] != INK)))
    for x in range(cx - 2, cx + 3):
        grid[x, top - 1] = STEM[1] if abs(x - cx) < 2 else INK
    for i in range(2, 7):
        x, y = cx - (i - 1) // 2, top - i
        grid[x, y] = STEM[i % 2]
        grid[x - 1, y] = INK
        grid[x + 1, y] = INK
    grid[cx - 3, top - 7] = INK
    # Cotton cord around the neck, trailing to the net under the water.
    ny = top + 6
    for x in range(12, 30):
        if grid.get((x, ny), INK) != INK and grid.get((x, ny + 1), INK) != INK:
            grid[x, ny] = CORD[(x + phase) % 3 == 0]
            grid[x, ny + 1] = CORD[0]
    edge = max(x for x in range(N) if grid.get((x, ny), INK) != INK)
    for i in range(WATER - ny):
        x, y = edge + 1 + i // 4, ny + 1 + i
        grid[x, y] = CORD[i % 2]
    # Knotted net below the surface: a small diamond lattice.
    for y in range(WATER + 2, WATER + 10):
        for x in range(30, 44):
            if (x + y + phase) % 4 == 0 or (x - y) % 4 == 0:
                if 0 < y - WATER - 1 < 9 and abs(x - 37) < 7 - (y - WATER) // 3:
                    grid[x, y] = CORD[0]
    img = Image.new('RGBA', (N, N))
    px = img.load()
    for (x, y), c in grid.items():
        if 0 <= x < N and 0 <= y < N:
            if y > WATER:
                # Submerged half: tinted and dimmed by the water.
                k = .55
                c = tuple(round(a * (1 - k) + b * k) for a, b in zip(c, SEA))
            px[x, y] = c + (255,)
    # Foam ring and ripples on the waterline.
    xs = [x for (x, y) in grid if y == WATER]
    if xs:
        left, right = min(xs) - 3, max(xs) + 3
        for x in range(left, right + 1):
            if 0 <= x < N:
                px[x, WATER] = FOAM + (255,)
        for x in range(left - 5 + phase % 2, right + 6, 3):
            if 0 <= x < N and not (left <= x <= right):
                px[x, WATER + 1] = FOAM + (255,)
    return img


def main(out):
    poses = [(0, 0, 0), (-1, -1.5, 1), (1, 0, 2), (0, 1.5, 3)]
    sheet = Image.new('RGBA', (96 * len(poses), 96))
    for i, (dy, tilt, phase) in enumerate(poses):
        cell = frame(dy, tilt, phase).resize((N * SCALE, N * SCALE), Image.NEAREST)
        sheet.alpha_composite(cell, (i * 96, 0))
    sheet.save(out)
    print(out, sheet.size)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'public/assets/higuero.png')
