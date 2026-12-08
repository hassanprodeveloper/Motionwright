"""Generate Motionwright's application and marketing image assets.

Run from docs/brand/source after make_kit.py (it reads the SVGs that script writes to ../kit):

    LOGO_SKILL_DIR=/path/to/logo-design python3 make_app_assets.py

Needs: fonttools, uharfbuzz, fonts/Manrope.ttf (SIL OFL), the `logo-design` skill's scripts/render_png.py
(any SVG-to-PNG renderer with the same arguments works), and macOS `iconutil` and `sips` for .icns and .bmp.
Every raster is rendered from an SVG saved in ../kit/app-src, so assets can be re-rendered after a change.
"""
import os, re, shutil, struct, subprocess, sys
sys.path.insert(0, ".")
from fontTools.varLib import instancer
from fontTools.ttLib import TTFont
from build import *  # noqa: F403  (palette, wordmark, tile_svg, symbol_tight_svg, f2, ...)

ROOT = os.path.abspath("../../..")
KIT = os.path.abspath("../kit")
SRC = f"{KIT}/app-src"
SKILL = os.environ.get("LOGO_SKILL_DIR")
if not SKILL:
    sys.exit("Set LOGO_SKILL_DIR to the logo-design skill folder (it contains scripts/render_png.py).")
for d in (SRC, f"{KIT}/social", f"{ROOT}/build", f"{ROOT}/resources", f"{ROOT}/src/renderer/public",
          f"{ROOT}/src/renderer/src/assets/brand", "tmp"):
    os.makedirs(d, exist_ok=True)

# ---------- helpers ----------
def mix(a, b, t):
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02X%02X%02X" % tuple(round(x + (y - x) * t) for x, y in zip(pa, pb))

def save(name, svg):
    path = f"{SRC}/{name}.svg"; open(path, "w").write(svg); return path

def render(svg, out, width, height=None):
    subprocess.run(["python3", f"{SKILL}/scripts/render_png.py", svg, "-o", out, "--width", str(width),
                    "--height", str(height or width)], check=True, stdout=subprocess.DEVNULL)

def embed(path, x, y, width):
    """Place another SVG file (its own viewBox) at x,y with a given width. Returns (markup, height)."""
    s = open(path).read()
    vb = re.search(r'viewBox="([\d.\- ]+)"', s).group(1); _, _, vw, vh = map(float, vb.split())
    inner = re.sub(r"<title>.*?</title>", "", re.sub(r"^<svg[^>]*>", "", s, flags=re.S)).rsplit("</svg>", 1)[0]
    h = width * vh / vw
    return f'<svg x="{f2(x)}" y="{f2(y)}" width="{f2(width)}" height="{f2(h)}" viewBox="{vb}">{inner}</svg>', h

ensure = "fonts/Manrope-500.ttf"
if not os.path.exists(ensure):
    instancer.instantiateVariableFont(TTFont("fonts/Manrope.ttf"), {"wght": 500}).save(ensure)
F500 = load_face(ensure)

def text(x, y, s, fs, fill, anchor="start"):
    g, w, cap = wordmark(s, fs, fill, fill, face=F500, nodes=False)
    if anchor == "middle": x -= w / 2
    return f'<g transform="translate({f2(x)} {f2(y)})">{g}</g>', w, cap

def curve(x0, y0, x1, y1, stroke, sw, r):
    """The brand motif: an ease-in-out path that ends in the ember ball."""
    dx = x1 - x0
    d = f"M{f2(x0)} {f2(y0)} C{f2(x0 + dx * .6)} {f2(y0)} {f2(x1 - dx * .6)} {f2(y1)} {f2(x1)} {f2(y1)}"
    return (f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{f2(sw)}" stroke-linecap="round"/>'
            f'<circle cx="{f2(x1)}" cy="{f2(y1)}" r="{f2(r)}" fill="{EMBER}"/>')

