"""Builds home-screen icons for the card PWA and the admin PWA from the Cedar "C" monogram."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parent.parent
logo = Image.open(ROOT / "web/assets/house.png").convert("RGBA")
px = logo.load()
cut = next(y for y in range(logo.height) if any(
    px[x, y][3] > 0 and px[x, y][0] > 150 and px[x, y][2] < 120 and px[x, y][0] - px[x, y][2] > 80 for x in range(logo.width)))
mono = logo.crop((0, 0, logo.width, cut - 4)); mono = mono.crop(mono.getbbox())
GOLD = (226, 182, 22, 255)

def tint(img, rgb):
    out = Image.new("RGBA", img.size, rgb[:3] + (0,))
    out.putalpha(img.getchannel("A"))
    return out

def font(size):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
        try: return ImageFont.truetype(f, size)
        except OSError: pass
    return ImageFont.load_default()

def icon(kind, S=1024):
    bg = (255, 255, 255, 255) if kind == "card" else (17, 17, 17, 255)
    im = Image.new("RGBA", (S, S), bg)
    d = ImageDraw.Draw(im)
    m = mono if kind == "card" else tint(mono, GOLD)
    box = int(S * (0.40 if kind == "card" else 0.34)); k = box / max(m.size); m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
    y = (S - m.height) // 2 - (0 if kind == "card" else int(S * 0.05))
    im.paste(m, ((S - m.width) // 2, y), m)
    r = int(S * 0.33)  # gold ring, inside the maskable safe zone (40% radius)
    d.ellipse((S/2 - r, S/2 - r, S/2 + r, S/2 + r), outline=GOLD, width=max(2, S // 90))
    if kind == "admin":
        f = font(int(S * 0.055)); t = "ADMIN"
        d.text(((S - d.textlength(t, font=f)) / 2, S / 2 + r * 0.55), t, fill=GOLD, font=f)
    return im.convert("RGB")

for kind, folder in [("card", ROOT / "pwa"), ("admin", ROOT / "admin")]:
    big = icon(kind)
    for s in (512, 192, 180):
        name = "apple-touch-icon.png" if s == 180 else f"icon-{s}.png"
        big.resize((s, s), Image.LANCZOS).save(folder / name, optimize=True)
print("ok")
