# Red July: Bullets, Deaths & Wikimedians

An interactive story about how a community of young photographers and editors kept documenting, and kept each other alive, through Bangladesh's July uprising in 2024.

Live at **https://2024.korikath.org**.

## How it is built

A single static page: plain HTML, CSS and JavaScript, with no framework and no build step. The full story is in `index.html` and reads without JavaScript; the scripts in `assets/js/` only add the interactions, the date counter and sound.

- `assets/js/story.js`: the scroll engine (themes, dates, connection meter, progress).
- `assets/js/scenes/`: one file per group of scenes.
- `assets/js/sound.js`: background sounds and one-off cues. See `SOUND.md`.

## Running it locally

```
python -m http.server 8093
```

Then open http://localhost:8093.

## Tools

Run these from this folder. They need Python 3; the sound tool also needs ffmpeg.

- `python -I tools/photos.py`: downloads the photos from Wikimedia Commons and makes the 800, 1600 and 2400 px sizes.
- `python -I tools/fetch_sounds.py`: builds every sound from openly licensed files and writes the sound credits.
- `python -I tools/sounds.py`: refreshes `assets/audio/manifest.json` after adding or removing a sound by hand.
- `python -I tools/share_image.py`: makes the link-preview image and the icons.
- `python -I tools/worldmap.py`: rebuilds the dotted world map from Natural Earth data.

## Credits

All photos are from Wikimedia Commons under CC BY-SA 4.0. All sounds are under open licences (public domain, CC0, CC BY or CC BY-SA). The full credits are on the story's end card and in `assets/audio/CREDITS.md`.