# ---------- 1. app icons ----------
icons = f"{KIT}/icons"
mac_big = save("icon-macos", tile_svg(1024, 0.224, 0.58, False, "macOS app icon", inset=100))
mac_small = save("icon-macos-small", tile_svg(1024, 0.224, 0.66, True, "macOS app icon, small cut", inset=100))
win_big, win_small = f"{icons}/app-icon.svg", f"{icons}/app-icon-small.svg"

iconset = "tmp/Motionwright.iconset"; shutil.rmtree(iconset, ignore_errors=True); os.makedirs(iconset)
for name, px in {"16x16": 16, "16x16@2x": 32, "32x32": 32, "32x32@2x": 64, "128x128": 128, "128x128@2x": 256,
                 "256x256": 256, "256x256@2x": 512, "512x512": 512, "512x512@2x": 1024}.items():
    render(mac_small if px <= 64 else mac_big, f"{iconset}/icon_{name}.png", px)
subprocess.run(["iconutil", "-c", "icns", iconset, "-o", f"{ROOT}/build/icon.icns"], check=True)

def write_ico(entries, path):
    n = len(entries); off = 6 + 16 * n; dirs = b""; data = b""
    for size, png in entries:
        wh = size if size < 256 else 0
        dirs += struct.pack("<BBBBHHII", wh, wh, 0, 0, 1, 32, len(png), off + len(data)); data += png
    open(path, "wb").write(struct.pack("<HHH", 0, 1, n) + dirs + data)
ico = []
for px in (16, 24, 32, 48, 64, 128, 256):
    p = f"tmp/ico-{px}.png"; render(win_small if px <= 48 else win_big, p, px); ico.append((px, open(p, "rb").read()))
write_ico(ico, f"{ROOT}/build/icon.ico")
render(win_big, f"{ROOT}/build/icon.png", 1024)       # Linux and general source
render(win_big, f"{ROOT}/resources/icon.png", 512)    # window icon (Windows, Linux, dev)

# ---------- 2. tray icons ----------
tray = save("tray-template", symbol_tight_svg("#000000", "#000000", small=True, title="Motionwright tray icon (macOS template)"))
render(tray, f"{ROOT}/resources/trayTemplate.png", 16); render(tray, f"{ROOT}/resources/trayTemplate@2x.png", 32)
trayw = save("tray-windows", tile_svg(64, 0.22, 0.80, True, "tray icon (Windows)"))
render(trayw, f"{ROOT}/resources/tray-win.png", 16); render(trayw, f"{ROOT}/resources/tray-win@2x.png", 32)

# ---------- 3. installer and disk image ----------
def sidebar():
    w, h = 164, 314
    sym, sh = embed(f"{KIT}/symbol/motionwright-symbol-reversed.svg", (w - 96) / 2, 40, 96)
    wm, wh = embed(f"{KIT}/wordmark/motionwright-wordmark-reversed.svg", 18, 160, w - 36)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="{INK}"/>'
            f'{sym}{wm}{curve(30, 262, 134, 232, mix(INK, PAPER, .12), 4, 7)}</svg>')
def header():
    w, h = 150, 57
    lock, lh = embed(f"{KIT}/lockup/motionwright-horizontal-color.svg", 12, 0, 126)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="#FFFFFF"/>'
            f'<g transform="translate(0 {f2((h - lh) / 2)})">{lock}</g></svg>')
def dmg():
    w, h = 540, 380
    lock, lh = embed(f"{KIT}/lockup/motionwright-horizontal-color.svg", (w - 190) / 2, 32, 190)
    t, tw, cap = text(w / 2, 318, "Drag Motionwright to Applications", 15, mix(PAPER, INK, .72), "middle")
    arrow = (f'<path d="M232 190 H306 M294 178 L308 190 L294 202" fill="none" stroke="{EMBER}" stroke-width="5" '
             f'stroke-linecap="round" stroke-linejoin="round"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="{PAPER}"/>'
            f'{lock}{arrow}{t}</svg>')
