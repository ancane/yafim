/* yafim's site: the theme switch. Loaded in <head>, so the look is set before the page paints;
   the controls are wired once the page is there. The choice is kept in this browser only. */
(function () {
  var KEY = 'yafim-site-theme';
  var THEMES = ['mint', 'amber', 'catppuccin'];
  var root = document.documentElement;

  function saved() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(look, theme) {
    try { localStorage.setItem(KEY, JSON.stringify({ look: look, theme: theme })); } catch (e) {}
  }
  function systemLook() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light' : 'dark';
  }

  var s = saved();
  var look = s.look === 'light' || s.look === 'dark' ? s.look : systemLook();
  var theme = THEMES.indexOf(s.theme) >= 0 ? s.theme : 'mint';

  function apply() {
    root.setAttribute('data-look', look);
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
    var btn = document.querySelector('.look-btn');
    if (btn) {
      var to = look === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', 'Switch to the ' + to + ' look');
      btn.setAttribute('title', 'Switch to the ' + to + ' look');
    }
    var name = document.querySelector('.theme-name');
    var options = document.querySelectorAll('.theme-list [role="option"]');
    options.forEach(function (o) {
      var on = o.getAttribute('data-value') === theme;
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && name) name.textContent = o.textContent.trim();
    });
  }
  apply();

  /* The theme menu: a button that opens a listbox (WAI-ARIA's select-only combobox pattern,
     with the list taking the keyboard while open). */
  function wireMenu() {
    var button = document.querySelector('.theme-btn');
    var list = document.querySelector('.theme-list');
    if (!button || !list) return;
    var options = Array.prototype.slice.call(list.querySelectorAll('[role="option"]'));
    var active = 0;

    function setActive(i) {
      active = (i + options.length) % options.length;
      options.forEach(function (o, k) { o.classList.toggle('active', k === active); });
      list.setAttribute('aria-activedescendant', options[active].id);
    }
    function open() {
      list.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      setActive(Math.max(0, THEMES.indexOf(theme)));
      list.focus();
    }
    function close(refocus) {
      if (list.hidden) return;
      list.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      if (refocus) button.focus();
    }
    function choose(i) {
      theme = options[i].getAttribute('data-value');
      save(look, theme);
      apply();
      close(true);
    }

    button.addEventListener('click', function () {
      if (list.hidden) open(); else close(true);
    });
    button.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
    });
    list.addEventListener('keydown', function (e) {
      switch (e.key) {
        case 'ArrowDown': e.preventDefault(); setActive(active + 1); break;
        case 'ArrowUp': e.preventDefault(); setActive(active - 1); break;
        case 'Home': e.preventDefault(); setActive(0); break;
        case 'End': e.preventDefault(); setActive(options.length - 1); break;
        case 'Enter': case ' ': e.preventDefault(); choose(active); break;
        case 'Escape': e.preventDefault(); close(true); break;
        case 'Tab': close(false); break;
        default:
          // A letter jumps to the theme that starts with it.
          if (e.key.length === 1) {
            var k = e.key.toLowerCase();
            for (var n = 1; n <= options.length; n++) {
              var j = (active + n) % options.length;
              if (options[j].textContent.trim().toLowerCase().indexOf(k) === 0) { setActive(j); break; }
            }
          }
      }
    });
    options.forEach(function (o, i) {
      o.addEventListener('mousemove', function () { if (active !== i) setActive(i); });
      o.addEventListener('click', function () { choose(i); });
    });
    // A click anywhere else closes it.
    document.addEventListener('mousedown', function (e) {
      if (!list.hidden && !list.contains(e.target) && !button.contains(e.target)) close(false);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    apply();
    var btn = document.querySelector('.look-btn');
    if (btn) btn.addEventListener('click', function () {
      look = look === 'dark' ? 'light' : 'dark';
      save(look, theme);
      apply();
    });
    wireMenu();
    // Until a look is picked here, follow the system's when it changes.
    if (!saved().look && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () {
        if (saved().look) return;
        look = systemLook();
        apply();
      });
    }
  });
})();
