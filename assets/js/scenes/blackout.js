/* =========================================================
   Red July: blackout and the world (WP5)
   Scene 7  The page "loses connection"; press to wait; "Call Dad"
   Scene 8  Missed calls light up on a dot map until 17 countries
   Nothing here can trap the reader: there is always a skip, and
   leaving the scene reveals anything still hidden.
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sfx(n, mode) { var S = window.RedJulySound; if (S) S[mode || 'play'](n); }
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduceMotion ? Math.min(ms, 400) : ms); }); }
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
     Scene 7: blackout
     --------------------------------------------------------- */
  (function blackout() {
    var lines = document.querySelector('[data-interaction="blackout"]');
    if (!lines) return;
    var scene = lines.closest('.scene');
    var paras = Array.prototype.slice.call(lines.querySelectorAll('p'));
    var first = paras[0].textContent;

    var stage = el('div', 'bo-stage');
    var cut = el('p', 'bo-cut');
    cut.setAttribute('aria-hidden', 'true');
    cut.textContent = first.slice(0, first.indexOf('cut off') + 10); // stops mid-word: "…cut off fr"
    cut.appendChild(el('span', 'bo-spinner'));

    var panel = el('div', 'bo-offline');
    panel.innerHTML =
      '<svg class="bo-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 18a26 26 0 0 1 36 0M12 25a17 17 0 0 1 24 0M18 32a8 8 0 0 1 12 0"/><circle cx="24" cy="38" r="2.2"/><path class="bo-slash" d="M8 8L40 40"/></svg>' +
      '<p class="bo-title">No internet</p>' +
      '<p class="bo-sub">The whole country has been disconnected.</p>';
    var wait1 = el('button', 'bo-wait');
    wait1.type = 'button';
    wait1.innerHTML = '<span class="bo-wait-fill"></span><span class="bo-wait-label">Wait for a signal</span>';
    var skip = el('button', 'bo-skip', 'Skip');
    skip.type = 'button';
    var controls = el('div', 'bo-controls');
    controls.appendChild(wait1);
    controls.appendChild(skip);
    panel.appendChild(controls);

    stage.appendChild(cut);
    stage.appendChild(panel);
    lines.parentNode.insertBefore(stage, lines);
    lines.classList.add('bo-hidden');

    var state = 'offline'; // offline → waiting → done

    function revealAll() {
      state = 'done';
      stage.remove();
      lines.classList.remove('bo-hidden');
      paras.forEach(function (p) { p.classList.add('is-visible'); });
    }

    async function slowReveal() {
      state = 'done';
      stage.classList.add('is-leaving');
      await wait(700);
      stage.remove();
      lines.classList.remove('bo-hidden');
      paras.forEach(function (p) { p.classList.remove('is-visible'); });
      for (var i = 0; i < paras.length; i++) {
        paras[i].classList.add('is-visible');
        await wait(1500);
      }
    }

    wait1.addEventListener('click', async function () {
      if (state !== 'offline') return;
      state = 'waiting';
      wait1.disabled = true;
      skip.disabled = true;
      panel.classList.add('is-waiting');
      wait1.querySelector('.bo-wait-label').textContent = 'Waiting…';
      announce('Waiting for a signal.');
      sfx('offline');
      await wait(4200);
      panel.querySelector('.bo-title').textContent = 'Still no internet';
      panel.querySelector('.bo-sub').textContent = 'Five days.';
      announce('Still no internet. Five days.');
      await wait(1800);
      slowReveal();
    });

    skip.addEventListener('click', function () {
      if (state !== 'offline') return;
      revealAll();
      paras[0].setAttribute('tabindex', '-1');
      paras[0].focus({ preventScroll: true });
    });

    // Leaving the scene never leaves text hidden.
    if (window.RedJuly) {
      var allScenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
      var mine = allScenes.indexOf(scene);
      window.RedJuly.onScene(function (now) {
        if (state === 'offline' && allScenes.indexOf(now) > mine) revealAll();
      });
    }
  })();

  /* ---------------------------------------------------------
     Scene 7: Call Dad
     --------------------------------------------------------- */
  (function callDad() {
    var host = document.querySelector('[data-interaction="call-dad"]');
    if (!host) return;
    host.innerHTML =
      '<div class="phone">' +
        '<div class="phone-top"><span class="phone-avatar" aria-hidden="true">D</span>' +
        '<div><p class="phone-name">Dad</p><p class="phone-status">Out buying the newspaper</p></div></div>' +
        '<p class="phone-reply" hidden><span>“OK.”</span></p>' +
        '<button type="button" class="phone-call">Call Dad</button>' +
      '</div>';
    var phone = host.querySelector('.phone');
    var status = host.querySelector('.phone-status');
    var btn = host.querySelector('.phone-call');
    var reply = host.querySelector('.phone-reply');
    var tries = 0;
    var busy = false;

    btn.addEventListener('click', async function () {
      if (busy) return;
      busy = true;
      btn.disabled = true;
      tries += 1;
      phone.classList.remove('is-failed');
      phone.classList.add('is-ringing');
      status.textContent = 'Calling…';
      sfx('dial-ring', 'loop');
      announce('Calling Dad.');
      await wait(tries === 1 ? 2800 : 3600);
      phone.classList.remove('is-ringing');
      sfx('dial-ring', 'stop');

      if (tries === 1) {
        phone.classList.add('is-failed');
        status.textContent = 'Call failed. The network is busy.';
        announce('Call failed. The network is busy.');
        btn.textContent = 'Try again';
        sfx('dial-fail');
        btn.disabled = false;
        busy = false;
        return;
      }
      phone.classList.add('is-connected');
      status.textContent = 'Connected';
      sfx('dial-connect');
      reply.hidden = false;
      btn.hidden = true;
      reply.setAttribute('tabindex', '-1');
      reply.focus({ preventScroll: true });
      announce('Connected. Dad says: OK.');
    });
  })();

  /* ---------------------------------------------------------
     Scene 8: seventeen countries
     --------------------------------------------------------- */
  (function worldMap() {
    var host = document.querySelector('[data-interaction="world-map"]');
    var world = window.RedJulyWorld;
    if (!host || !world) return;

    var CELL = 10;
    var cols = world.rows[0].length;
    var rows = world.rows.length;
    function project(lat, lon) {
      return {
        x: ((lon - world.lonLeft) / world.step + 0.5) * CELL,
        y: ((world.latTop - lat) / world.step + 0.5) * CELL
      };
    }

    var map = svg('svg', { viewBox: '0 0 ' + cols * CELL + ' ' + rows * CELL, class: 'map-svg', 'aria-hidden': 'true', focusable: 'false' });

    // Land dots, drawn as one path of tiny circles for speed.
    var d = [];
    world.rows.forEach(function (row, r) {
      for (var c = 0; c < row.length; c++) {
        if (row.charAt(c) !== '1') continue;
        var x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
        d.push('M' + (x - 3) + ' ' + y + 'a3 3 0 1 0 6 0a3 3 0 1 0-6 0');
      }
    });
    map.appendChild(svg('path', { d: d.join(''), class: 'map-land' }));

    var home = project(23.7, 90.4); // Dhaka
    var CALLERS = [
      { name: 'India', lat: 28.6, lon: 77.2, dy: -26 },
      { name: 'USA', lat: 39.0, lon: -98.0, dy: -26 },
      { name: 'Nigeria', lat: 9.1, lon: 7.5, dy: 46 }
    ];

    var arcs = svg('g', { class: 'map-arcs' });
    var pins = svg('g', { class: 'map-pins' });
    map.appendChild(arcs);
    map.appendChild(pins);

    var homeG = svg('g', { class: 'map-home' });
    homeG.appendChild(svg('circle', { cx: home.x, cy: home.y, r: 16, class: 'map-home-pulse' }));
    homeG.appendChild(svg('circle', { cx: home.x, cy: home.y, r: 9, class: 'map-home-dot' }));
    var homeLabel = svg('text', { x: home.x + 14, y: home.y + 40, class: 'map-label map-label-home' });
    homeLabel.textContent = 'Bangladesh';
    homeG.appendChild(homeLabel);
    pins.appendChild(homeG);

    var callerEls = CALLERS.map(function (c) {
      var p = project(c.lat, c.lon);
      var midX = (p.x + home.x) / 2;
      var lift = Math.min(260, Math.abs(home.x - p.x) * 0.35 + 40);
      var midY = Math.min(p.y, home.y) - lift;
      var arc = svg('path', { d: 'M' + p.x + ' ' + p.y + 'Q' + midX + ' ' + midY + ' ' + home.x + ' ' + home.y, class: 'map-arc', pathLength: 100 });
      arcs.appendChild(arc);
      var g = svg('g', { class: 'map-caller' });
      g.appendChild(svg('circle', { cx: p.x, cy: p.y, r: 10, class: 'map-caller-dot' }));
      var t = svg('text', { x: p.x, y: p.y + c.dy, class: 'map-label', 'text-anchor': 'middle' });
      t.textContent = c.name;
      g.appendChild(t);
      pins.appendChild(g);
      return { arc: arc, g: g };
    });

    var wrap = el('div', 'map-wrap');
    wrap.appendChild(map);

    var tally = el('div', 'map-tally');
    tally.setAttribute('aria-hidden', 'true');
    var count = el('span', 'map-count', '0');
    var countLabel = el('span', 'map-count-label', 'countries calling');
    var head = el('p', 'map-tally-head');
    head.appendChild(count);
    head.appendChild(countLabel);
    var chips = el('div', 'map-chips');
    for (var i = 0; i < 17; i++) {
      var chip = el('span', 'map-chip', i < 3 ? CALLERS[i].name : '');
      chips.appendChild(chip);
    }
    tally.appendChild(head);
    tally.appendChild(chips);

    host.appendChild(wrap);
    host.appendChild(tally);
    var chipEls = Array.prototype.slice.call(chips.children);

    function finalState() {
      host.classList.add('is-done');
      callerEls.forEach(function (c) { c.g.classList.add('is-on'); c.arc.classList.add('is-on', 'is-failed'); });
      chipEls.forEach(function (c) { c.classList.add('is-on'); });
      count.textContent = '17';
    }

    if (reduceMotion) { finalState(); return; }

    onceVisible(host, async function () {
      await wait(500);
      for (var i = 0; i < callerEls.length; i++) {
        callerEls[i].g.classList.add('is-on');
        callerEls[i].arc.classList.add('is-on');
        sfx('phone-buzz');
        chipEls[i].classList.add('is-on');
        count.textContent = String(i + 1);
        await wait(1300);
        callerEls[i].arc.classList.add('is-failed');
      }
      for (var j = 3; j < 17; j++) {
        chipEls[j].classList.add('is-on');
        count.textContent = String(j + 1);
        await wait(170);
      }
      host.classList.add('is-done');
    }, 0.45);
  })();
})();
