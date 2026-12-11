/* =========================================================
   Red July: story engine (WP1)
   - Detects the active scene on scroll
   - Applies the scene's colour theme
   - Updates the date counter and the connection meter
   - Reveals narration as it scrolls in
   - Draws the reading-progress bar
   Everything here only enhances: the story is fully readable without it.
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  if (!scenes.length) return;

  var hud = {
    date: document.querySelector('.hud-date-text'),
    sub: document.querySelector('.hud-date-sub'),
    tag: document.querySelector('.hud-tag'),
    net: document.querySelector('.hud-net'),
    netLabel: document.querySelector('.hud-net-label'),
    bar: document.querySelector('.hud-progress-bar'),
    themeMeta: document.querySelector('meta[name="theme-color"]')
  };

  var NET_LABELS = {
    full: 'Connected',
    throttled: 'Throttled',
    offline: 'No internet',
    back: 'Back online'
  };

  var THEME_COLOURS = {
    paper: '#F2EDE4', night: '#0C0D10', red: '#7E0B12', ember: '#140708',
    ash: '#2B2A29', flag: '#006A4E', dawn: '#F4EFE6'
  };

  var current = null;

  /* Simple event hub so later work packages (interactions, sound) can react to scene changes. */
  var listeners = [];
  window.RedJuly = {
    onScene: function (fn) { listeners.push(fn); if (current) fn(current); },
    get current() { return current; }
  };

  function setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }

  function activate(scene) {
    if (scene === current) return;
    var prev = current;
    current = scene;
    var d = scene.dataset;

    if (d.theme) {
      root.setAttribute('data-theme', d.theme);
      if (hud.themeMeta && THEME_COLOURS[d.theme]) hud.themeMeta.setAttribute('content', THEME_COLOURS[d.theme]);
    }

    if (hud.date && d.date && hud.date.textContent !== d.date) {
      hud.date.textContent = d.date;
      hud.date.classList.remove('is-changing');
      void hud.date.offsetWidth; // restart the flip animation
      hud.date.classList.add('is-changing');
    }
    setText(hud.sub, d.sub || '');
    setText(hud.tag, d.tag || '');

    if (hud.net && d.net) {
      hud.net.setAttribute('data-net', d.net);
      setText(hud.netLabel, NET_LABELS[d.net] || '');
    }

    scenes.forEach(function (s) { s.classList.toggle('is-active', s === scene); });
    listeners.forEach(function (fn) { fn(scene, prev); });
  }

  /* ---- Active scene: the one crossing the middle of the viewport ---- */
  if ('IntersectionObserver' in window) {
    var sceneObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) activate(entry.target);
      });
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
    scenes.forEach(function (s) { sceneObserver.observe(s); });

    /* ---- Reveal narration ---- */
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* Fallback for the very top and bottom of the page, where the middle line may not cross a scene. */
  function edgeCheck() {
    var y = window.scrollY;
    if (y < 10) activate(scenes[0]);
    else if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) activate(scenes[scenes.length - 1]);
  }

  /* ---- Progress bar ---- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (hud.bar) hud.bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      edgeCheck();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* Initial state: whichever scene is in view on load (also after a reload mid-page or a #hash link). */
  (function init() {
    var mid = window.innerHeight / 2;
    var start = scenes[0];
    for (var i = 0; i < scenes.length; i++) {
      var r = scenes[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { start = scenes[i]; break; }
    }
    activate(start);
    onScroll();
  })();
})();
