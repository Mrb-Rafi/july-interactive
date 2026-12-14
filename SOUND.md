# Red July: sound cues

Sound is **on by default**. Browsers don't allow a page to play sound until the reader has tapped, clicked or pressed a key, so it starts at that first touch. A **Sound on / Sound off** button sits in the bottom-left corner. Muting is remembered on that device.

## The current set

Every cue has a first-draft sound, chosen by Claude for you to correct. The full list, with authors and licences, is in `assets/audio/CREDITS.md`, and the same credits appear on the end card.
- **Sources:** openly licensed recordings from Wikimedia Commons, mostly the Gravity Sound pack (CC BY 4.0) plus CC0 and CC BY-SA field recordings.
- **Made for this site (CC0):** the phone sounds (ringing, network busy, connecting, vibrating), the pen stroke and the soft "pop" for the profiles. These are built from plain tones. The ringing uses the 425 Hz tone heard on calls in Bangladesh.
- **Rebuilding:** `tools/fetch_sounds.py` downloads, trims, levels and loops everything, then writes the credits. To swap a sound, change its line in `PICKS` and run:

  ```
  python -I tools/fetch_sounds.py
  ```

  The script refuses any file whose licence isn't public domain, CC0, CC BY, CC BY-SA or the Commons "Attribution" licence.
- **Real protest sound:** Scene 11 uses the slogans chanted at the University of Rajshahi on 14 July 2024 (NeuralNomad, CC BY-SA 4.0). Scene 10 uses chanting in Rangpur (Utsab, CC BY-SA 4.0), muffled as if heard from a rooftop, over a distant crowd. Both come from videos on Commons; the script takes their sound with ffmpeg.
- **File format:** mono MP3, about 3.5 MB in total. The script needs ffmpeg (installed with winget as Gyan.FFmpeg).

## How to add a sound

1. Name the file after its cue, for example `helicopter-night.mp3`.
2. Put it in `assets/audio/`.
3. From the `red_july` folder, run:

   ```
   python -I tools/sounds.py
   ```

   This updates `assets/audio/manifest.json` and shows which cues have a file.

No code changes are needed. To remove a sound, delete the file and run the script again.

**Format:** MP3 works in every browser. `.m4a`, `.ogg` and `.wav` are also picked up, but WAV files are large. A good target is 128 kbps stereo for backgrounds and 96 kbps mono for short one-offs.

**Loudness:** export everything at a similar loudness. The site sets its own mix levels (shown below), so don't bake quietness into the files.

---

## Background sounds (looping)

Each one loops while its scene is on screen. When the reader moves between scenes, the old sound fades out and the new one fades in over 1.5 seconds. Make them loop cleanly, with no click at the join.

| Cue | Plays in | What it should feel like | Length | Mix |
|---|---|---|---|---|
| `day-city` | 01 "Something interesting", 02 Who they are | An ordinary daytime city at a distance. Calm, before anything happens. | 30–60 s | 35% |
| `night` | 03 Nights, 05 Hiding who you are, 06 The marked doors, 12 The night lies | A tense, quiet night. Very distant, occasional shots; a dog; wind. Mostly silence. | 60–90 s | 45% |
| `helicopter-night` | 04 The helicopter | Night with a low helicopter overhead, slowly passing, then coming back. | 30–60 s | 55% |
| `blackout` | 07 Blackout, 08 Seventeen countries | Near-silence: room tone, a fridge hum, a clock. The sound of being cut off. | 30–60 s | 40% |
| `drone` | 09 Mahmudur and the memory card | A low, sustained, uneasy tone. No melody. | 30–60 s | 40% |
| `crowd-distant` | 10 Rayhan on the rooftop | A crowd heard from a rooftop: far away, with surges. | 45–90 s | 45% |
| `crowd-chant` | 11 Red July | A crowd chanting together, growing in strength. | 30–60 s | 50% |
| `victory` | 14 July 36, and 15 Where the photo went | Celebration in the streets: cheering, horns, release. | 30–60 s | 50% |
| `dawn` | 15 What they learned, Closing | Early morning: birds, a quiet street waking up. Gentle and open. | 45–90 s | 35% |

