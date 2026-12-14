/* =========================================================
   Red July: arrest, Red July and the night lies (WP6)
   Scene 9   Empty memory-card slot, tappable timeline, blank frames
   Scene 11  Black profile circles flip red; the counter breaks to July 36
   Scene 12  Share or Wait: anonymous night posts and fact-check labels
   The posts in Scene 12 are redacted on purpose: no claim is invented.
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sfx(n, mode) { var S = window.RedJulySound; if (S) S[mode || 'play'](n); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduceMotion ? Math.min(ms, 300) : ms); }); }
  function onceVisible(node, fn, ratio) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: ratio || 0.4 });
    io.observe(node);
  }

  var live = el('div', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  document.body.appendChild(live);
  function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 60); }

  /* ---------------------------------------------------------
     Scene 9: the memory card
     --------------------------------------------------------- */
  (function memoryCard() {
    var host = document.querySelector('[data-interaction="memory-card"]');
    if (!host) return;
    var scene = host.closest('.scene');

    host.innerHTML =
      '<button type="button" class="mc-camera" aria-label="Mahmudur’s camera. The memory card slot is empty.">' +
        '<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false">' +
          '<rect class="mc-body" x="20" y="40" width="250" height="140" rx="14"/>' +
          '<rect class="mc-grip" x="20" y="40" width="58" height="140" rx="14"/>' +
          '<rect class="mc-top" x="120" y="22" width="70" height="26" rx="6"/>' +
          '<circle class="mc-lens" cx="185" cy="112" r="46"/>' +
          '<circle class="mc-lens-in" cx="185" cy="112" r="28"/>' +
          '<rect class="mc-slot" x="262" y="78" width="12" height="70" rx="2"/>' +
          '<path class="mc-door" d="M274 70 L306 58 L306 160 L274 156 Z"/>' +
          '<rect class="mc-ghost" x="286" y="92" width="26" height="40" rx="3"/>' +
        '</svg>' +
        '<span class="mc-label">Memory card slot: empty</span>' +
      '</button>';

    var cam = host.querySelector('.mc-camera');
    var label = host.querySelector('.mc-label');
    cam.addEventListener('click', function () {
      cam.classList.remove('is-checked');
      void cam.offsetWidth;
      cam.classList.add('is-checked');
      label.textContent = 'Never returned';
      sfx('slot-click');
      announce('The memory card was never returned.');
    });

    // Tappable timeline: each date reveals what happened.
    var list = scene.querySelector('[data-interaction="timeline"]');
    if (list) {
      var items = Array.prototype.slice.call(list.children);
      items.forEach(function (li, n) {
        var date = li.querySelector('.t-date');
        var text = el('span', 't-text');
        while (date.nextSibling) text.appendChild(date.nextSibling);
        text.id = 'tl-' + n;
        var b = el('button', 't-date', date.textContent);
        b.type = 'button';
        b.setAttribute('aria-expanded', 'false');
        b.setAttribute('aria-controls', text.id);
        date.replaceWith(b);
        li.appendChild(text);
        text.hidden = true;
        b.addEventListener('click', function () {
          var open = text.hidden;
          text.hidden = !open;
          b.setAttribute('aria-expanded', String(open));
          li.classList.toggle('is-open', open);
        });
      });
      var all = el('button', 't-all', 'Show all dates');
      all.type = 'button';
      all.addEventListener('click', function () {
        items.forEach(function (li) {
          li.querySelector('.t-text').hidden = false;
          li.querySelector('button.t-date').setAttribute('aria-expanded', 'true');
          li.classList.add('is-open');
        });
        all.remove();
      });
      list.after(all);
      list.classList.add('is-enhanced');
      // Leaving the scene opens everything, so nothing stays hidden.
      if (window.RedJuly) {
        var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
        var mine = scenes.indexOf(scene);
        window.RedJuly.onScene(function (now) {
          if (scenes.indexOf(now) > mine && document.body.contains(all)) all.click();
        });
      }
    }

    // Blank frames: the images that will never be seen.
    var emphasis = scene.querySelector('.narration .emphasis');
    if (emphasis) {
      var frames = el('figure', 'mc-frames');
      frames.setAttribute('aria-label', 'Blank frames: images that will never be seen.');
      frames.setAttribute('role', 'img');
      var grid = el('div', 'mc-grid');
      for (var i = 0; i < 12; i++) grid.appendChild(el('span', 'mc-frame'));
      var cap = el('figcaption', 'mc-caption', 'Images that will never be seen');
      frames.appendChild(grid);
      frames.appendChild(cap);
      emphasis.closest('.narration').after(frames);
      onceVisible(frames, function () { frames.classList.add('is-on'); }, 0.3);
    }
  })();

  /* ---------------------------------------------------------
     Scene 11: black to red
     --------------------------------------------------------- */
  (function profiles() {
    var host = document.querySelector('[data-interaction="profiles"]');
    if (!host) return;

    var COUNT = window.matchMedia('(min-width: 640px)').matches ? 60 : 42;
    var grid = el('div', 'pf-grid');
    grid.setAttribute('aria-hidden', 'true');
    var dots = [];
    for (var i = 0; i < COUNT; i++) {
      var d = el('span', 'pf'); // plain circles: the profile pictures were solid black, then solid red
      grid.appendChild(d);
      dots.push(d);
    }
    var hint = el('p', 'pf-hint', 'Tap or sweep across them.');
    hint.setAttribute('aria-hidden', 'true');
    var btn = el('button', 'pf-button', 'Turn them red');
    btn.type = 'button';
    var tally = el('p', 'pf-tally');
    tally.setAttribute('aria-hidden', 'true');

    host.appendChild(grid);
    host.appendChild(hint);
    host.appendChild(btn);
    host.appendChild(tally);

    var red = 0;
    var finished = false;
    var scene = host.closest('.scene');

    // The scene starts dark and turns red as the profiles do.
    function goRed() {
      if (scene.dataset.theme === 'red') return;
      scene.dataset.theme = 'red';
      if (window.RedJuly && window.RedJuly.current === scene) {
        document.documentElement.setAttribute('data-theme', 'red');
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', '#7E0B12');
      }
    }
    window.RedJulyGoRed = function () { if (!finished) btn.click(); else goRed(); };

    function flip(d, delay) {
      if (d.classList.contains('is-red')) return;
      setTimeout(function () {
        if (d.classList.contains('is-red')) return;
        d.classList.add('is-red');
        red += 1;
        if (red % 4 === 1) sfx('profile-flip');
        tally.textContent = red + ' / ' + COUNT;
        if (red >= COUNT * 0.35) goRed();
        if (!finished && red >= COUNT * 0.6) cascade();
      }, reduceMotion ? 0 : delay || 0);
    }

    function centre(d) { var r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

    function ripple(x, y, radius) {
      dots.forEach(function (d) {
        var c = centre(d);
        var dist = Math.hypot(c.x - x, c.y - y);
        if (dist <= radius) flip(d, dist * 2.2);
      });
    }

    function cascade() {
      if (finished) return;
      finished = true;
      var rest = dots.filter(function (d) { return !d.classList.contains('is-red'); });
      rest.forEach(function (d, n) { flip(d, 60 + n * 35); });
      setTimeout(function () {
        host.classList.add('is-done');
        btn.remove();
        hint.remove();
        announce('Every profile is red.');
      }, reduceMotion ? 50 : 60 + rest.length * 35 + 400);
    }

    grid.addEventListener('pointerdown', function (e) {
      ripple(e.clientX, e.clientY, e.pointerType === 'touch' ? 95 : 60);
    });
    grid.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return; // touch scrolls; a tap ripples instead
      ripple(e.clientX, e.clientY, 26);
    });
    btn.addEventListener('click', function () {
      if (finished && !document.body.contains(btn)) return;
      goRed();
      var c = centre(dots[Math.floor(COUNT / 2)]);
      dots.forEach(function (d) {
        var p = centre(d);
        flip(d, Math.hypot(p.x - c.x, p.y - c.y) * 3);
      });
      finished = true;
      setTimeout(function () {
        host.classList.add('is-done');
        btn.remove();
        hint.remove();
        announce('Every profile is red.');
      }, reduceMotion ? 50 : 1400);
    });
  })();

  /* The counter breaks: July 30 → 31 → 32 … 36, here and in the HUD. */
  (function counterBreak() {
    var host = document.querySelector('[data-interaction="counter-break"]');
    if (!host) return;
    var staticLine = host.querySelector('p');
    staticLine.classList.add('sr-only');
    staticLine.classList.remove('reveal');
    var big = el('p', 'cb-date');
    big.setAttribute('aria-hidden', 'true');
    big.innerHTML = '<span class="cb-month">July</span> <span class="cb-day">30</span>';
    host.appendChild(big);
    var day = big.querySelector('.cb-day');
    var hud = document.querySelector('.hud-date-text');

    onceVisible(host, async function () {
      if (window.RedJulyGoRed) window.RedJulyGoRed(); // skipped the profiles? the wave comes anyway
      for (var n = 31; n <= 36; n++) {
        await wait(n === 31 ? 500 : n === 32 ? 900 : 650);
        day.textContent = String(n);
        sfx('counter-tick');
        big.classList.remove('is-tick');
        void big.offsetWidth;
        big.classList.add('is-tick');
        if (n > 31) big.classList.add('is-broken');
        if (hud && window.RedJuly && window.RedJuly.current && window.RedJuly.current.id === 's11') hud.textContent = 'July ' + n;
      }
      big.classList.add('is-final');
    }, 0.8);
  })();

  /* ---------------------------------------------------------
     Scene 12: the night lies
     --------------------------------------------------------- */
  (function feed() {
    var host = document.querySelector('[data-interaction="feed"]');
    if (!host) return;

    // Redacted on purpose: the story never invents what the rumours said.
    var POSTS = [
      { time: '2:14 am', bars: [9, 6, 11, 4, 8], verdict: 'Debunked' },
      { time: '3:41 am', bars: [7, 10, 5, 9], verdict: 'Verified' },
      { time: '4:06 am', bars: [11, 5, 8, 6, 7, 3], verdict: 'Debunked' }
    ];

    var note = el('p', 'feed-note', 'Posts are blurred on purpose. This is how it felt, not what they said.');
    host.appendChild(note);

    var list = el('div', 'feed-list');
    host.appendChild(list);

    POSTS.forEach(function (p, n) {
      var art = el('article', 'post');
      art.setAttribute('aria-label', 'Anonymous post ' + (n + 1) + ', ' + p.time + '. Content blurred.');
      var bars = p.bars.map(function (w) { return '<span style="width:' + (w * 8) + '%"></span>'; }).join('');
      art.innerHTML =
        '<header class="post-head"><span class="post-avatar" aria-hidden="true"></span>' +
        '<span class="post-who">Anonymous</span><span class="post-time">' + p.time + '</span></header>' +
        '<div class="post-body" aria-hidden="true"><span class="post-tag">Breaking</span>' + bars + '</div>' +
        '<div class="post-actions">' +
          '<button type="button" class="post-share">Share</button>' +
          '<button type="button" class="post-wait">Wait</button>' +
        '</div>' +
        '<p class="post-result" hidden></p>' +
        '<span class="post-stamp" aria-hidden="true"></span>';
      list.appendChild(art);

      var share = art.querySelector('.post-share');
      var waitB = art.querySelector('.post-wait');
      var result = art.querySelector('.post-result');
      var stamp = art.querySelector('.post-stamp');

      function lock() { share.disabled = true; waitB.disabled = true; }

      share.addEventListener('click', async function () {
        lock();
        art.classList.add('is-shared');
        result.hidden = false;
        result.textContent = 'Shared.';
        await wait(1100);
        stamp.textContent = 'Debunked';
        art.classList.add('is-stamped', 'is-debunked');
        sfx('stamp');
        result.textContent = 'Shared before anyone checked it. It was false.';
        announce('Debunked. You shared it before anyone checked it.');
      });

      waitB.addEventListener('click', async function () {
        lock();
        art.classList.add('is-waiting');
        result.hidden = false;
        var steps = ['1 hour later…', '6 hours later…', '1 day later…', '2 days later…'];
        for (var i = 0; i < steps.length; i++) {
          result.textContent = steps[i];
          await wait(650);
        }
        art.classList.remove('is-waiting');
        stamp.textContent = p.verdict;
        art.classList.add('is-stamped', p.verdict === 'Verified' ? 'is-verified' : 'is-debunked');
        sfx('stamp');
        result.textContent = 'Fact-checkers: ' + p.verdict.toLowerCase() + '.';
        announce('After two days, fact-checkers: ' + p.verdict.toLowerCase() + '.');
      });
    });

    // Posts arrive one by one in the dark.
    var arts = Array.prototype.slice.call(list.children);
    if (reduceMotion) { arts.forEach(function (a) { a.classList.add('is-in'); }); return; }
    onceVisible(host, async function () {
      for (var i = 0; i < arts.length; i++) {
        arts[i].classList.add('is-in');
        sfx('notification');
        await wait(700);
      }
    }, 0.2);
  })();

  /* ---------------------------------------------------------
     Scene 11: the wall graffiti flips to the Bangla original
     --------------------------------------------------------- */
  (function graffiti() {
    var list = document.querySelector('[data-interaction="graffiti"]');
    if (!list) return;
    var items = Array.prototype.slice.call(list.querySelectorAll('li[data-bn]'));
    items.forEach(function (li) {
      var en = li.textContent.trim();
      var b = el('button', 'gf');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      var sEn = el('span', 'gf-en', en);
      var sBn = el('span', 'gf-bn', li.dataset.bn);
      sBn.lang = 'bn';
      sBn.setAttribute('aria-hidden', 'true');
      b.appendChild(sEn);
      b.appendChild(sBn);
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(on));
        sEn.setAttribute('aria-hidden', String(on));
        sBn.setAttribute('aria-hidden', String(!on));
        if (window.RedJulySound) window.RedJulySound.play('slot-click');
      });
      li.textContent = '';
      li.appendChild(b);
    });
    list.classList.add('has-flip');
    var hint = el('p', 'pf-hint gf-hint', 'Tap a wall line to see it in the original Bangla.');
    hint.setAttribute('aria-hidden', 'true');
    list.after(hint);
  })();
})();
