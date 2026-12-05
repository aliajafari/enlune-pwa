/* global localStorage, document */
// Applies the saved theme ("light" | "dark"; anything else follows the system) before first paint.
(function () {
  try {
    var t = localStorage.getItem('enlune.theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch {
    // Storage blocked: follow the system theme.
  }
})();