def to_bmp(png, bmp):
    """PNG to 24-bit BMP. sips writes top-down files; NSIS wants bottom-up, so flip the rows and the sign."""
    subprocess.run(["sips", "-s", "format", "bmp", png, "--out", bmp], check=True, stdout=subprocess.DEVNULL)
    d = bytearray(open(bmp, "rb").read()); off, w, h, bits = struct.unpack("<I", d[10:14])[0], *struct.unpack("<ii", d[18:26]), struct.unpack("<H", d[28:30])[0]
    if h < 0 and bits == 24:
        h = -h; row = (w * 3 + 3) // 4 * 4
        rows = [bytes(d[off + i * row: off + (i + 1) * row]) for i in range(h)]
        d[off:off + row * h] = b"".join(reversed(rows)); d[22:26] = struct.pack("<i", h)
        open(bmp, "wb").write(d)
sb = save("installer-sidebar", sidebar()); render(sb, "tmp/sidebar.png", 164, 314); to_bmp("tmp/sidebar.png", f"{ROOT}/build/installerSidebar.bmp")
hd = save("installer-header", header()); render(hd, "tmp/header.png", 150, 57); to_bmp("tmp/header.png", f"{ROOT}/build/installerHeader.bmp")
dm = save("dmg-background", dmg())
render(dm, f"{ROOT}/build/background.png", 540, 380); render(dm, f"{ROOT}/build/background@2x.png", 1080, 760)

# ---------- 4. banners (README, GitHub, social) ----------
LINES = ["Free, open-source motion graphics for creators.", "Renders and files stay on your computer."]
def banner(name, w, h, dark, left=0.08, lock_frac=0.46, deco=(0.62, 0.90)):
    bg, fg = (INK, PAPER) if dark else (PAPER, INK)
    lw = w * lock_frac; x = w * left; lh0 = lw / 4.868
    fs = round(lw * 0.062); gap = fs * 1.3; line_h = fs * 1.6
    block = lh0 + gap + fs + line_h; y0 = (h - block) / 2
    lock, lh = embed(f"{KIT}/lockup/motionwright-horizontal-{'reversed' if dark else 'color'}.svg", x, y0, lw)
    ty = y0 + lh + gap + 0.72 * fs
    t1, _, _ = text(x, ty, LINES[0], fs, mix(bg, fg, .85)); t2, _, _ = text(x, ty + line_h, LINES[1], fs, mix(bg, fg, .6))
    dec = curve(w * deco[0], h * .80, w * deco[1], h * .28, mix(bg, fg, .10 if dark else .08), h * .035, h * .052)
    return save(name, f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="{bg}"/>{dec}{lock}{t1}{t2}</svg>')
for name, w, h, dark, kw in [
    ("github-social-1280x640", 1280, 640, True, {}),
    ("og-image-1200x630", 1200, 630, False, dict(lock_frac=0.5, deco=(0.66, 0.90))),
    ("readme-banner-1600x400", 1600, 400, True, dict(lock_frac=0.36)),
    ("linkedin-banner-1584x396", 1584, 396, False, dict(lock_frac=0.36)),
    ("x-header-1500x500", 1500, 500, True, dict(left=0.30, lock_frac=0.30, deco=(0.74, 0.93))),
]:
    render(banner(name, w, h, dark, **kw), f"{KIT}/social/{name}.png", w, h)

# ---------- 5. in-app files ----------
brand = f"{ROOT}/src/renderer/src/assets/brand"
for f in ("lockup/motionwright-horizontal-color.svg", "lockup/motionwright-horizontal-reversed.svg",
          "symbol/motionwright-symbol-color.svg", "symbol/motionwright-symbol-reversed.svg"):
    shutil.copy(f"{KIT}/{f}", brand)
shutil.copy(f"{icons}/favicon.svg", f"{ROOT}/src/renderer/public/favicon.svg")
shutil.rmtree("tmp", ignore_errors=True)
print("app assets written")
