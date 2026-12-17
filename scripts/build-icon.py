# Builds the app icons from a square source image (ochre Q on graphite). Run:
# python scripts/build-icon.py <source.png> assets/images <preview.png>
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
bg = im.getpixel((250, 250))
crop = im.crop((150, 150, 875, 875))
oc = max(crop.get_flattened_data(), key=lambda p: p[0])
# Alpha from the red channel, which separates ochre from graphite the most (keeps the anti-aliasing).
m = crop.getchannel("R").point(lambda r: max(0, min(255, round((r - bg[0]) * 255 / (oc[0] - bg[0])))))
m = m.crop(m.point(lambda v: 255 if v > 40 else 0).getbbox())
print("bg", bg, "ochre", oc, "Q size", m.size)
hexbg = "#%02x%02x%02x" % bg

def place(size, frac, color, bgcol=None):
    """Q scaled so its larger side is frac of the canvas, centred."""
    s = frac * size / max(m.size)
    q = m.resize((round(m.width * s), round(m.height * s)), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), bgcol + (255,) if bgcol else (0, 0, 0, 0))
    layer = Image.new("RGBA", q.size, color + (255,)); layer.putalpha(q)
    canvas.alpha_composite(layer, ((size - q.width) // 2, (size - q.height) // 2))
    return canvas

# Adaptive icon: 108dp canvas, 66dp safe circle -> keep the Q within ~45% of the canvas.
place(1024, 0.45, oc).save(f"{out}/android-icon-foreground.png")
place(1024, 0.45, (255, 255, 255)).save(f"{out}/android-icon-monochrome.png")
Image.new("RGBA", (1024, 1024), bg + (255,)).save(f"{out}/android-icon-background.png")
place(1024, 0.6, oc, bg).convert("RGB").save(f"{out}/icon.png")
place(48, 0.7, oc, bg).save(f"{out}/favicon.png")
place(432, 0.45, oc, bg).save(sys.argv[3])  # preview of the adaptive icon, uncropped
print(hexbg)
