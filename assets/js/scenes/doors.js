/* =========================================================
   Red July: the marked doors (WP4, Scene 6)
   Eight doors carry made-up ink marks from four families.
   The reader sorts them into groups by drag, tap or keyboard.
   The groups form, but no "answer" is ever revealed.
   ========================================================= */
(function () {
  'use strict';

  var host = document.querySelector('[data-interaction="doors"]');
  if (!host) return;

  /* Made-up glyphs, 40x40 viewBox, drawn as strokes. Not real marks. */
  var GLYPHS = {
    A1: { fam: 'A', d: 'M20 10a10 10 0 1 0 .01 0Z M13 13L27 27 M27 13L13 27', label: 'a circle with a cross' },
    A2: { fam: 'A', d: 'M20 10a10 10 0 1 0 .01 0Z M13 27L27 13', label: 'a circle with a slash' },
    B1: { fam: 'B', d: 'M10 27L20 10L30 27 M20 33h.01', label: 'an arrowhead over a dot' },
    B2: { fam: 'B', d: 'M10 25L20 9L30 25 M12 32H28', label: 'an arrowhead over a line' },
    C1: { fam: 'C', d: 'M15 10V30 M25 10V30', label: 'two upright lines' },
    C2: { fam: 'C', d: 'M14 10V30 M26 10V30 M20 20h.01', label: 'two upright lines around a dot' },
    D1: { fam: 'D', d: 'M10 20L17 28L31 11', label: 'a tick' },
    D2: { fam: 'D', d: 'M10 18L17 26L31 9 M10 33H30', label: 'a tick over a line' }
  };
  var ORDER = ['A1', 'C1', 'D2', 'B1', 'C2', 'A2', 'B2', 'D1'];
  var TILT = [-6, 4, -3, 7, -5, 3, -8, 5];

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sfx(n, mode) { var S = window.RedJulySound; if (S) S[mode || 'play'](n); }

  // A knock at the door when the scene first comes into view.
  if ('IntersectionObserver' in window) {
    var knockIO = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { knockIO.disconnect(); sfx('knock'); }
    }, { threshold: 0.5 });
    knockIO.observe(host);
  }

  function svgMark(key, n) {
    return '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" style="transform:rotate(' + TILT[n] + 'deg)">' +
      '<path d="' + GLYPHS[key].d + '"/></svg>';
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  var live = el('div', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  host.appendChild(live);
  function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 60); }

  /* ---- Build ---- */
  var intro = el('p', 'doors-intro', 'Sort the marks: put the ones that look alike in the same group. Drag a door to a group, or tap a door and then a group.');
  var grid = el('div', 'doors-grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Marked doors');
  var trays = el('div', 'doors-trays');
  trays.setAttribute('role', 'group');
  trays.setAttribute('aria-label', 'Groups');
  var status = el('p', 'doors-status');
  var skip = el('button', 'doors-skip', 'Skip the puzzle');
  skip.type = 'button';

  host.appendChild(intro);
  host.appendChild(grid);
  host.appendChild(trays);
  host.appendChild(status);
  host.appendChild(skip);

  var doors = ORDER.map(function (key, n) {
    var b = el('button', 'door', '<span class="door-panel"></span><span class="door-knob"></span><span class="door-mark">' + svgMark(key, n) + '</span>');
    b.type = 'button';
    b.dataset.key = key;
    b.dataset.fam = GLYPHS[key].fam;
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Door ' + (n + 1) + ': ' + GLYPHS[key].label);
    grid.appendChild(b);
    return b;
  });

  var bins = [1, 2, 3, 4].map(function (n) {
    var b = el('button', 'tray', '<span class="tray-title">Group ' + n + '</span><span class="tray-marks"></span>');
    b.type = 'button';
    b.dataset.fam = '';
    b.setAttribute('aria-label', 'Group ' + n + ', empty');
    trays.appendChild(b);
    return b;
  });

  var selected = null;
  var placedCount = 0;

  function select(door) {
    if (door.dataset.placed) return;
    if (selected) { selected.classList.remove('is-selected'); selected.setAttribute('aria-pressed', 'false'); }
    if (selected === door) { selected = null; host.classList.remove('has-selection'); return; }
    selected = door;
    door.classList.add('is-selected');
    sfx('knock');
    door.setAttribute('aria-pressed', 'true');
    host.classList.add('has-selection');
    announce(GLYPHS[door.dataset.key].label + ' selected. Now choose a group.');
  }

  function nudge(node) {
    node.classList.remove('is-refused');
    void node.offsetWidth;
    node.classList.add('is-refused');
  }

  function binLabel(bin) {
    var n = bin.querySelectorAll('.tray-marks svg').length;
    var title = bin.querySelector('.tray-title').textContent;
    bin.setAttribute('aria-label', title + ', ' + (n ? n + (n === 1 ? ' mark' : ' marks') : 'empty'));
  }

  function place(door, bin) {
    var fam = door.dataset.fam;
    var famBin = bins.filter(function (b) { return b.dataset.fam === fam; })[0];

    if (bin.dataset.fam && bin.dataset.fam !== fam) {
      nudge(bin);
      status.textContent = 'These marks don’t look alike.';
      sfx('reject');
      announce('These marks don’t look alike. Try another group.');
      return false;
    }
    if (!bin.dataset.fam && famBin) {
      nudge(famBin);
      status.textContent = 'A group with marks like this one already exists.';
      sfx('reject');
      announce('Marks like this already have a group: ' + famBin.querySelector('.tray-title').textContent + '.');
      return false;
    }

    bin.dataset.fam = fam;
    bin.querySelector('.tray-marks').insertAdjacentHTML('beforeend', door.querySelector('.door-mark').innerHTML);
    binLabel(bin);
    door.dataset.placed = '1';
    door.classList.remove('is-selected');
    door.classList.add('is-placed');
    door.setAttribute('aria-pressed', 'false');
    door.setAttribute('aria-disabled', 'true');
    if (selected === door) { selected = null; host.classList.remove('has-selection'); }
    placedCount += 1;
    sfx('accept');
    status.textContent = '';
    announce('Placed in ' + bin.querySelector('.tray-title').textContent + '.');
    if (placedCount === doors.length) complete();
    return true;
  }

  function complete(skipped) {
    host.classList.add('is-complete');
    bins.forEach(function (b) {
      b.querySelector('.tray-title').textContent = '?';
      b.setAttribute('aria-label', 'A group of marks. Meaning unknown.');
      b.disabled = true;
    });
    doors.forEach(function (d) { d.setAttribute('aria-disabled', 'true'); });
    skip.remove();
    status.textContent = skipped ? 'The marks stayed on the doors.' : 'The groups formed, but no answer came.';
    announce(status.textContent);
  }

  skip.addEventListener('click', function () {
    if (selected) { selected.classList.remove('is-selected'); selected = null; }
    complete(true);
  });

  bins.forEach(function (bin) {
    bin.addEventListener('click', function () {
      if (!selected) { status.textContent = 'Choose a door first.'; return; }
      place(selected, bin);
    });
  });

  /* ---- Tap and pointer drag on doors ---- */
  doors.forEach(function (door) {
    var startX = 0, startY = 0, pid = null, dragging = false, ghost = null, lastDragEnd = 0, overBin = null;

    door.addEventListener('click', function () {
      if (Date.now() - lastDragEnd < 400) return;
      if (host.classList.contains('is-complete')) return;
      select(door);
    });

    door.addEventListener('pointerdown', function (e) {
      if (door.dataset.placed || host.classList.contains('is-complete') || e.button > 0) return;
      pid = e.pointerId; startX = e.clientX; startY = e.clientY; dragging = false;
      door.setPointerCapture(pid);
    });

    door.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 8) {
        dragging = true;
        ghost = el('div', 'door-ghost', door.querySelector('.door-mark').innerHTML);
        document.body.appendChild(ghost);
        door.classList.add('is-lifted');
      }
      if (!dragging) return;
      e.preventDefault();
      ghost.style.transform = 'translate(' + (e.clientX - 28) + 'px,' + (e.clientY - 28) + 'px)';
      overBin = null;
      bins.forEach(function (b) {
        var r = b.getBoundingClientRect();
        var over = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
        b.classList.toggle('is-over', over);
        if (over) overBin = b;
      });
    });

    function end(e) {
      if (e.pointerId !== pid) return;
      pid = null;
      if (!dragging) return;
      lastDragEnd = Date.now();
      dragging = false;
      if (ghost) { ghost.remove(); ghost = null; }
      door.classList.remove('is-lifted');
      bins.forEach(function (b) { b.classList.remove('is-over'); });
      if (overBin) place(door, overBin);
      overBin = null;
    }
    door.addEventListener('pointerup', end);
    door.addEventListener('pointercancel', end);
  });

  host.classList.add('is-ready');
  if (reduceMotion) host.classList.add('is-still');
})();
