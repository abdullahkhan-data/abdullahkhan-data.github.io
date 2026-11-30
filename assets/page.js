/* Small script for the static sub-pages (/work/...): theme toggle only. */
(function () {
  var root = document.documentElement;
  function isDark() {
    var t = root.dataset.theme;
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  }
  var btn = document.getElementById('themeBtn');
  if (btn) btn.addEventListener('click', function () {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  });
})();
