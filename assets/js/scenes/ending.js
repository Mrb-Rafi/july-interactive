/* =========================================================
   Red July: win, rally and close (WP7)
   Scene 13  Confetti that stops in mid-air and drains of colour
   Scene 14  Colour returns to the rally photo
   Scene 15  Five lesson cards to open
   Closing   The last message types itself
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
  function onceVisible(node, fn, ratio) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: ratio || 0.4 });
    io.observe(node);
  }

  /* ---------------------------------------------------------
     Scene 13: the win nobody could celebrate
     --------------------------------------------------------- */
  (function confetti() {
    var host = document.querySelector('[data-interaction="confetti"]');
    if (!host) return;
    host.setAttribute('aria-hidden', 'true');

    var COLOURS = ['#F2C94C', '#EB5757', '#2D9CDB', '#27AE60', '#BB6BD9', '#F2994A', '#FFFFFF'];
    var seed = 7;
    function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

    var stage = el('div', 'cf-stage');
    stage.innerHTML =
      '<svg class="cf-trophy" viewBox="0 0 120 140">' +
        '<path d="M30 14h60v30a30 30 0 0 1-60 0Z"/>' +
        '<path class="cf-handle" d="M30 22H14a14 14 0 0 0 16 24 M90 22h16a14 14 0 0 1-16 24"/>' +
        '<rect x="52" y="74" width="16" height="26"/>' +
        '<rect x="34" y="100" width="52" height="12" rx="2"/>' +
        '<rect x="26" y="112" width="68" height="14" rx="2"/>' +
      '</svg>';
    for (var i = 0; i < 46; i++) {
      var p = el('span', 'cf-piece');
      p.style.left = (rand() * 100).toFixed(1) + '%';
      p.style.background = COLOURS[i % COLOURS.length];
      p.style.width = (6 + rand() * 6).toFixed(1) + 'px';
      p.style.height = (10 + rand() * 8).toFixed(1) + 'px';
      p.style.animationDelay = (-rand() * 2.4).toFixed(2) + 's';
      p.style.animationDuration = (2.2 + rand() * 1.6).toFixed(2) + 's';
      p.style.setProperty('--spin', (rand() > 0.5 ? 1 : -1) * (200 + rand() * 400) + 'deg');
      p.style.setProperty('--drift', ((rand() - 0.5) * 60).toFixed(0) + 'px');
      p.style.setProperty('--y', (5 + rand() * 70).toFixed(0));
      if (i % 3 === 0) p.style.borderRadius = '50%';
      stage.appendChild(p);
    }
    host.appendChild(stage);

    if (reduceMotion) { host.classList.add('is-frozen'); return; }
    host.classList.add('is-falling');
    onceVisible(host, function () {
      sfx('cheer-cut');
      setTimeout(function () { host.classList.add('is-frozen'); sfx('cheer-cut', 'stop'); }, 1400);
    }, 0.6);
  })();

  /* ---------------------------------------------------------
     Scene 13: the winning photo loses its colour
     --------------------------------------------------------- */
  (function champion() {
    var fig = document.querySelector('#s13 .photo-champion');
    if (!fig) return;
    if (reduceMotion) { fig.classList.add('is-grey'); return; }
    onceVisible(fig, function () {
      setTimeout(function () { fig.classList.add('is-grey'); }, 1600);
    }, 0.6);
  })();

  /* ---------------------------------------------------------
     Scene 14: colour returns
     --------------------------------------------------------- */
  (function rally() {
    var fig = document.querySelector('#s14 .photo');
    if (!fig) return;
    fig.classList.add('is-grey');
    onceVisible(fig, function () {
      setTimeout(function () { fig.classList.remove('is-grey'); }, reduceMotion ? 0 : 300);
    }, 0.5);
  })();

  /* ---------------------------------------------------------
     Scene 15: lessons to open
     --------------------------------------------------------- */
  (function lessons() {
    var list = document.querySelector('[data-interaction="lessons"]');
    if (!list) return;
    var scene = list.closest('.scene');
    var items = Array.prototype.slice.call(list.children);
    var opened = 0;

    items.forEach(function (li, n) {
      var h = li.querySelector('h3');
      var p = li.querySelector('p');
      p.id = 'lesson-' + n;
      var b = el('button', 'lesson-toggle');
      b.type = 'button';
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', p.id);
      b.innerHTML = '<span class="lesson-num">' + (n + 1) + '</span><span class="lesson-title"></span><span class="lesson-plus" aria-hidden="true">+</span>';
      b.querySelector('.lesson-title').textContent = h.textContent;
      h.textContent = '';
      h.appendChild(b);
      p.hidden = true;
      b.addEventListener('click', function () {
        var open = p.hidden;
        p.hidden = !open;
        b.setAttribute('aria-expanded', String(open));
        li.classList.toggle('is-open', open);
        if (open && !li.dataset.seen) { li.dataset.seen = '1'; opened += 1; }
        if (opened === items.length && all.parentNode) all.remove();
      });
    });
    list.classList.add('is-enhanced');

    var all = el('button', 'lessons-all', 'Open all five');
    all.type = 'button';
    function openAll() {
      items.forEach(function (li) {
        var p = li.querySelector('p');
        p.hidden = false;
        li.classList.add('is-open');
        li.dataset.seen = '1';
        li.querySelector('.lesson-toggle').setAttribute('aria-expanded', 'true');
      });
      opened = items.length;
      if (all.parentNode) all.remove();
    }
    all.addEventListener('click', openAll);
    list.after(all);

    // Reaching the closing opens any lesson still shut.
    if (window.RedJuly) {
      var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
      var mine = scenes.indexOf(scene);
      window.RedJuly.onScene(function (now) { if (scenes.indexOf(now) > mine) openAll(); });
    }
  })();

  /* ---------------------------------------------------------
     Closing: the last message types itself
     --------------------------------------------------------- */
  (function closing() {
    var chat = document.querySelector('[data-interaction="telegram-close"]');
    if (!chat || reduceMotion) return;
    var bubble = chat.querySelector('.chat-bubble');
    var paras = Array.prototype.slice.call(bubble.querySelectorAll('p'));
    var texts = paras.map(function (p) { return p.textContent; });
    var from = chat.querySelector('.chat-from');

    var typed = el('div', 'chat-typed');
    typed.setAttribute('aria-hidden', 'true');
    bubble.appendChild(typed);
    paras.forEach(function (p) { p.classList.add('chat-original'); });
    if (from) from.classList.add('is-pending');
    chat.classList.add('is-waiting');

    var timer = null;
    function finish() {
      if (timer) clearTimeout(timer);
      typed.remove();
      paras.forEach(function (p) { p.classList.remove('chat-original'); });
      if (from) from.classList.remove('is-pending');
      chat.classList.remove('is-waiting', 'is-typing');
      chat.classList.add('is-typed');
      bubble.removeEventListener('click', finish);
      sfx('typing', 'stop');
    }

    onceVisible(chat, function () {
      chat.classList.remove('is-waiting');
      chat.classList.add('is-typing');
      bubble.addEventListener('click', finish);
      chat.addEventListener('focusin', finish);
      var pi = 0, ci = 0;
      var lines = texts.map(function () { return el('p'); });
      lines.forEach(function (l) { typed.appendChild(l); });
      var caret = el('span', 'chat-caret');
      function step() {
        if (pi >= texts.length) { timer = setTimeout(finish, 500); return; }
        ci += 1;
        lines[pi].textContent = texts[pi].slice(0, ci);
        lines[pi].appendChild(caret);
        var ch = texts[pi].charAt(ci - 1);
        var delay = ch === '.' ? 420 : ch === ',' ? 140 : 28;
        if (ci >= texts[pi].length) { pi += 1; ci = 0; delay = 700; }
        timer = setTimeout(step, delay);
      }
      sfx('typing', 'loop');
      timer = setTimeout(step, 900);
    }, 0.7);
  })();
})();
