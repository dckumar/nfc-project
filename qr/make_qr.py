"""Generates QR codes for the NFC card URL. Run: python3 qr/make_qr.py"""
import qrcode, qrcode.image.svg
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
URL = "https://card.cedarhouse.in"
HERE = Path(__file__).parent
ASSETS = HERE.parent / "web" / "assets"
GOLD = (201, 162, 39)

def qr(ec=qrcode.constants.ERROR_CORRECT_M, box=40, border=4, fill="black", back="white"):
    q = qrcode.QRCode(error_correction=ec, box_size=box, border=border)
    q.add_data(URL); q.make(fit=True)
    return q.make_image(fill_color=fill, back_color=back).convert("RGB")

def font(size, bold=False):
    for f in (["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"] if bold else ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]):
        try: return ImageFont.truetype(f, size)
        except OSError: pass
    return ImageFont.load_default()

# 1. Plain print (vector + high-res PNG)
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=4)
q.add_data(URL); q.make(fit=True)
q.make_image(image_factory=qrcode.image.svg.SvgPathFillImage).save(HERE / "cedar-card-qr.svg")
qr().resize((2000, 2000), Image.NEAREST).save(HERE / "cedar-card-qr.png")

# 2. Branded: Cedar "C" monogram in the centre (high error correction), caption below
base = qr(ec=qrcode.constants.ERROR_CORRECT_H, box=40).resize((1800, 1800), Image.NEAREST)
logo = Image.open(ASSETS / "house.png").convert("RGBA")
px = logo.load()
# cut just above the gold flourish so only the "C" monogram remains
cut = next(y for y in range(logo.height) if any(
    px[x, y][3] > 0 and px[x, y][0] > 150 and px[x, y][2] < 120 and px[x, y][0] - px[x, y][2] > 80 for x in range(logo.width)))
mono = logo.crop((0, 0, logo.width, cut - 4)); mono = mono.crop(mono.getbbox())
mono.thumbnail((260, 260))
pad = 40
badge = Image.new("RGBA", (mono.width + pad * 2, mono.height + pad * 2), (255, 255, 255, 255))
badge.paste(mono, (pad, pad), mono)
bx, by = (1800 - badge.width) // 2, (1800 - badge.height) // 2
base.paste(badge, (bx, by), badge)
card = Image.new("RGB", (1800, 2150), "white")
card.paste(base, (0, 0))
d = ImageDraw.Draw(card)
d.line([(700, 1830), (1100, 1830)], fill=GOLD, width=6)
for text, y, f in [("Scan or tap to connect", 1870, font(70, True)), ("card.cedarhouse.in", 1975, font(64))]:
    tw = d.textlength(text, font=f); d.text(((1800 - tw) / 2, y), text, fill="black", font=f)
card.save(HERE / "cedar-card-qr-branded.png")

# 3. Apple Watch: full-screen white background, QR as large as possible (Ultra 410x502 fits all models)
W, H = 410, 502
watch = Image.new("RGB", (W, H), "white")
wq = qr(box=10, border=2).resize((392, 392), Image.NEAREST)
watch.paste(wq, ((W - 392) // 2, 24))
d = ImageDraw.Draw(watch); f = font(26, True)
t = "card.cedarhouse.in"; d.text(((W - d.textlength(t, font=f)) / 2, 440), t, fill="black", font=f)
watch.save(HERE / "cedar-card-qr-watch.png")
print("done")
