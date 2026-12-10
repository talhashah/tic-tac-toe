import type { Level } from '../logic/ai';
import type { Mode } from '../logic/session';
import { LEVEL_LABELS } from '../logic/status';

interface StartScreenProps {
  step: 'start' | 'difficulty';
  onChooseMode: (mode: Mode) => void;
  onChooseLevel: (level: Level) => void;
  onBack: () => void;
}

const LEVELS: { level: Level; hint: string }[] = [
  { level: 'easy', hint: 'Plays at random' },
  { level: 'medium', hint: 'Wins and blocks when it can' },
  { level: 'difficult', hint: 'Never loses' },
];

/** Choose a mode, then a difficulty for Vs Computer (F5, F6). */
export function StartScreen({
  step,
  onChooseMode,
  onChooseLevel,
  onBack,
}: StartScreenProps) {
  if (step === 'difficulty') {
    return (
      <section className="screen" aria-labelledby="screen-heading">
        <h2 id="screen-heading" className="screen__heading" tabIndex={-1}>
          Choose difficulty
        </h2>
        <p className="screen__hint">
          Who goes first is picked at random each game. The first player is X.
        </p>
        <div className="choice-list">
          {LEVELS.map(({ level, hint }) => (
            <button
              key={level}
              type="button"
              className="choice"
              onClick={() => {
                onChooseLevel(level);
              }}
            >
              <span className="choice__title">{LEVEL_LABELS[level]}</span>
              <span className="choice__hint">{hint}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="button button--secondary"
          onClick={onBack}
        >
          Back
        </button>
      </section>
    );
  }

  return (
    <section className="screen" aria-labelledby="screen-heading">
      <h2 id="screen-heading" className="screen__heading" tabIndex={-1}>
        Choose a mode
      </h2>
      <div className="choice-list">
        <button
          type="button"
          className="choice"
          onClick={() => {
            onChooseMode('computer');
          }}
        >
          <span className="choice__title">Vs Computer</span>
          <span className="choice__hint">Easy, Medium or Difficult</span>
        </button>
        <button
          type="button"
          className="choice"
          onClick={() => {
            onChooseMode('two-player');
          }}
        >
          <span className="choice__title">Two Players</span>
          <span className="choice__hint">Take turns on this device</span>
        </button>
      </div>
    </section>
  );
}
