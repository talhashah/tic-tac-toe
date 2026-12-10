import { useEffect, useRef, useState } from 'react';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';
import type { Rng } from '../logic/ai';
import { ConfirmDialog } from './ConfirmDialog';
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
  const [confirming, setConfirming] = useState(false);

  // Change mode asks first only if a game is under way or the score is
  // non-zero (F11); otherwise it acts at once.
  const requestChangeMode = () => {
    if (game.needsConfirm) setConfirming(true);
    else game.changeMode();
  };
  const confirmChangeMode = () => {
    setConfirming(false);
    game.changeMode();
  };
  const cancelChangeMode = () => {
    setConfirming(false);
    // Return focus to the control that opened the dialog.
    document.getElementById('change-mode')?.focus();
  };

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
          <GameScreen game={game} onChangeMode={requestChangeMode} />
        ) : (
          <StartScreen
            step={screen}
            onChooseMode={game.chooseMode}
            onChooseLevel={game.chooseLevel}
            onBack={game.back}
          />
        )}
      </main>
      {confirming && (
        <ConfirmDialog
          title="Change mode?"
          message="This ends the current game and resets the score."
          confirmLabel="Change mode"
          onConfirm={confirmChangeMode}
          onCancel={cancelChangeMode}
        />
      )}
    </div>
  );
}
