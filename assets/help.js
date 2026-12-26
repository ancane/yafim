/* yafim's site: Help (help/index.html) and keys.html. Which system's keys show, which topic is open, and the
   search, which runs here in the page: nothing typed is sent anywhere. Loaded in <head>, so the page is right
   before it paints. */
(function () {
  var KEY = 'yafim-site-keys';
  var root = document.documentElement;
  var osChanged = function () {};
  // Before anything paints: an address with a topic never shows the cards first.
  root.classList.add('js');
  root.classList.toggle('open', location.hash.length > 1);

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  var os = saved();
  if (os !== 'mac' && os !== 'pc') {
    os = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'mac' : 'pc';
  }
  root.setAttribute('data-os', os);

  /* A chord typed in words as a Mac shows it: "cmd+shift+s" is ⇧⌘S. */
  var MODS = { ctrl: '⌃', control: '⌃', alt: '⌥', opt: '⌥', option: '⌥', shift: '⇧', cmd: '⌘', command: '⌘' };
  var KEYS = { enter: '↩', return: '↩', esc: '⎋', escape: '⎋', tab: '⇥', backspace: '⌫', delete: '⌦', left: '←', right: '→', up: '↑', down: '↓' };
  function asMac(q) {
    var parts = q.split('+').map(function (p) { return p.trim(); });
    if (parts.length < 2) return null;
    var key = parts.pop();
    var mods = parts.map(function (p) { return MODS[p]; });
    if (!key || mods.indexOf(undefined) >= 0) return null;
    return ['⌃', '⌥', '⇧', '⌘'].filter(function (m) { return mods.indexOf(m) >= 0; }).join('')
      + (KEYS[key] || key);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.os button'));
    function showOs() {
      root.setAttribute('data-os', os);
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-os') === os ? 'true' : 'false');
      });
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        os = b.getAttribute('data-os');
        try { localStorage.setItem(KEY, os); } catch (e) {}
        showOs();
        osChanged();
      });
    });

    showOs();
    if (document.getElementById('help-topics')) help();
  });

  /* Help is one page: the list, the cards and every topic's text are in it. An address picks what
     shows: "#editor" a topic, "#remote-folders/ftp" a heading in it, none the cards. */
  function help() {
    var input = document.getElementById('help-find');
    var found = document.querySelector('.found');
    var main = document.getElementById('text');
    var home = location.pathname + location.search;
    var title = document.title;
    function all(q) { return Array.prototype.slice.call(document.querySelectorAll(q)); }
    var topics = all('.topic').map(function (el) {
      var to = 'a[href="#' + el.id + '"]';
      return {
        el: el,
        title: el.querySelector('h1').textContent,
        row: document.querySelector('#help-topics ' + to).parentNode,
        card: document.querySelector('#help-cards ' + to).parentNode,
        text: {}
      };
    });

    /* ── What shows ── */
    var key = null;    // the address shown
    var places = {};   // how far down each address was, for Back and Forward
    var picked = null; // the link clicked: its topic from the top, not where it was
    history.scrollRestoration = 'manual';

    /* Scrolls the list alone, never the page, until a row in it is in view under the search. */
    var side = document.querySelector('.side');
    function inSide(row) {
      var r = row.getBoundingClientRect();
      var top = document.querySelector('.find').getBoundingClientRect().bottom;
      var bottom = Math.min(side.getBoundingClientRect().bottom, window.innerHeight);
      if (r.top < top) side.scrollTop -= top - r.top;
      else if (r.bottom > bottom) side.scrollTop += r.bottom - bottom + 8;
    }

    function show() {
      var hash = decodeURIComponent(location.hash.slice(1));
      var name = hash.split('/')[0];
      var topic = null;
      topics.forEach(function (t) {
        var names = [t.el.id].concat((t.el.dataset.was || '').split(' '));
        if (name && names.indexOf(name) >= 0) topic = t;
      });
      root.classList.toggle('open', !!topic);
      topics.forEach(function (t) {
        t.el.classList.toggle('shown', t === topic);
        var a = t.row.querySelector('a');
        if (t === topic) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      document.title = topic ? topic.title + ' — yafim help' : title;
      key = hash;
      var heading = topic && hash !== name
        && document.getElementById(topic.el.id + hash.slice(name.length));
      // At once: the site scrolls smoothly otherwise.
      if (heading && (picked || places[key] === undefined)) heading.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: (!picked && places[key]) || 0, behavior: 'instant' });
      if (topic) inSide(topic.row);
      // The keyboard stays on a topic picked in the list; from a card, gone now, it goes to the text.
      var on = document.activeElement;
      if (picked && picked.getClientRects && picked.closest('.side')) picked.focus({ preventScroll: true });
      else if (on !== input) main.focus({ preventScroll: true });
      picked = null;
    }
    function cards() {
      if (!location.hash) return;
      history.pushState(null, '', home);
      picked = true;
      show();
    }
    window.addEventListener('scroll', function () {
      if (decodeURIComponent(location.hash.slice(1)) === key) places[key] = window.scrollY;
    }, { passive: true });
    window.addEventListener('popstate', show);
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a');
      if (!a) return;
      if (a.classList.contains('skip')) {
        e.preventDefault();
        main.focus();
      } else if (a.classList.contains('back')) {
        e.preventDefault();
        input.value = '';
        search();
        cards();
      } else if (/^#./.test(a.getAttribute('href')) && !a.classList.contains('to-top')) {
        e.preventDefault();
        if (a.hash !== location.hash) history.pushState(null, '', a.hash);
        picked = a;
        show();
      }
    });

    /* ── The search ── */
    var hits = topics;
    var at = -1;

    /* A topic's text with one system's keys. */
    function text(t) {
      if (!t.text[os]) {
        var copy = t.el.cloneNode(true);
        copy.querySelectorAll('h1, .on-page, .both, .' + (os === 'mac' ? 'pc' : 'mac'))
          .forEach(function (n) { n.remove(); });
        t.text[os] = Array.prototype.map.call(copy.children, function (n) { return n.textContent; })
          .join(' ').replace(/\s+/g, ' ').trim();
      }
      return t.text[os];
    }
    function find(hay, needles) {
      var low = hay.toLowerCase();
      for (var i = 0; i < needles.length; i++) {
        var n = low.indexOf(needles[i]);
        if (n >= 0) return { at: n, len: needles[i].length };
      }
      return null;
    }
    /* The words around what was found, itself marked: on the card, in place of its first words. */
    function snippet(hay, hit) {
      var span = document.createElement('span');
      span.className = 'hit';
      var from = Math.max(0, hit.at - 30);
      if (from > 0) from = hay.indexOf(' ', from) + 1 || from;
      if (from > hit.at) from = hit.at;
      var mark = document.createElement('mark');
      mark.textContent = hay.substr(hit.at, hit.len);
      span.append((from > 0 ? '…' : '') + hay.slice(from, hit.at), mark,
        hay.substr(hit.at + hit.len, 90) + '…');
      return span;
    }
    function choose(i) {
      at = hits.length ? Math.max(0, Math.min(hits.length - 1, i)) : -1;
      hits.forEach(function (t, k) {
        t.row.classList.toggle('at', k === at);
        t.card.classList.toggle('at', k === at);
      });
      if (at < 0) return;
      inSide(hits[at].row);
      hits[at].card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    function search() {
      var q = input.value.trim().toLowerCase();
      topics.forEach(function (t) {
        var old = t.card.querySelector('.hit');
        if (old) old.remove();
        t.card.classList.remove('at', 'found-in');
        t.row.classList.remove('at');
      });
      var titled = topics, inside = [];
      if (q) {
        var needles = [q];
        var mac = asMac(q);
        if (os === 'mac' && mac) needles.unshift(mac.toLowerCase());
        titled = [];
        topics.forEach(function (t) {
          var hit = find(text(t), needles);
          var named = find(t.title, [q]);
          if (hit && !named) {
            t.card.classList.add('found-in');
            t.card.querySelector('a').append(snippet(text(t), hit));
          }
          if (named) titled.push(t); else if (hit) inside.push(t);
        });
      }
      hits = titled.concat(inside);
      topics.forEach(function (t) { t.row.hidden = t.card.hidden = hits.indexOf(t) < 0; });
      hits.forEach(function (t) { t.row.parentNode.append(t.row); t.card.parentNode.append(t.card); });
      found.textContent = !q ? ''
        : hits.length ? hits.length + (hits.length === 1 ? ' topic' : ' topics')
        : 'Nothing matches “' + input.value.trim() + '”';
      if (q) choose(0); else at = -1;
    }
    osChanged = function () { if (input.value) search(); };

    input.addEventListener('input', function () { cards(); search(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); choose(at + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); choose(at - 1); }
      else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); hits[at].row.querySelector('a').click(); }
      else if (e.key === 'Escape') {
        e.preventDefault();
        if (input.value) { input.value = ''; search(); } else input.blur();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      if (!input.getClientRects().length) return;
      e.preventDefault();
      input.focus();
      input.select();
    });

    show();
  }
})();
