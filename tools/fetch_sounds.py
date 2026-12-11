"""Build the first set of sounds for Red July from openly licensed files.

Usage (from the red_july folder):   python -I tools/fetch_sounds.py

- Downloads each pick from Wikimedia Commons into tools/.cache/audio/.
- Makes it mono, halves the sample rate, cuts the part named in PICKS,
  evens out the loudness and, for background sounds, makes a seamless loop.
- Generates the phone sounds and a few small cues from plain tones
  (our own work, released as CC0).
- Writes assets/audio/<cue>.mp3 (via ffmpeg; WAV if ffmpeg is missing), assets/audio/CREDITS.md and the manifest.

Only public domain, CC0, CC BY, CC BY-SA or Commons {{Attribution}} files are
accepted: the script stops if a pick's licence is anything else.
To change a sound, edit PICKS (or delete a line) and run the script again.
"""
import array
import json
import math
import random
import re
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "tools" / ".cache" / "audio"
OUT = ROOT / "assets" / "audio"
UA = {"User-Agent": "red-july-build/1.0 (static site build script)"}
OK_LICENCE = re.compile(r"^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+|Attribution)$", re.I)
RATE = 22050

# cue: (Commons file, start s, length s, kind)   kind: "loop" or "shot"
PICKS = {
    "day-city":      ("Sagetyrtle - citystreet3 (cc0) (freesound).mp3", 20, 40, "loop"),
    "night":         ("Night original format.wav", 0, 28, "loop"),
    "blackout":      ("Air conditioner hum (Gravity Sound).wav", 1, 12, "loop"),
    "drone":         ("Drone (Gravity Sound).wav", 5, 45, "loop"),
    "crowd-distant": ("360703 eguobyte large-crowd-medium-distance-stereo.wav", 3, 45, "loop"),
    # Slogans at the University of Rajshahi, 14 July 2024 (NeuralNomad, CC BY-SA 4.0)
    "crowd-chant":   ("Quota Reform Movement 2024 - University of Rajshahi.webm", 0, 19, "loop"),
    "victory":       ("F1-Race-Crowd-Applause-Air-Horns.wav", 0, 27, "loop"),
    "dawn":          ("Forest ambience (Gravity Sound).wav", 0, 32, "loop"),
    "typing":        ("Soft laptop keyboard-wxA-2.wav", 0, 3.5, "loop"),
    "accept":        ("Accept 4 (Gravity Sound).wav", 0, 0.4, "shot"),
    "reject":        ("Hollow hit 2 (Gravity Sound).wav", 0, 0.6, "shot"),
    "offline":       ("Static B.wav", 0, 1.6, "shot"),
    "slot-click":    ("Hit 1 (Gravity Sound).wav", 0, 0.15, "shot"),
    "counter-tick":  ("Deep hit (Gravity Sound).wav", 0, 1.2, "shot"),
    "notification":  ("Notification 3 (Gravity Sound).wav", 0, 0.4, "shot"),
    "stamp":         ("Smack stick once (Gravity Sound).wav", 0, 0.6, "shot"),
    "knock":         ("Knock on door.wav", 0, 3.7, "shot"),
    "cheer-cut":     ("277021 sandermotions applause-2.wav", 0, 5, "shot"),
}
# The helicopter is laid over the night crickets.
HELICOPTER = "Helicopter flying overhead.wav"
# Chanting in Rangpur, heard muffled from a rooftop, laid over the distant crowd.
ROOFTOP = "Student protester demanding step-down of Sheikh Hasina in Rangpur Sadar.webm"
# ffmpeg filters for video sound: muffled and with a little echo, as if from the street below.
FAR = "lowpass=f=1100,aecho=0.8:0.6:60|140:0.35|0.2"

# Loudness targets (RMS, dBFS). The page sets the final mix on top of this.
TARGET = {"loop": -20.0, "shot": -16.0}


# ---------- Commons ----------
def api(params):
    params = dict(params, format="json", formatversion="2")
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(5):
        try:
            time.sleep(1.5)
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception as e:  # rate limits and timeouts: wait and retry
            print("  retrying:", e)
            time.sleep(10 * (i + 1))
    raise RuntimeError("Commons did not answer")


