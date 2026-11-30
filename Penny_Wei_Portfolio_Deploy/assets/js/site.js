(function () {
  var root = document.documentElement;

  // Theme: follows the OS until the visitor picks one
  var themeBtn = document.querySelector('.theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = root.getAttribute('data-theme') ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = cur === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // Mobile menu
  var menuBtn = document.querySelector('.menu-btn');
  var links = document.querySelector('.nav-links');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open);
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Section tabs: highlight the section in view
  var tabs = document.querySelectorAll('.tabs a');
  if (tabs.length && 'IntersectionObserver' in window) {
    var byId = {};
    tabs.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        tabs.forEach(function (a) { a.classList.remove('on'); a.removeAttribute('aria-current'); });
        var a = byId[en.target.id];
        if (a) {
          a.classList.add('on'); a.setAttribute('aria-current', 'true');
          var ol = a.parentElement.parentElement;
          ol.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  // "What can this card do?" demo (CityFitness)
  var demo = document.querySelector('[data-demo="card"]');
  if (demo) {
    var states = {
      black: { book: false, attend: false, note: 'Black Card: the class is visible and its details can be read, but it needs Premium, so Book is off.' },
      pro: { book: true, attend: true, note: 'Premium: one attribute says yes, so View, Book and Attend all agree.' }
    };
    var set = function (key) {
      var s = states[key];
      demo.querySelectorAll('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.card === key); });
      ['book', 'attend'].forEach(function (k) {
        var el = demo.querySelector('[data-state="' + k + '"]');
        el.classList.toggle('no', !s[k]);
        el.querySelector('span').textContent = s[k] ? 'Allowed' : 'Not allowed';
        el.querySelector('use').setAttribute('href', s[k] ? '#i-check' : '#i-x');
      });
      demo.querySelector('[data-note]').textContent = s.note;
    };
    demo.querySelectorAll('.seg button').forEach(function (b) {
      b.addEventListener('click', function () { set(b.dataset.card); });
    });
    set('black');
  }

  // Greyscale check for the access-state component
  document.querySelectorAll('[data-grey]').forEach(function (b) {
    var t = document.getElementById(b.getAttribute('aria-controls'));
    b.addEventListener('click', function () {
      var on = t.classList.toggle('grey');
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? 'Back to colour' : 'View in greyscale';
    });
  });

  // Open collapsed detail sections when a link points inside them
  function openTarget() {
    var id = location.hash.slice(1); if (!id) return;
    var el = document.getElementById(id); if (!el) return;
    var d = el.closest('details');
    while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); }
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView();
  }
  window.addEventListener('hashchange', openTarget);
  if (location.hash) setTimeout(openTarget, 0);

  // CityFitness upgrade flow: pin the stage and drive the three screens by scroll progress.
  // Narrow screens, reduced motion or very short windows keep the stacked layout.
  var sq = document.querySelector('.scrolly');
  if (sq && window.matchMedia) {
    var track = sq.querySelector('.sq-track');
    var items = [].slice.call(sq.querySelectorAll('.sq-item'));
    var mq = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    var windows = [[-0.3, 0.08], [0.18, 0.46], [0.5, 0.78]]; // Schedule rises as the section arrives; last 22% is reading time
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    var on = false, travel = 0;

    var layout = function () {
      var nav = document.querySelector('.nav'), tabs = document.querySelector('.tabs');
      var top = (nav ? nav.offsetHeight : 0) + (tabs ? tabs.offsetHeight : 0);
      var stageH = window.innerHeight - top;
      var enable = mq.matches && stageH >= 560;
      sq.classList.toggle('is-pinned', enable);
      on = enable;
      if (!enable) { items.forEach(function (it) { it.style.removeProperty('--e'); it.style.removeProperty('--o'); it.style.removeProperty('--c'); }); return; }
      travel = Math.round(window.innerHeight * 1.7);
      var pw = Math.min(250, Math.floor((stageH - 150) / 2.36));
      sq.style.setProperty('--sq-top', top + 'px');
      sq.style.setProperty('--sq-stage-h', stageH + 'px');
      sq.style.setProperty('--sq-travel', travel + 'px');
      sq.style.setProperty('--sq-rise', Math.round(stageH * 0.75) + 'px');
      sq.style.setProperty('--sq-pw', pw + 'px');
      update();
    };
    var update = function () {
      if (!on) return;
      var p = -track.getBoundingClientRect().top / travel;
      items.forEach(function (it, i) {
        var w = windows[i] || windows[windows.length - 1];
        var l = clamp((p - w[0]) / (w[1] - w[0]));
        it.style.setProperty('--e', ease(l).toFixed(4));
        it.style.setProperty('--o', clamp(l * 1.8).toFixed(3));
        it.style.setProperty('--c', clamp((l - 0.7) / 0.3).toFixed(3));
      });
    };
    var onScroll = function () { if (on) update(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', layout);
    if (mq.addEventListener) mq.addEventListener('change', layout); else if (mq.addListener) mq.addListener(layout);
    layout();
  }

  // Te Papa step switcher: ARIA tabs, one panel at a time, stable height.
  [].forEach.call(document.querySelectorAll('.steps-demo'), function (demo) {
    var tabs = [].slice.call(demo.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var select = function (i, focus) {
      tabs.forEach(function (t, n) {
        var on = n === i;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        if (on) panels[n].removeAttribute('hidden'); else panels[n].setAttribute('hidden', '');
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, to = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') to = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') to = (i - 1 + n) % n;
        else if (k === 'Home') to = 0;
        else if (k === 'End') to = n - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
    demo.classList.add('is-tabs');
    select(0, false);
  });
})();
