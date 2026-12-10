import type { UseGame } from '../hooks/useGame';
import { modeLabel, scoreLabels, statusMessage } from '../logic/status';
import { Board } from './Board';
import { Scoreboard } from './Scoreboard';
import { StatusLine } from './StatusLine';

interface GameScreenProps {
  game: UseGame;
  onChangeMode: () => void;
}

/** Status, board, scoreboard and controls (F8, F9, F10). */
export function GameScreen({ game, onChangeMode }: GameScreenProps) {
  const { state, thinking, play, newGame } = game;
  return (
    <section className="screen" aria-labelledby="screen-heading">
      <h2 id="screen-heading" className="visually-hidden" tabIndex={-1}>
        Game
      </h2>
      <StatusLine
        mode={modeLabel(state)}
        message={statusMessage(state, thinking)}
      />
      <Board
        board={state.game.board}
        line={state.game.line}
        busy={thinking}
        onPlay={play}
      />
      <Scoreboard score={state.score} labels={scoreLabels(state)} />
      <div className="controls">
        <button
          type="button"
          className="button button--primary"
          onClick={newGame}
        >
          New game
        </button>
        <button
          id="change-mode"
          type="button"
          className="button button--secondary"
          onClick={onChangeMode}
        >
          Change mode
        </button>
      </div>
    </section>
  );
}