def info(title):
    d = api({"action": "query", "titles": "File:" + title, "prop": "imageinfo",
             "iiprop": "url|extmetadata", "iiextmetadatafilter": "LicenseShortName|LicenseUrl|Artist"})
    p = d["query"]["pages"][0]
    ii = p["imageinfo"][0]
    em = ii["extmetadata"]
    lic = em.get("LicenseShortName", {}).get("value", "")
    if not OK_LICENCE.match(lic.strip()):
        sys.exit(f"Refusing {title}: licence '{lic}' is not an open licence we accept.")
    artist = re.sub(r"<[^>]+>", "", em.get("Artist", {}).get("value", "")).strip() or "Unknown"
    return {"title": title, "url": ii["url"], "page": ii["descriptionurl"], "licence": lic,
            "licence_url": em.get("LicenseUrl", {}).get("value", ""), "author": artist}


def download(meta):
    CACHE.mkdir(parents=True, exist_ok=True)
    dest = CACHE / re.sub(r"[^\w.-]+", "_", meta["title"])
    if not dest.exists():
        for i in range(5):
            try:
                time.sleep(1.5)
                with urllib.request.urlopen(urllib.request.Request(meta["url"], headers=UA), timeout=120) as r:
                    dest.write_bytes(r.read())
                break
            except Exception as e:
                print("  retrying download:", e)
                time.sleep(10 * (i + 1))
    return dest


# ---------- audio ----------
def read_wav(path):
    """Return (mono float samples in -1..1, sample rate). Handles 8/16/24/32-bit PCM."""
    with wave.open(str(path), "rb") as w:
        ch, width, rate, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if width == 1:
        vals = [(b - 128) / 128 for b in raw]
    elif width == 2:
        a = array.array("h"); a.frombytes(raw); vals = [v / 32768 for v in a]
    elif width == 3:
        vals = [int.from_bytes(raw[i:i + 3], "little", signed=True) / 8388608 for i in range(0, len(raw), 3)]
    elif width == 4:
        a = array.array("i"); a.frombytes(raw); vals = [v / 2147483648 for v in a]
    else:
        raise ValueError(f"{path.name}: unsupported sample width {width}")
    mono = [sum(vals[i:i + ch]) / ch for i in range(0, len(vals), ch)] if ch > 1 else vals
    return mono, rate


def resample(x, rate):
    """Bring to RATE: average pairs when the source is about twice as fast, else linear."""
    if rate == RATE:
        return x
    if rate in (44100, 48000):
        x = [(x[i] + x[i + 1]) / 2 for i in range(0, len(x) - 1, 2)]
        rate //= 2
        if rate == RATE:
            return x
    step = rate / RATE
    out, pos = [], 0.0
    while pos < len(x) - 1:
        i = int(pos); f = pos - i
        out.append(x[i] * (1 - f) + x[i + 1] * f)
        pos += step
    return out


def rms_db(x):
    r = math.sqrt(sum(v * v for v in x) / max(1, len(x)))
    return 20 * math.log10(r) if r > 0 else -120


def normalise(x, target_db):
    gain = 10 ** ((target_db - rms_db(x)) / 20)
    peak = max(abs(v) for v in x) or 1
    gain = min(gain, 0.89 / peak)  # keep peaks below about -1 dBFS
    return [v * gain for v in x]


def fade(x, fin=0.005, fout=0.02):
    n_in, n_out = int(RATE * fin), int(RATE * fout)
    x = list(x)
    for i in range(min(n_in, len(x))):
        x[i] *= i / n_in
    for i in range(min(n_out, len(x))):
        x[-1 - i] *= i / n_out
    return x


