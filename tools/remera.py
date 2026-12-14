"""Yaí kneeling in a canoe and paddling with a nahe (Taíno paddle).

Builds public/assets/remera.png from her idle frame in public/assets/yai.png:
frame 0 is her body with the hanging arms removed (drawn between the canoe's
interior and its near side, so the hull hides her from the hips down);
frames 1-4 are the arms and paddle for one stroke (drawn in front of the
near side). Arms and paddle are painted on the same 6 px grid as the
source pixel art. Run: python3 tools/remera.py
"""
import math
from PIL import Image, ImageDraw

SRC = 'public/assets/yai.png'
OUT = 'public/assets/remera.png'
IDLE = (67, 26, 155, 275)   # idle frame 0 in the yai atlas
PX = 6                      # source pixels per art pixel
OFF = 16                    # art pixels of room behind her for the stroke
COLS, ROWS = 58, 50         # frame size in art pixels
W, H = COLS * PX, ROWS * PX

INK = (40, 18, 22, 255)
SKIN = (238, 136, 52, 255)
SKIN_DARK = (178, 88, 38, 255)
WOOD = (190, 120, 58, 255)
WOOD_DARK = (118, 66, 32, 255)
WOOD_LIGHT = (232, 174, 100, 255)

def keyed(img):
    img = img.convert('RGBA')
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, _ = px[x, y]
            if r > 170 and b > 150 and g < 110:
                px[x, y] = (0, 0, 0, 0)
    return img

def body():
    src = keyed(Image.open(SRC).crop((IDLE[0], IDLE[1], IDLE[0] + IDLE[2], IDLE[1] + IDLE[3])))
    px = src.load()
    # Remove both hanging arms; the new ones hold the paddle.
    for y in range(84, 200):
        for x in range(src.width):
            if x < 77 or x >= 129:
                px[x, y] = (0, 0, 0, 0)
    # The hull hides everything below the hips.
    for y in range(196, src.height):
        for x in range(src.width):
            px[x, y] = (0, 0, 0, 0)
    # Close the torso sides where the arms were with the dark outline.
    for y in range(84, 196):
        row = [x for x in range(src.width) if px[x, y][3]]
        if not row:
            continue
        for x in range(row[0], min(row[0] + 5, src.width)):
            px[x, y] = INK
        for x in range(max(row[-1] - 4, 0), row[-1] + 1):
            px[x, y] = INK
    frame = Image.new('RGBA', (W, H))
    frame.paste(src, (OFF * PX, 0), src)
    return frame

def ik(shoulder, hand, upper=7.5, fore=7.5):
    """Elbow for a two-bone arm, bent down and back."""
    sx, sy = shoulder
    hx, hy = hand
    d = min(math.dist(shoulder, hand), upper + fore - .01)
    a = math.atan2(hy - sy, hx - sx)
    b = math.acos((upper * upper + d * d - fore * fore) / (2 * upper * d))
    options = [(sx + upper * math.cos(a + s * b), sy + upper * math.sin(a + s * b)) for s in (1, -1)]
    return max(options, key=lambda p: p[1])

def limb(d, points, width):
    d.line(points, fill=INK, width=width + 2, joint='curve')
    d.line([(x, y + .6) for x, y in points], fill=SKIN_DARK, width=width, joint='curve')
    d.line([(x, y - .4) for x, y in points], fill=SKIN, width=max(1, width - 1), joint='curve')

def paddle(d, top, direction, length=34, blade=11):
    dx, dy = direction
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    end = (top[0] + dx * length, top[1] + dy * length)
    neck = (top[0] + dx * (length - blade), top[1] + dy * (length - blade))
    d.line([top, end], fill=INK, width=4)
    # The nahe blade: long, leaf shaped, widest two thirds down.
    px_, py_ = -dy, dx
    widest = (neck[0] + dx * blade * .62, neck[1] + dy * blade * .62)
    poly = [neck, (widest[0] + px_ * 3, widest[1] + py_ * 3), end,
            (widest[0] - px_ * 3, widest[1] - py_ * 3)]
    d.polygon(poly, fill=WOOD, outline=INK)
    d.line([top, neck], fill=WOOD, width=2)
    d.line([(neck[0] + px_ * .8, neck[1] + py_ * .8), (end[0] + px_ * .4, end[1] + py_ * .4)], fill=WOOD_LIGHT, width=1)
    d.line([(top[0] - dx, top[1] - dy), (top[0] + dx, top[1] + dy)], fill=WOOD_DARK, width=3)  # grip
    return lambda t: (top[0] + dx * t, top[1] + dy * t)

def hand(d, p):
    x, y = p
    d.rectangle([x - 1.5, y - 1.5, x + 1.5, y + 1.5], fill=INK)
    d.rectangle([x - .5, y - .5, x + .5, y + .5], fill=SKIN)

# Shoulders in art pixels (frame coordinates). Facing right.
BACK, FRONT = (OFF + 19, 14), (OFF + 15, 15)
STROKE = [  # top grip, shaft direction: reach, pull, exit, recover
    ((OFF + 27, 11), (.45, 1)),
    ((OFF + 25, 10), (0, 1)),
    ((OFF + 27, 9), (-.35, 1)),
    ((OFF + 26, 8), (.7, .9)),
]

def arms(top, direction):
    layer = Image.new('RGBA', (COLS, ROWS))
    d = ImageDraw.Draw(layer)
    at = paddle(d, top, direction)
    low = at(12)
    grip = at(0)
    # The top hand's arm sits behind the shaft; the low hand's in front.
    limb(d, [BACK, ik(BACK, grip), grip], 3)
    at = paddle(d, top, direction)
    limb(d, [FRONT, ik(FRONT, low), low], 3)
    hand(d, grip)
    hand(d, low)
    return layer.resize((W, H), Image.NEAREST)

def main():
    sheet = Image.new('RGBA', (W * 5, H))
    sheet.paste(body(), (0, 0))
    for i, (top, direction) in enumerate(STROKE):
        sheet.paste(arms(top, direction), (W * (i + 1), 0))
    sheet.save(OUT)
    # Anchor: her heel line in the idle frame sits at x = .61 of 155 px.
    print(OUT, sheet.size, 'frame', (W, H), 'anchor', round((OFF * PX + 155 * .61) / W, 3))

if __name__ == '__main__':
    main()
