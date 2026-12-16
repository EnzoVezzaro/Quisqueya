"""Draw the forge icons of the Taíno and African outfits, pixel by pixel.

python3 tools/atuendos.py
Appends a row under the weapon and armour rows of public/assets/armas.png
(rows written by tools/armas.py are kept as they are) and writes
src/atuendosAtlas.js. Run tools/web-art.py --sprites afterwards.

References (.ohmygame/local/references/atuendos):
- Guanín: hammered gold pectoral disk with a dotted rim, Met 310274. Guanín
  reached the island by trade from the isthmus and Colombia.
- Cemí belt: Taíno cotton belt with shell beads and a carved face, about
  1500, Weltmuseum Wien (from its published description).
- Amulet war shirt: Mande hunter's and warrior's shirts covered in leather
  amulets, Met 318537 (description).
- Cowrie bandolier: Kuba royal belt with cowries, Cleveland Museum of Art
  157555 (CC0).
"""
import numpy as np
from PIL import Image
from scipy import ndimage

SHEET = 'public/assets/armas.png'
BASE_HEIGHT = 53  # Rows 0 and 1, from tools/armas.py.
OUTLINE = (18, 10, 20, 255)

PAL = {
    '.': None,
    # reds and annatto
    'r': (201, 59, 34), 'R': (240, 106, 62), 'q': (142, 38, 22), 'Q': (96, 22, 14),
    # gold
    'g': (224, 168, 58), 'G': (253, 229, 138), 'h': (168, 112, 31), 'H': (110, 70, 20),
    # cotton, shell
    'w': (244, 234, 208), 'W': (255, 252, 240), 'c': (217, 198, 156), 'C': (168, 145, 106),
    # leather
    'l': (154, 95, 46), 'L': (201, 138, 78), 'm': (107, 59, 28), 'M': (60, 32, 16),
    # indigo
    'i': (59, 85, 150), 'I': (111, 138, 196), 'j': (37, 56, 107),
    # jagua black, cord
    'k': (28, 26, 38), 'n': (59, 42, 26),
    # feathers
    'y': (240, 192, 64), 'Y': (255, 240, 138), 'v': (47, 143, 74), 'V': (127, 211, 107),
    'b': (31, 95, 168), 'B': (95, 160, 232),
}

ICONS = {
    # An opened annatto pod with its red seeds, and a stripe of genipap black.
    'bija': [
        '.......q..q.........',
        '....q.qrqqrq.q......',
        '.....qrRRRRrq.......',
        '...qqrRrrrrRrqq.....',
        '....qrRqqqqqRrq.....',
        '..qqrRqRQRQRqRrqq...',
        '...qrRqQRQRQqRrq....',
        '..qqrRqRQRQRqRrqq...',
        '...qrRqQRQRQqRrq....',
        '..qqrRqRQRQRqRrqq...',
        '....qrRqQRQqRrq.....',
        '...qqrRqqqqqRrqq....',
        '.....qrRRRRRrq......',
        '....q.qrrrrrq.q.....',
        '.......qqqqq........',
        '........nn.....kk...',
        '........n.....kkk...',
        '.............kkk....',
        '...........kkkk.....',
    ],
    # Hammered disk with a dotted rim and raised bosses, on a cotton cord.
    'guanin': [
        '.....n........n.....',
        '....n.n......n.n....',
        '.....n..HHHH..n.....',
        '......HhgggghH......',
        '....HhgGgGgGgghH....',
        '...HggghGGhggggHh...',
        '...hGgghhhhgGGhgh...',
        '..HgggggggghhhhggH..',
        '..hGgGGhgggggggGgh..',
        '..hggGGhggGGhgggGh..',
        '..hGghhhggGGhggggh..',
        '..hggggggghhhgGGgh..',
        '..HGggggggggghhhgH..',
        '...hgggGGhgggggGh...',
        '...HhGghhhggGgghH...',
        '....HhgGgGgGgghH....',
        '......HhhgghhhH.....',
        '........HHHH........',
    ],
    # Cotton band of shell beads with the cemí face at the centre.
    'cemi': [
        '........cccc........',
        '.......cwwwwc.......',
        '......cwkwwkwc......',
        '.....cwwkwwkwwc.....',
        'CCCCCcwwwwwwwwcCCCCC',
        'cwrwrcwwkkkkwwcwrwrc',
        'wrwrwcwwwwwwwwcrwrwr',
        'cwrwrCcwwwwwwcCwrwrc',
        'CCCCCCCcccccCCCCCCCC',
        '......c.c..c.c......',
        '......w.w..w.w......',
        '......c.c..c.c......',
    ],
    # A fan of parrot and macaw feathers bound to a cotton band.
    'penacho': [
        '.....Y....B.........',
        '...R.yY..Bb..V......',
        '...Rr.y..b..Vv......',
        '....r.yY.b.Vv...R...',
        '.R..rRy..bBv...Rr...',
        '.rR.rry..bbv..rR....',
        '..rR.rrY.bvV.rR.....',
        '...rRrryybbvvrR.....',
        '....rrryybbvvr......',
        '.....rryybbvv.......',
        '......wrwrwrw.......',
        '.....wcwcwcwcw......',
        '......cwcwcwc.......',
    ],
    # Strip-woven cotton shirt with leather and red cloth amulets.
    'camisa': [
        '.....ciwicwiwc......',
        '...cwiwiwkkwiwic....',
        '..cwiwiwk..kwiwic...',
        '.cwiwlLwiwiwlLiwic..',
        'cwiwimlwiwiwimlwiwc.',
        'cwiw.wiwrRwiwiw.wic.',
        'cic..iwiqrwiLlw..ic.',
        '.....wiwiwiwmlw.....',
        '.....lLwiwrRwiw.....',
        '.....mlwiwqrwiw.....',
        '.....wiwiLlwiwi.....',
        '.....iwiwmlwiwi.....',
        '.....wiwiwiwrRw.....',
        '.....iwiwiwiqrw.....',
        '.....cccccccccc.....',
    ],
    # Leather pouches on a cord.
    'amuletos': [
        '..n..............n..',
        '...n............n...',
        '....n..........n....',
        '.....n........n.....',
        '......n......n......',
        '.......nnnnnn.......',
        '......n..n...n......',
        '.....LLl.LLl.LLl....',
        '.....Llm.Llm.Llm....',
        '.....lmm.lmm.lmm....',
        '.....mmM.mmM.mmM....',
    ],
    # Cowrie shells strung on a cord, as a bandolier.
    'cauris': [
        '..................n.',
        '..............Ww.n..',
        '.............WwwCn..',
        '.............wkkwn..',
        '..........Ww.Cwwn...',
        '.........WwwCn......',
        '.........wkkwn......',
        '......Ww.Cwwn.......',
        '.....WwwCn..........',
        '.....wkkwn..........',
        '..Ww.Cwwn...........',
        '.WwwCn..............',
        '.wkkwn..............',
        '.Cwwn...............',
        'nn..................',
    ],
}
ORDER = ['bija', 'guanin', 'cemi', 'penacho', 'camisa', 'amuletos', 'cauris']


