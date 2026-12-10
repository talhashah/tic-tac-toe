/**
 * Theme storage (spec F12, N12). The only storage key is `ttt-theme`, holding
 * "light" or "dark". It is written only when the user toggles the theme, and
 * any storage error falls back to Light.
 *
 * public/theme-init.js repeats the read logic so the theme is applied before
 * first paint. Keep the two in step.
 */

export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'ttt-theme';

export function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark'
      ? 'dark'
      : 'light';
  } catch {
    return 'light';
  }
}

export function writeStoredTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable (private mode, blocked): the choice lasts this visit only.
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}
