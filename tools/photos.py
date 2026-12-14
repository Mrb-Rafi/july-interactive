"""Download the story's photos from Wikimedia Commons and make web sizes.

Usage:  python -I tools/photos.py          (from the red_july folder)
        python -I tools/photos.py --force  (download again even if cached)

For each photo it:
  1. downloads a 2400 px wide copy from Commons once, into tools/.cache/
  2. writes assets/photos/<slug>-<width>.webp and .jpg at 800, 1600 and 2400 px
  3. records each photo's size in assets/photos/manifest.json

All photos are CC BY-SA 4.0. Credits live in index.html next to each photo.
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "tools" / ".cache"
OUT = ROOT / "assets" / "photos"

WIDTHS = [800, 1600, 2400]
SOURCE_WIDTH = 2400
USER_AGENT = "RedJulyStoryPhotoFetcher/1.0 (static site build script)"

PHOTOS = {
    "one":       "Protest_in_Bangladesh_13.jpg",
    "cartridge": "Anti-discrimination_Students_Movement_covered_by_Project_Korikath_108.jpg",
    "headband":  "Moments_of_violence_during_anti-discrimination_student_protests_40.jpg",
    "slingshot": "Moments_of_violence_during_anti-discrimination_student_protests_19.jpg",
    "chair":     "Moments_of_violence_during_anti-discrimination_student_protests_10.jpg",
    "chanting":  "Moments_of_violence_during_anti-discrimination_student_protests_26.jpg",
    "police":    "Moments_of_violence_during_anti-discrimination_student_protests_17.jpg",
    "iconic":    "7.Bangladesh_quota_reform_movement_2024.jpg",
    "rally":     "People_celebrating_victory_after_one_point_movement_in_Malibag,_Dhaka_19.jpg",
    "champion":  "Children_playing_in_the_rice_mill.jpg",
}


def download(slug: str, filename: str, force: bool) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    dest = CACHE / f"{slug}.jpg"
    if dest.exists() and not force:
        return dest
    url = (
        "https://commons.wikimedia.org/wiki/Special:FilePath/"
        + urllib.parse.quote(filename)
        + f"?width={SOURCE_WIDTH}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as resp:
        dest.write_bytes(resp.read())
    time.sleep(1)  # be polite to Commons
    return dest


def build(slug: str, src: Path) -> dict:
    OUT.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        w, h = im.size
        made = []
        for target in WIDTHS:
            if target > w and target != WIDTHS[0]:
                continue  # never upscale, but always make the smallest size
            tw = min(target, w)
            th = round(h * tw / w)
            resized = im.resize((tw, th), Image.LANCZOS) if tw != w else im
            resized.save(OUT / f"{slug}-{target}.webp", "WEBP", quality=78, method=6)
            resized.save(OUT / f"{slug}-{target}.jpg", "JPEG", quality=80, optimize=True, progressive=True)
            made.append(target)
    return {"width": w, "height": h, "widths": made}


def main() -> None:
    force = "--force" in sys.argv
    manifest = {}
    for slug, filename in PHOTOS.items():
        src = download(slug, filename, force)
        manifest[slug] = {"file": filename, **build(slug, src)}
        m = manifest[slug]
        print(f"{slug:10} {m['width']}x{m['height']}  sizes {m['widths']}")
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
