/* yafim's site: the help pages and keys.html. Which system's keys show, and the search, which runs here in the
   page: nothing typed is sent anywhere. Loaded in <head>, so the keys are right before it paints. */
(function () {
  var KEY = 'yafim-site-keys';
  var root = document.documentElement;
  var here = document.currentScript.src;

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
        if (input && input.value) search();
      });
    });

    var input = document.getElementById('help-find');
    var list = document.getElementById('help-topics');
    var found = document.querySelector('.found');
    showOs();
    if (!input) return; // keys.html has no search
    var all = list.innerHTML;
    var at = -1;

    // The text to search comes when it is first needed.
    var asked = false;
    function load() {
      if (asked) return;
      asked = true;
      var s = document.createElement('script');
      s.src = here.replace(/help\.js.*$/, 'help-index.js');
      s.onload = search;
      s.onerror = function () { asked = false; };
      document.head.appendChild(s);
    }

    function text(topic) {
      return topic.x.map(function (p) {
        return typeof p === 'string' ? p : p[os === 'mac' ? 0 : 1];
      }).join('');
    }
    function find(hay, needles) {
      var low = hay.toLowerCase();
      for (var i = 0; i < needles.length; i++) {
        var n = low.indexOf(needles[i]);
        if (n >= 0) return { at: n, len: needles[i].length };
      }
      return null;
    }
    /* The words around what was found, itself marked. */
    function snippet(hay, hit) {
      var small = document.createElement('small');
      var from = Math.max(0, hit.at - 30);
      if (from > 0) from = hay.indexOf(' ', from) + 1 || from;
      if (from > hit.at) from = hit.at;
      var mark = document.createElement('mark');
      mark.textContent = hay.substr(hit.at, hit.len);
      small.append((from > 0 ? '…' : '') + hay.slice(from, hit.at), mark,
        hay.substr(hit.at + hit.len, 50) + '…');
      return small;
    }

    function links() { return Array.prototype.slice.call(list.children); }
    function choose(i) {
      var rows = links();
      if (!rows.length) { at = -1; return; }
      at = Math.max(0, Math.min(rows.length - 1, i));
      rows.forEach(function (r, k) { r.classList.toggle('at', k === at); });
      rows[at].scrollIntoView({ block: 'nearest' });
    }

    function search() {
      var q = input.value.trim().toLowerCase();
      document.body.classList.toggle('searching', q !== '');
      if (!q) { list.innerHTML = all; found.textContent = ''; at = -1; return; }
      if (!window.YAFIM_HELP) { load(); return; }
      var needles = [q];
      var mac = asMac(q);
      if (os === 'mac' && mac) needles.unshift(mac.toLowerCase());
      var titled = [], inside = [];
      window.YAFIM_HELP.forEach(function (t) {
        var body = text(t);
        var hit = find(body, needles);
        var inTitle = find(t.t, [q]);
        if (!hit && !inTitle) return;
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = t.s + '.html';
        a.textContent = t.t;
        if (hit) a.append(snippet(body, hit));
        li.append(a);
        (inTitle ? titled : inside).push(li);
      });
      var rows = titled.concat(inside);
      list.replaceChildren.apply(list, rows);
      found.textContent = rows.length
        ? rows.length + (rows.length === 1 ? ' topic' : ' topics')
        : 'Nothing matches “' + input.value.trim() + '”';
      choose(0);
    }

    input.addEventListener('focus', load);
    input.addEventListener('input', search);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); choose(at + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); choose(at - 1); }
      else if (e.key === 'Enter' && at >= 0) { e.preventDefault(); links()[at].querySelector('a').click(); }
      else if (e.key === 'Escape') {
        e.preventDefault();
        if (input.value) { input.value = ''; search(); } else input.blur();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      e.preventDefault();
      input.focus();
      input.select();
    });

    // The topic you are on, in view in the list beside it.
    var current = list.querySelector('[aria-current]');
    var side = document.querySelector('.side');
    if (current && side.scrollHeight > side.clientHeight) {
      side.scrollTop = current.offsetTop - side.clientHeight / 2;
    }
  });
})();
