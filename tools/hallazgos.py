"""Cut the generated Taíno finds row into public/assets/hallazgos.png.

Usage: python3 -I tools/hallazgos.py <generated row> [out]
Each piece reproduces a public-domain object at The Met (see ASSET_LICENSES.md):
trigonolito 314309, bowl 316831, guaíza 317825. Cells are 96 x 96 with the
object's base on the bottom row, like objetos.png.
"""
import sys
from PIL import Image

CELL, FILL = 96, 84

def main(src, out):
    im = Image.open(src).convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if g > 120 and g > r + 40 and g > b + 40: px[x, y] = (0, 0, 0, 0)
            elif g > max(r, b): px[x, y] = (r, max(r, b), b, a)
    alpha = im.getchannel('A')
    cols, start = [], None
    for x in range(im.width + 1):
        on = x < im.width and any(alpha.getpixel((x, y)) for y in range(0, im.height, 3))
        if on and start is None: start = x
        if not on and start is not None:
            if x - start > 20: cols.append((start, x))
            start = None
    sheet = Image.new('RGBA', (CELL * len(cols), CELL))
    for i, (x0, x1) in enumerate(cols):
        piece = im.crop((x0, 0, x1, im.height))
        piece = piece.crop(piece.getbbox())
        scale = FILL / max(piece.size)
        piece = piece.resize((round(piece.width * scale), round(piece.height * scale)), Image.LANCZOS)
        p = piece.load()
        for y in range(piece.height):
            for x in range(piece.width):
                c = p[x, y]; p[x, y] = c[:3] + ((255,) if c[3] > 110 else (0,))
        sheet.alpha_composite(piece, (i * CELL + (CELL - piece.width) // 2, CELL - 2 - piece.height))
    sheet.save(out)
    print(out, sheet.size, len(cols))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'public/assets/hallazgos.png')