def icon(rows):
    w = max(len(r) for r in rows)
    out = np.zeros((len(rows) + 2, w + 2, 4), dtype=np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            c = PAL[ch]
            if c:
                out[y + 1, x + 1] = (*c, 255)
    solid = out[..., 3] > 0
    ring = ndimage.binary_dilation(solid) & ~solid
    out[ring] = OUTLINE
    # Trim empty columns so icons centre on their art.
    cols = np.where(out[..., 3].any(0))[0]
    rows_ = np.where(out[..., 3].any(1))[0]
    return out[rows_[0]:rows_[-1] + 1, cols[0]:cols[-1] + 1]


def guanin():
    """A shaded disk with a dotted rim and five bosses, hung on a cord."""
    size, c = 19, 9.0
    rows = [['.'] * size for _ in range(size + 3)]
    for x, y in [(5, 0), (4, 1), (13, 0), (14, 1), (5, 2), (13, 2)]:
        rows[y][x] = 'n'
    bosses = [(9, 7.5), (12.5, 10), (11, 14), (7, 14), (5.5, 10)]
    for y in range(size):
        for x in range(size):
            dx, dy = x - c, y - c
            d = (dx * dx + dy * dy) ** .5
            if d > 8.6:
                continue
            light = -(dx + dy) / 12
            ch = 'G' if light > .45 else 'g' if light > -.35 else 'h'
            if 7.0 < d <= 7.9:
                ch = 'G' if (x + y) % 2 else 'H'
            if d > 7.9:
                ch = 'H'
            for bx, by in bosses:
                e = ((x - bx) ** 2 + (y - by) ** 2) ** .5
                if e < 1.8:
                    ch = 'G' if x - bx + y - by < 0 else 'h'
                elif e < 2.3:
                    ch = 'H' if x - bx + y - by > 0 else ch
            rows[y + 3][x] = ch
    return [''.join(r) for r in rows]


ICONS['guanin'] = guanin()


def main():
    base = np.array(Image.open(SHEET).convert('RGBA'))[:BASE_HEIGHT]
    icons = [icon(ICONS[name]) for name in ORDER]
    top = BASE_HEIGHT + 1
    height = top + max(i.shape[0] for i in icons)
    width = max(base.shape[1], sum(i.shape[1] + 1 for i in icons))
    sheet = np.zeros((height, width, 4), dtype=np.uint8)
    sheet[:BASE_HEIGHT, :base.shape[1]] = base
    rects, x = [], 0
    for i in icons:
        h, w = i.shape[:2]
        sheet[top:top + h, x:x + w] = i
        rects.append([x, top, w, h])
        x += w + 1
    Image.fromarray(sheet, 'RGBA').save(SHEET, optimize=True)
    with open('src/atuendosAtlas.js', 'w') as f:
        f.write('// Generated by tools/atuendos.py: [x, y, w, h] in public/assets/armas.png.\n')
        f.write('// Forge icons of the Taíno and African outfits, armour 5 onwards.\n')
        f.write('export const outfitRects=' + str(rects).replace(' ', '') + ';\n')
    print(sheet.shape, rects)


if __name__ == '__main__':
    main()