The cover (00) and the flashback (13) have no background, on purpose. They are silent apart from their one-offs.

## One-off sounds

These play once, at the moment described, over the background.

| Cue | When it plays | What it should be | Length | Mix |
|---|---|---|---|---|
| `typing` | While a chat message types itself (01, Closing). Loops until typing stops. | Soft phone-keyboard taps. Should loop cleanly. | 2–4 s | 35% |
| `strike` | The reader crosses out "interesting" (01) | A pen stroke or scratch through a word. | < 1 s | 70% |
| `accept` | The prescription goes in the pocket (05); a mark joins a group (06) | A soft, quiet "yes": a click or tap. | < 0.5 s | 70% |
| `reject` | An item is refused (05); marks don't match (06) | A muted "no": a low thud or buzz. | < 0.5 s | 70% |
| `offline` | The reader presses "Wait for a signal" (07) | A short burst of static or dead line. | 1–2 s | 70% |
| `dial-ring` | While calling Dad (07). Loops until the call ends. | A phone ringing tone, heard from the caller's side. | 2–3 s | 70% |
| `dial-fail` | The first call fails (07) | A network-busy tone, or the call dropping. | 1–2 s | 70% |
| `dial-connect` | The second call connects (07) | The click of a call connecting. No voice. | < 1 s | 70% |
| `phone-buzz` | Each of the three named missed calls lights up (08) | A phone vibrating once. | < 1 s | 70% |
| `slot-click` | The reader taps the camera (09) | A small empty click: a card slot with nothing in it. | < 0.5 s | 70% |
| `profile-flip` | Black circles turn red (11). Plays on every fourth flip, so it doesn't overwhelm. | A very soft tap or pop. | < 0.3 s | 25% |
| `counter-tick` | Each step of July 31 → 36 (11) | A heavy, stamp-like tick, like a calendar page or a drumbeat. | < 1 s | 60% |
| `knock` | Scene 06 comes into view, and each time the reader picks a door | A knock on a door. | 1–4 s | 70% |
| `notification` | Each anonymous post arrives (12) | A phone notification ping. | < 0.5 s | 50% |
| `stamp` | A "Debunked" or "Verified" stamp lands (12) | A rubber stamp hitting paper. | < 0.5 s | 70% |
| `cheer-cut` | The confetti starts (13). It is **cut off** when the confetti freezes, about 1.4 s in. | A celebration (cheering, party poppers) that would carry on if it weren't stopped. | 3–5 s | 70% |

## Notes for the sound work

- **Nothing is required.** Any cue without a file is simply silent. You can add sounds one at a time.
- **Keep it respectful.** The story is about real deaths and arrests. Gunfire and helicopters should feel distant and unsettling, never like an action film.
- **No real voices or recordings of identifiable people** unless you hold the rights and have consent.
- **Licensing: open licences only.** Every sound and every piece of music must be under an open licence that allows reuse and changes:
  - **Allowed:** public domain, CC0, CC BY, CC BY-SA.
  - **Not allowed:** anything marked NC (non-commercial) or ND (no derivatives), "royalty-free" stock with its own terms, and anything with no clear licence.
  - **Where to look:** Wikimedia Commons (audio), Freesound (filter by CC0 or Attribution), Free Music Archive and ccMixter (filter by CC BY or CC BY-SA), or record your own and release it as CC BY-SA.
- **Credits:** for each file, add a line to `assets/audio/CREDITS.md` with the cue, title, author, licence and source link. CC BY and CC BY-SA sounds must be credited on the end card, and I'll add them there from that file. CC0 and public-domain sounds don't need credit, but list them anyway so the record is complete.
