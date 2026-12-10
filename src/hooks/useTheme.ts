import { useCallback, useEffect, useState } from 'react';
import {
  applyTheme,
  readStoredTheme,
  writeStoredTheme,
  type Theme,
} from '../theme';

/** Current theme and a toggle. Persists only when the user toggles (N12). */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    writeStoredTheme(next);
    setTheme(next);
  }, [theme]);

  return { theme, toggleTheme };
}
