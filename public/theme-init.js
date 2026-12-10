// Applies the saved theme before first paint, so Dark users don't see a flash
// of Light. Loaded as a plain, blocking script from index.html. Mirrors
// readStoredTheme() in src/theme.ts; keep the two in step.
(function () {
  try {
    if (localStorage.getItem('ttt-theme') === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    }
  } catch {
    // Storage unavailable: stay on the default Light theme.
  }
})();
