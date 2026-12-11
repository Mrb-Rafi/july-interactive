"""List the audio files in assets/audio/ so the page knows what it can play.

Usage:  python -I tools/sounds.py      (from the red_july folder)

Name each file after its cue (see SOUND.md), for example
assets/audio/helicopter-night.mp3. MP3 works everywhere; .m4a, .ogg
and .wav are also picked up. Writes assets/audio/manifest.json and
warns about files whose names are not known cues.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "assets" / "audio"
FORMATS = [".mp3", ".m4a", ".ogg", ".wav"]  # first match wins

CUES = [
    # backgrounds (looping)
    "day-city", "night", "helicopter-night", "blackout", "drone",
    "crowd-distant", "crowd-chant", "victory", "dawn",
    # one-offs
    "typing", "strike", "accept", "reject", "offline",
    "dial-ring", "dial-fail", "dial-connect", "phone-buzz",
    "slot-click", "profile-flip", "counter-tick", "notification",
    "stamp", "cheer-cut", "knock",
]


def main() -> None:
    AUDIO.mkdir(parents=True, exist_ok=True)
    found = {}
    for fmt in FORMATS:
        for f in sorted(AUDIO.glob(f"*{fmt}")):
            found.setdefault(f.stem, f.name)
    unknown = [n for n in found if n not in CUES]
    files = {n: found[n] for n in CUES if n in found}
    (AUDIO / "manifest.json").write_text(json.dumps({"files": files}, indent=2) + "\n", encoding="utf-8")
    print(f"{len(files)} of {len(CUES)} cues have a file.")
    for n in CUES:
        print(f"  {'x' if n in files else ' '} {n}")
    if unknown:
        print("Not a known cue (ignored):", ", ".join(unknown))


if __name__ == "__main__":
    main()
