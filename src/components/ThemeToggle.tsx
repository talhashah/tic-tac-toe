import type { Theme } from '../theme';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

/**
 * Labeled switch that shows its state (spec F12, ux-standards). Screen readers
 * hear "Dark theme, switch, on/off"; sighted users see the track and On/Off.
 */
export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      className="theme-toggle"
      onClick={onToggle}
    >
      <span className="theme-toggle__label">Dark theme</span>
      <span className="theme-toggle__track" aria-hidden="true">
        <span className="theme-toggle__thumb" />
      </span>
      <span className="theme-toggle__state" aria-hidden="true">
        {isDark ? 'On' : 'Off'}
      </span>
    </button>
  );
}
