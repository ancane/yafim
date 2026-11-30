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
    var pick = document.querySelector('.theme-pick');
    if (pick) {
      pick.value = theme;
      // Catppuccin's member for the look: Macchiato dark, Latte light.
      var c = pick.querySelector('option[value="catppuccin"]');
      if (c) c.textContent = look === 'dark' ? 'Catppuccin Macchiato' : 'Catppuccin Latte';
    }
  }
  apply();

  document.addEventListener('DOMContentLoaded', function () {
    apply();
    var btn = document.querySelector('.look-btn');
    if (btn) btn.addEventListener('click', function () {
      look = look === 'dark' ? 'light' : 'dark';
      save(look, theme);
      apply();
    });
    var pick = document.querySelector('.theme-pick');
    if (pick) pick.addEventListener('change', function () {
      theme = THEMES.indexOf(pick.value) >= 0 ? pick.value : 'mint';
      save(look, theme);
      apply();
    });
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
