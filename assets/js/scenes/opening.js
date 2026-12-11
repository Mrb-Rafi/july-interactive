/* =========================================================
   Red July: opening interactions (WP3)
   Scene 1  Telegram message types itself; "interesting" crosses itself out
   Scene 2  Cards slide in (CSS, staggered here)
   Scene 4  The helicopter choice
   Scene 5  The pocket: drag, tap or use the keyboard
   Each block only enhances markup that already reads on its own.
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sfx(n, mode) { var S = window.RedJulySound; if (S) S[mode || 'play'](n); }

  /* Run fn once, the first time el is at least `ratio` visible. */
  function onceVisible(el, fn, ratio) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: ratio || 0.5 });
    io.observe(el);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  /* A polite live region for announcing outcomes to screen readers. */
  var live = el('div', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  document.body.appendChild(live);
  function announce(msg) {
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 60);
  }

  /* ---------------------------------------------------------
     Scene 1: the message types itself out
     --------------------------------------------------------- */
  (function telegram() {
    var chat = document.querySelector('[data-interaction="telegram"]');
    if (!chat) return;
    var bubble = chat.querySelector('.chat-bubble');
    var original = bubble.querySelector('p');
    var target = original.querySelector('.strike-target');

    // Make "interesting" a button the reader can press once typing is done.
    var strike = el('button', 'strike-target');
    strike.type = 'button';
    strike.textContent = target.textContent;
    strike.setAttribute('aria-pressed', 'false');
    strike.setAttribute('aria-label', 'interesting (press to cross it out)');
    target.replaceWith(strike);

    strike.addEventListener('click', function () {
      if (strike.classList.contains('is-struck')) return;
      strike.classList.add('is-struck');
      strike.setAttribute('aria-pressed', 'true');
      strike.setAttribute('aria-label', 'interesting, crossed out');
      chat.classList.add('is-struck');
      sfx('strike');
      announce('Interesting, crossed out. Within days, it was life or death.');
    });

    var hint = el('p', 'chat-hint', 'Tap the word “interesting”.');
    hint.setAttribute('aria-hidden', 'true');

    if (reduceMotion) { chat.appendChild(hint); chat.classList.add('is-typed'); return; }

    // Visual typing layer. The real paragraph stays in the DOM for screen readers.
    var fullText = original.textContent.replace(/\s+/g, ' ').trim();
    var typed = el('p', 'chat-typed');
    typed.setAttribute('aria-hidden', 'true');
    var caret = el('span', 'chat-caret');
    bubble.appendChild(typed);
    original.classList.add('chat-original');
    chat.classList.add('is-waiting');

    var timer = null;
    var i = 0;

    function finish() {
      if (timer) window.clearTimeout(timer);
      typed.remove();
      original.classList.remove('chat-original');
      chat.classList.remove('is-waiting', 'is-typing');
      chat.classList.add('is-typed');
      chat.appendChild(hint);
      bubble.removeEventListener('click', finish);
      sfx('typing', 'stop');
      chat.removeEventListener('focusin', finish);
    }

    function step() {
      i += 1;
      typed.textContent = fullText.slice(0, i);
      typed.appendChild(caret);
      if (i >= fullText.length) { timer = window.setTimeout(finish, 350); return; }
      var ch = fullText.charAt(i - 1);
      var delay = ch === '.' || ch === '…' ? 200 : ch === ',' ? 90 : 14;
      timer = window.setTimeout(step, delay);
    }

    onceVisible(chat, function () {
      chat.classList.remove('is-waiting');
      chat.classList.add('is-typing');
      bubble.addEventListener('click', finish); // tap to skip the typing
      chat.addEventListener('focusin', finish); // keyboard users get the full text at once
      sfx('typing', 'loop');
      timer = window.setTimeout(step, 700);
    }, 0.6);
  })();

  /* ---------------------------------------------------------
     Scene 2: stagger the cards
     --------------------------------------------------------- */
  document.querySelectorAll('#s2 .card').forEach(function (card, n) {
    card.style.transitionDelay = (n * 160) + 'ms';
  });

  /* ---------------------------------------------------------
     Scene 4: the helicopter choice
     --------------------------------------------------------- */
  (function helicopter() {
    var choice = document.querySelector('[data-interaction="helicopter"]');
    if (!choice) return;
    var options = Array.prototype.slice.call(choice.querySelectorAll('.option'));

    // The window with a sweeping searchlight.
    var win = el('div', 'window-scene');
    win.setAttribute('aria-hidden', 'true');
    win.innerHTML = '<div class="window-frame"><span></span><span></span><span></span><span></span></div><div class="searchlight"></div>';
    choice.parentNode.insertBefore(win, choice);

    var buttons = el('div', 'choice-buttons');
    options.forEach(function (opt, n) {
      var h = opt.querySelector('h3');
      var p = opt.querySelector('p');
      p.id = 'heli-outcome-' + n;
      var b = el('button', 'choice-button', h.textContent);
      b.type = 'button';
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', p.id);
      buttons.appendChild(b);
      opt.classList.add('is-collapsed');

      b.addEventListener('click', function () {
        opt.classList.remove('is-collapsed');
        opt.classList.add('is-chosen');
        b.setAttribute('aria-expanded', 'true');
        b.classList.add('is-chosen');
        choice.classList.add('has-choice');
        win.classList.add('is-dark');
        var other = choice.querySelector('.option.is-collapsed');
        if (other && !choice.querySelector('.choice-other')) {
          var again = el('button', 'choice-other', 'See the other choice');
          again.type = 'button';
          again.addEventListener('click', function () {
            choice.querySelectorAll('.option').forEach(function (o) { o.classList.remove('is-collapsed'); });
            buttons.querySelectorAll('.choice-button').forEach(function (x) { x.setAttribute('aria-expanded', 'true'); });
            again.remove();
          });
          choice.appendChild(again);
        }
        announce(p.textContent);
      });
    });
    choice.querySelector('.prompt').after(buttons);
    choice.classList.add('is-enhanced');
  })();

  /* ---------------------------------------------------------
     Scene 5: the pocket
     --------------------------------------------------------- */
  (function pocket() {
    var wrap = document.querySelector('[data-interaction="pocket"]');
    if (!wrap) return;
    var list = wrap.querySelector('.pocket-items');
    var items = Array.prototype.slice.call(list.querySelectorAll('.pocket-item'));

    var zone = el('div', 'pocket-zone');
    zone.innerHTML = '<span class="pocket-zone-label">Your pocket</span><span class="pocket-zone-hint">Drag an item here, or tap it</span>';
    zone.setAttribute('aria-hidden', 'true');
    list.after(zone);

    var done = el('p', 'pocket-done', 'You can step outside.');
    done.hidden = true;
    zone.after(done);

    wrap.classList.add('is-enhanced');

    function decide(item) {
      if (item.dataset.state) return;
      var verdict = item.dataset.verdict;
      var outcome = item.querySelector('p');
      item.dataset.state = verdict;
      item.querySelector('.pocket-button').setAttribute('aria-disabled', 'true');
      if (verdict === 'accepted') {
        zone.querySelector('.pocket-zone-hint').textContent = item.querySelector('.pocket-button').textContent;
        zone.classList.add('is-filled');
        sfx('accept');
        done.hidden = false;
        announce('Carried: ' + item.querySelector('.pocket-button').textContent + '. ' + outcome.textContent + ' You can step outside.');
      } else {
        sfx('reject');
        announce('Not this: ' + item.querySelector('.pocket-button').textContent + '. ' + outcome.textContent);
      }
    }

    items.forEach(function (item) {
      var h = item.querySelector('h3');
      var b = el('button', 'pocket-button', h.textContent);
      b.type = 'button';
      h.replaceWith(b);

      var lastDragEnd = 0;
      b.addEventListener('click', function () {
        if (Date.now() - lastDragEnd < 400) return; // the click that ends a drag
        decide(item);
      });

      /* Pointer dragging (mouse, touch, pen). Taps still go through the click handler. */
      var startX = 0, startY = 0, dragging = false, pid = null;

      b.addEventListener('pointerdown', function (e) {
        if (item.dataset.state || e.button > 0) return;
        startX = e.clientX; startY = e.clientY; pid = e.pointerId; dragging = false;
        b.setPointerCapture(pid);
      });

      b.addEventListener('pointermove', function (e) {
        if (e.pointerId !== pid) return;
        var dx = e.clientX - startX, dy = e.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) > 8) { dragging = true; item.classList.add('is-dragging'); }
        if (!dragging) return;
        e.preventDefault();
        item.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        var z = zone.getBoundingClientRect();
        zone.classList.toggle('is-over', e.clientX > z.left && e.clientX < z.right && e.clientY > z.top && e.clientY < z.bottom);
      });

      function end(e) {
        if (e.pointerId !== pid) return;
        pid = null;
        if (!dragging) return;
        lastDragEnd = Date.now();
        var over = zone.classList.contains('is-over');
        zone.classList.remove('is-over');
        item.classList.remove('is-dragging');
        item.style.transform = '';
        if (over) decide(item);
      }
      b.addEventListener('pointerup', end);
      b.addEventListener('pointercancel', end);
    });
  })();
})();
