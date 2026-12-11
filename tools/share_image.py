"""Make the social share image and the app icons.

Usage (from the red_july folder):   python -I tools/share_image.py

Needs Pillow and the Oswald and Plus Jakarta Sans TTF files in tools/.cache/fonts/
(from github.com/google/fonts, OFL). Writes:
  assets/share.jpg            1200 x 630, for link previews
  assets/icons/icon-180.png   home-screen icon
  assets/icons/icon-512.png
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "tools" / ".cache" / "fonts"
RED = (227, 38, 47)
INK = (11, 11, 12)


def font(name, size, weight):
    f = ImageFont.truetype(str(FONTS / name), size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def share():
    W, H = 1200, 630
    img = Image.open(ROOT / "assets" / "photos" / "one-1600.jpg").convert("RGB")
    scale = max(W / img.width, H / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    left, top = (img.width - W) // 2, (img.height - H) // 2
    img = img.crop((left, top, left + W, top + H))

    # Darken toward the left, where the words sit.
    shade = Image.new("L", (W, H))
    d = ImageDraw.Draw(shade)
    for x in range(W):
        d.line([(x, 0), (x, H)], fill=int(235 - 150 * (x / W)))
    img = Image.composite(Image.new("RGB", (W, H), INK), img, shade)

    d = ImageDraw.Draw(img)
    x = 72
    d.text((x, 96), "RED JULY", font=font("Oswald.ttf", 34, 600), fill=RED)
    title = font("Oswald.ttf", 104, 700)
    d.text((x, 150), "BULLETS, DEATHS", font=title, fill=(255, 255, 255))
    d.text((x, 270), "&", font=title, fill=RED)
    d.text((x + title.getlength("& "), 270), "WIKIMEDIANS", font=title, fill=(255, 255, 255))
    body = font("Jakarta.ttf", 30, 500)
    for i, line in enumerate(["How young photographers and editors kept", "documenting through Bangladesh’s July uprising."]):
        d.text((x, 420 + i * 42), line, font=body, fill=(236, 232, 226))
    small = font("Jakarta.ttf", 18, 500)
    d.text((x, H - 52), "An interactive story  ·  2024.korikath.org", font=small, fill=(200, 196, 190))
    credit = "Photo: Nahidhasan027, CC BY-SA 4.0"
    d.text((W - 32 - small.getlength(credit), H - 52), credit, font=small, fill=(200, 196, 190))
    img.save(ROOT / "assets" / "share.jpg", quality=86, optimize=True, progressive=True)


def icons():
    out = ROOT / "assets" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for size in (180, 512):
        s = size * 4  # draw large, then shrink for smooth edges
        im = Image.new("RGB", (s, s), INK)
        d = ImageDraw.Draw(im)
        r = s * 0.30
        d.ellipse([s / 2 - r, s / 2 - r, s / 2 + r, s / 2 + r], fill=RED)
        im.resize((size, size), Image.LANCZOS).save(out / f"icon-{size}.png", optimize=True)


if __name__ == "__main__":
    share()
    icons()
    print("Wrote assets/share.jpg and assets/icons/")
