import { useTheme } from '../hooks/useTheme';
import { ThemeToggle } from './ThemeToggle';

export function App() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Tic-Tac-Toe</h1>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>
      <main />
    </div>
  );
}