def seamless(x, overlap_s=1.5):
    """Crossfade the tail into the head so the sound loops without a seam."""
    n = min(int(RATE * overlap_s), len(x) // 4)
    body, tail = x[:-n], x[-n:]
    for i in range(n):
        t = i / n
        body[i] = body[i] * math.sin(t * math.pi / 2) + tail[i] * math.cos(t * math.pi / 2)
    return body


def write_wav(path, x):
    a = array.array("h", (max(-32767, min(32767, int(v * 32767))) for v in x))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(a.tobytes())


def video_audio(path, af=None):
    """Pull a video's sound out as a mono WAV with ffmpeg."""
    exe = find_ffmpeg()
    if not exe:
        sys.exit("ffmpeg is needed for sounds taken from videos.")
    out = path.with_suffix(".audio.wav")
    cmd = [exe, "-y", "-loglevel", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(RATE)]
    if af:
        cmd += ["-af", af]
    subprocess.run(cmd + [str(out)], check=True)
    return out


def source(meta, af=None):
    path = download(meta)
    return path if path.suffix.lower() == ".wav" and not af else video_audio(path, af)


def cut(path, start, length):
    x, rate = read_wav(path)
    x = resample(x, rate)
    a = int(start * RATE)
    return x[a:a + int(length * RATE)]


# ---------- our own sounds (CC0) ----------
def tone(freqs, secs, amp=0.3):
    return [amp * sum(math.sin(2 * math.pi * f * i / RATE) for f in freqs) / len(freqs) for i in range(int(secs * RATE))]


def silence(secs):
    return [0.0] * int(secs * RATE)


def own_sounds():
    rnd = random.Random(7)
    s = {}
    # Ringback as heard by a caller in Bangladesh: 425 Hz, 1 s on, 4 s off (shortened to 3 s off).
    s["dial-ring"] = fade(tone([425], 1.0), 0.01, 0.01) + silence(3.0)
    # Network busy: 425 Hz, 0.35 s on / 0.35 s off, three times.
    beep = fade(tone([425], 0.35), 0.01, 0.01)
    s["dial-fail"] = (beep + silence(0.35)) * 3
    # Call connecting: a short line click.
    click = [rnd.uniform(-1, 1) * math.exp(-i / (RATE * 0.004)) * 0.7 for i in range(int(RATE * 0.06))]
    s["dial-connect"] = click + silence(0.05) + [v * 0.5 for v in click]
    # Phone vibrating once: a 170 Hz buzz, rough and slightly uneven.
    buzz = []
    for i in range(int(RATE * 0.45)):
        t = i / RATE
        buzz.append(0.5 * math.copysign(1, math.sin(2 * math.pi * 170 * t)) * (0.6 + 0.4 * math.sin(2 * math.pi * 23 * t)))
    s["phone-buzz"] = fade(buzz, 0.01, 0.05)
    # Pen stroke: filtered noise that swells and fades.
    pen, prev = [], 0.0
    n = int(RATE * 0.35)
    for i in range(n):
        prev = prev * 0.6 + rnd.uniform(-1, 1) * 0.4
        pen.append(prev * math.sin(math.pi * i / n) ** 0.7 * 0.6)
    s["strike"] = pen
    # Profile turning red: a very soft, low pop.
    s["profile-flip"] = [0.5 * math.sin(2 * math.pi * (300 - 120 * i / (RATE * 0.08)) * i / RATE) * math.exp(-i / (RATE * 0.025))
                         for i in range(int(RATE * 0.08))]
    return s


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    credits = []
    for pattern in ("*.wav", "*.mp3"):
        for old in OUT.glob(pattern):
            old.unlink()

    for cue, (title, start, length, kind) in PICKS.items():
        print(f"{cue}: {title}")
        meta = info(title)
        x = cut(source(meta), start, length + (1.5 if kind == "loop" else 0))
        if cue == "crowd-distant":
            rmeta = info(ROOFTOP)
            far = cut(source(rmeta, FAR), 0, 23)
            far = normalise(far, -21)
            x = normalise(x, -25)
            for i in range(len(x)):
                x[i] += far[i % len(far)] * (0.5 + 0.5 * math.sin(math.pi * (i % len(far)) / len(far)))
            credits.append(("crowd-distant", rmeta))
        if cue == "night":
            # Keep a plain copy for the helicopter mix below.
            night_raw = list(x)
        if kind == "loop":
            x = seamless(x)
        x = fade(normalise(x, TARGET[kind]), 0.003 if kind == "shot" else 0, 0.02 if kind == "shot" else 0)
        write_wav(OUT / f"{cue}.wav", x)
        credits.append((cue, meta))

    # helicopter-night: the crickets with a helicopter passing over, twice.
    print("helicopter-night: " + HELICOPTER + " over the night crickets")
    heli_meta = info(HELICOPTER)
    heli, rate = read_wav(download(heli_meta))
    heli = fade(resample(heli, rate), 1.5, 2.5)
    heli = normalise(heli, -17)
    bed = normalise(list(night_raw), -24)
    for offset in (1.0, 15.0):
        a = int(offset * RATE)
        for i, v in enumerate(heli):
            if a + i < len(bed):
                bed[a + i] += v
    write_wav(OUT / "helicopter-night.wav", seamless(bed))
    credits.append(("helicopter-night", heli_meta))
    credits.append(("helicopter-night", info(PICKS["night"][0])))

    for cue, x in own_sounds().items():
        print(f"{cue}: made from tones")
        write_wav(OUT / f"{cue}.wav", normalise(x, TARGET["shot"]))
        credits.append((cue, None))

    lines = ["# Sound credits", "",
             "Every sound is openly licensed. Made by `tools/fetch_sounds.py`; edit PICKS there to change a sound.",
             "Files were cut, mixed to mono, resampled and levelled for the site.", "",
             "| Cue | File | Author | Licence | Source |", "|---|---|---|---|---|"]
    for cue, m in sorted(credits, key=lambda c: c[0]):
        if m is None:
            lines.append(f"| `{cue}` | Made from tones for this site | Red July | CC0 | tools/fetch_sounds.py |")
        else:
            lines.append(f"| `{cue}` | {m['title']} | {m['author']} | {m['licence']} | {m['page']} |")
    (OUT / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (OUT / "credits.json").write_text(json.dumps(
        [{"cue": c, **({"title": m["title"], "author": m["author"], "licence": m["licence"],
                        "licence_url": m["licence_url"], "page": m["page"]} if m else {"own": True})}
         for c, m in credits], indent=2) + "\n", encoding="utf-8")

    to_mp3()
    subprocess.run([sys.executable, "-I", str(ROOT / "tools" / "sounds.py")], check=True)
    end_card()


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    base = Path.home() / "AppData" / "Local" / "Microsoft" / "WinGet" / "Packages"
    found = sorted(base.glob("Gyan.FFmpeg*/*/bin/ffmpeg.exe"))
    return str(found[-1]) if found else None


def to_mp3():
    """Turn every WAV into a mono MP3 (much smaller) and remove the WAV. Kept as WAV if ffmpeg is missing."""
    exe = find_ffmpeg()
    if not exe:
        print("ffmpeg not found: keeping WAV files.")
        return
    loops = {c for c, (_, _, _, k) in PICKS.items() if k == "loop"} | {"helicopter-night"}
    for wav in sorted(OUT.glob("*.wav")):
        rate = "96k" if wav.stem in loops else "80k"
        subprocess.run([exe, "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1",
                        "-codec:a", "libmp3lame", "-b:a", rate, str(wav.with_suffix(".mp3"))], check=True)
        wav.unlink()
    print("Converted to MP3 with", exe)


def end_card():
    """Write the sound credits onto the end card in index.html, between the markers."""
    from html import escape
    items = json.loads((OUT / "credits.json").read_text(encoding="utf-8"))
    seen, rows, own = set(), [], False
    for c in sorted(items, key=lambda c: c.get("title", "")):
        if c.get("own"):
            own = True
            continue
        if c["title"] in seen:
            continue
        seen.add(c["title"])
        name = re.sub(r"\s*\(Gravity Sound\)|\.(wav|ogg|mp3|flac|webm|ogv)$|^\d+\s+\w+\s+", "", c["title"]).replace("-", " ")
        name = re.sub(r"\((cc0|cc[- ]by(?:[- ]sa)?|freesound)\)", "", name, flags=re.I)
        name = re.sub(r"\s+", " ", name).strip()
        lic = escape(c["licence"])
        lic_html = f'<a href="{escape(c["licence_url"])}">{lic}</a>' if c.get("licence_url") else lic
        rows.append(f'      <li><a href="{escape(c["page"])}">{escape(name)}</a>: {escape(c["author"])}, {lic_html}</li>')
    block = ['    <h2 class="credits-title">Sound credits</h2>', '    <ul class="credits">'] + rows + ['    </ul>']
    if own:
        block.append('    <p class="licence">The phone tones and a few small sounds were made for this site and are released under CC0.</p>')
    page = ROOT / "index.html"
    html = page.read_text(encoding="utf-8")
    html = re.sub(r"(<!-- sound-credits:start -->\n).*?(\s*<!-- sound-credits:end -->)",
                  lambda m: m.group(1) + "\n".join(block) + "\n    <!-- sound-credits:end -->", html, flags=re.S)
    page.write_text(html, encoding="utf-8")
    print(f"End card: {len(rows)} sound credits.")


if __name__ == "__main__":
    if "--credits-only" in sys.argv:
        end_card()
    else:
        main()
