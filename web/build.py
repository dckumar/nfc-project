"""Builds web/index.html from web/src/template.html by embedding the logo images.
Run:  python3 web/build.py   (from the repo root)
"""
import base64, pathlib
root = pathlib.Path(__file__).parent
t = (root / "src/template.html").read_text()
for key, f in [("__HOUSEGOLD__", "house-gold.png"), ("__PAVILIONGOLD__", "pavilion-gold.png"), ("__HOUSE__", "house.png"), ("__PAVILION__", "pavilion.png"), ("__FLOUR__", "flourish.png")]:
    t = t.replace(key, "data:image/png;base64," + base64.b64encode((root / "assets" / f).read_bytes()).decode())
(root / "index.html").write_text(t)
(root.parent / "index.html").write_text(t)   # same card at the site root, for card.cedarhouse.in
print("Built web/index.html and index.html")
