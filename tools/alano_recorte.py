"""Cut the Spanish alano out of its reference photo (codixel step 1).

Reference: "Spanishalanored1.jpg" by Canarian, Wikimedia Commons,
CC BY-SA 4.0 (https://commons.wikimedia.org/wiki/File:Spanishalanored1.jpg).
The sprite drawn from it is shared under the same licence (ASSET_LICENSES.md).

  python3 -I tools/alano_recorte.py <photo.png> <out.png>

The dog is the warm-coloured body on a blue show floor. The handler's navy
trousers and the floor are cool; the leash is thin and goes with an opening;
the show rosette and its ribbon are painted over from the coat around them.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from PIL import ImageDraw

src, out = sys.argv[1], sys.argv[2]
img = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = img[..., 0], img[..., 1], img[..., 2]
H, W = r.shape
yy, xx = np.mgrid[0:H, 0:W]

# The show floor is strongly cyan; the coat picks up grey from it on the
# legs, so take everything that is not floor.
floor = (b - r > 45) & (g - r > 25)
trousers = (b > r + 8) & (r + g + b < 260)        # navy, behind the head
# Rosette (red, blue, cream ribbon) on the shoulder: an ellipse and a strip.
rosette = ((xx - 362) ** 2 / 30 ** 2 + (yy - 110) ** 2 / 30 ** 2 <= 1) | \
          ((xx > 338) & (xx < 372) & (yy > 125) & (yy < 250))
mask = ~floor & ~trousers & ~rosette
mask[yy < 40] = False                             # handler's hand and the leash end
mask = nd.binary_opening(mask, iterations=2)      # the leash
mask = nd.binary_closing(mask, iterations=3)
lab, n = nd.label(mask)
sizes = nd.sum(mask, lab, range(1, n + 1))
mask = lab == (1 + int(np.argmax(sizes)))
mask &= ~((xx > 455) & (yy > 140))                # trousers and shoe right of the muzzle
# Head and chest front, outlined by hand on a gridded zoom: the black
# muzzle sits in front of the navy trousers and cannot be told apart by
# colour, and the rosette hid the chest edge.
HEAD = [(396, 49), (415, 47), (435, 57), (450, 66), (462, 78), (472, 88), (481, 95),
        (485, 104), (482, 114), (470, 121), (462, 128), (455, 138), (440, 140),
        (420, 135), (405, 140), (388, 150), (376, 175), (360, 190), (338, 205),
        (325, 212), (330, 82), (355, 71), (385, 59)]
poly = Image.new('L', (W, H), 0)
ImageDraw.Draw(poly).polygon(HEAD, fill=1)
poly = np.asarray(poly).astype(bool)
mask = mask | poly
# Trousers showing above the muzzle are background, not dog.
mask &= ~(poly & trousers & (xx > 445) & (yy < 100))
mask = nd.binary_fill_holes(mask)

# Under the rosette: each row's coat runs from its left to right edge.
fill = mask & (rosette | (poly & floor) | (poly & trousers & (yy > 131)))
# Paint the filled pixels by diffusing the coat colour inward.
known = mask & ~fill
if len(sys.argv) > 3:
    dbg = img.copy(); dbg[fill] = [255, 0, 255]; dbg[~mask] = [0, 0, 0]
    Image.fromarray(dbg.astype(np.uint8)).save(sys.argv[3])
res = img.copy()
# Normalized convolution: a wide blur of the known coat divided by the blur
# of its mask, so the hole gets the smooth average of the fur around it.
k = known.astype(float)
num = np.dstack([nd.gaussian_filter(img[..., i] * k, 10) for i in range(3)])
den = nd.gaussian_filter(k, 10)[..., None]
res[fill] = (num / np.maximum(den, 1e-6))[fill]
rgba = np.dstack([res.clip(0, 255), mask * 255.0]).astype(np.uint8)
ys, xs = np.where(mask)
Image.fromarray(rgba).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)).save(out)
print('dog', xs.max() - xs.min() + 1, 'x', ys.max() - ys.min() + 1, 'px, filled', int(fill.sum()))
