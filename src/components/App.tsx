import { useEffect, useRef } from 'react';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';
import type { Rng } from '../logic/ai';
import { GameScreen } from './GameScreen';
import { StartScreen } from './StartScreen';
import { ThemeToggle } from './ThemeToggle';

interface AppProps {
  /** Injected in tests for repeatable starters and computer moves. */
  rng?: Rng;
}

export function App({ rng }: AppProps = {}) {
  const { theme, toggleTheme } = useTheme();
  const game = useGame(rng ? { rng } : {});
  const { screen } = game.state;

  // When the screen changes, move focus to its heading so keyboard and
  // screen-reader users land at the top of the new content. Not on first load.
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    document.getElementById('screen-heading')?.focus();
  }, [screen]);

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Tic-Tac-Toe</h1>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>
      <main className="card">
        {screen === 'game' ? (
          // Change mode confirmation (F11) arrives in T9.
          <GameScreen game={game} onChangeMode={game.changeMode} />
        ) : (
          <StartScreen
            step={screen}
            onChooseMode={game.chooseMode}
            onChooseLevel={game.chooseLevel}
            onBack={game.back}
          />
        )}
      </main>
    </div>
  );
}
