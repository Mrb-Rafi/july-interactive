/* =========================================================
   Red July: sound layer (WP8)
   - On by default. Browsers only allow sound after the reader's first tap,
     click or key press, so it starts then. The button mutes it, and the
     choice is remembered on that device.
   - The button only appears once at least one audio file exists.
   - Files live in assets/audio/ and are listed in assets/audio/manifest.json
     (run `python -I tools/sounds.py` after adding or removing a file).
   - Each scene names its background cue in data-sound; beds crossfade.
   - Scene scripts call RedJulySound.play(name) / .stop(name) for one-off cues.
   See SOUND.md for every cue, where it plays and how long it should be.
   ========================================================= */
(function () {
  'use strict';

  /* Mix levels, 0–1. Cues not listed play at 0.7. */
  var LEVELS = {
    'day-city': 0.35, 'night': 0.45, 'helicopter-night': 0.55, 'blackout': 0.4,
    'drone': 0.4, 'crowd-distant': 0.45, 'crowd-chant': 0.5, 'victory': 0.5, 'dawn': 0.35,
    'typing': 0.35, 'profile-flip': 0.25, 'counter-tick': 0.6, 'notification': 0.5
  };
  var FADE_MS = 1500;

  /* Shown beside the sound button while these backgrounds play. */
  var CAPTIONS = {
    'crowd-chant': 'Playing now: slogans from a real protest at the University of Rajshahi, 15 July 2024, recorded by Korikath volunteers.',
    'crowd-distant': 'Playing now: chanting from a real protest in Rangpur, 3 August 2024, recorded by Korikath volunteers.'
  };
  var caption = null;

  function updateCaption() {
    if (!caption) return;
    var text = enabled && unlocked && currentBed ? CAPTIONS[currentBed] : null;
    if (text) caption.textContent = text;
    caption.classList.toggle('is-on', !!text);
  }

  var files = {};        // cue name → file path, from the manifest
  var enabled = true;
  try { if (localStorage.getItem('redjuly-sound') === 'off') enabled = false; } catch (e) { /* private mode */ }
  var unlocked = false;  // true after the first tap, click or key press
  var beds = {};         // cue name → Audio (looping backgrounds)
  var shots = {};        // cue name → Audio (one-offs)
  var currentBed = null;
  var button = null;

  function level(name) { return LEVELS[name] != null ? LEVELS[name] : 0.7; }

  function audioFor(name, loop) {
    if (!files[name]) return null;
    var pool = loop ? beds : shots;
    if (!pool[name]) {
      var a = new Audio('assets/audio/' + files[name]);
      a.preload = 'auto';
      a.loop = !!loop;
      a.volume = 0;
      a.addEventListener('error', function () { delete files[name]; }); // a bad file just goes quiet
      pool[name] = a;
    }
    return pool[name];
  }

  function fade(a, to, ms, done) {
    if (document.hidden || !ms) { a.volume = to; if (done) done(); return; } // no paint timing while hidden
    var from = a.volume;
    var start = performance.now();
    if (a._fade) cancelAnimationFrame(a._fade);
    function tick(now) {
      var t = Math.min(1, (now - start) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t < 1) a._fade = requestAnimationFrame(tick);
      else { a._fade = null; if (done) done(); }
    }
    a._fade = requestAnimationFrame(tick);
  }

  function setBed(name) {
    if (name === currentBed) return;
    var old = currentBed ? beds[currentBed] : null;
    currentBed = name || null;
    updateCaption();
    if (old) fade(old, 0, FADE_MS, function () { if (beds[currentBed] !== old) old.pause(); });
    if (!enabled || !unlocked || !name) return;
    var a = audioFor(name, true);
    if (!a) return;
    a.volume = 0;
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
    fade(a, level(name), FADE_MS);
  }

  function play(name) {
    if (!enabled || !unlocked) return;
    var a = audioFor(name, false);
    if (!a) return;
    try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
    a.volume = level(name);
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  function stop(name, ms) {
    var a = shots[name] || beds[name];
    if (!a) return;
    fade(a, 0, ms || 250, function () { a.pause(); });
  }

  /* Loop a one-off while something lasts (typing, ringing). */
  function loop(name) {
    if (!enabled || !unlocked) return;
    var a = audioFor(name, false);
    if (!a) return;
    a.loop = true;
    a.currentTime = 0;
    a.volume = level(name);
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  function sceneBed() {
    var s = window.RedJuly && window.RedJuly.current;
    return s ? (s.dataset.sound || null) : null;
  }

  function setEnabled(on) {
    enabled = on;
    unlocked = true;
    try { localStorage.setItem('redjuly-sound', on ? 'on' : 'off'); } catch (e) { /* private mode */ }
    if (button) {
      button.setAttribute('aria-pressed', String(on));
      button.querySelector('.sound-label').textContent = on ? 'Sound on' : 'Sound off';
    }
    if (on) {
      currentBed = null;
      setBed(sceneBed());
    } else {
      Object.keys(beds).forEach(function (k) { fade(beds[k], 0, 400, function () { beds[k].pause(); }); });
      Object.keys(shots).forEach(function (k) { shots[k].pause(); });
      currentBed = null;
    }
    updateCaption();
  }

  function makeButton() {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'sound-toggle';
    button.setAttribute('aria-pressed', String(enabled));
    button.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sound-speaker" d="M4 9h4l5-4v14l-5-4H4z"/>' +
      '<path class="sound-waves" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>' +
      '<path class="sound-mute" d="M16 9l5 6M21 9l-5 6"/></svg>' +
      '<span class="sound-label">' + (enabled ? 'Sound on' : 'Sound off') + '</span>';
    button.addEventListener('click', function () { setEnabled(!enabled); });
    // Early in the tab order (right after the skip link), so keyboard readers can mute at once.
    var skip = document.querySelector('.skip-link');
    if (skip) skip.after(button); else document.body.prepend(button);
    caption = document.createElement('p');
    caption.className = 'sound-caption';
    caption.setAttribute('role', 'status');
    button.after(caption);
  }

  window.RedJulySound = {
    play: play,
    stop: stop,
    loop: loop,
    get enabled() { return enabled; }
  };

  // Pause everything while the tab is hidden.
  document.addEventListener('visibilitychange', function () {
    if (!enabled) return;
    if (document.hidden) {
      Object.keys(beds).forEach(function (k) { beds[k].pause(); });
    } else if (currentBed && beds[currentBed]) {
      var p = beds[currentBed].play();
      if (p && p.catch) p.catch(function () {});
    }
  });

  // Load the manifest; show the button only if there is something to hear.
  fetch('assets/audio/manifest.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : { files: {} }; })
    .then(function (m) {
      files = (m && m.files) || {};
      if (!Object.keys(files).length) return;
      makeButton();
      var kinds = ['pointerdown', 'keydown', 'touchend'];
      function unlock(e) {
        if (unlocked) return;
        unlocked = true;
        kinds.forEach(function (k) { document.removeEventListener(k, unlock, true); });
        if (button.contains(e.target)) return; // the button's own click decides
        if (enabled) { currentBed = null; setBed(sceneBed()); }
      }
      kinds.forEach(function (k) { document.addEventListener(k, unlock, true); });
      if (window.RedJuly) window.RedJuly.onScene(function (s) { if (enabled) setBed(s.dataset.sound || null); });
    })
    .catch(function () { /* no sound: stay silent */ });
})();
