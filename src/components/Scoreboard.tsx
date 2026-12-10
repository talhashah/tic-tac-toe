import type { Score } from '../logic/session';
import type { ScoreLabel } from '../logic/status';

interface ScoreboardProps {
  score: Score;
  labels: { player1: ScoreLabel; player2: ScoreLabel };
}

/** Player 1 / Player 2 / Draws, each with the player's current mark (F9). */
export function Scoreboard({ score, labels }: ScoreboardProps) {
  const rows = [
    {
      key: 'p1',
      name: labels.player1.name,
      mark: labels.player1.mark,
      value: score.player1,
    },
    {
      key: 'p2',
      name: labels.player2.name,
      mark: labels.player2.mark,
      value: score.player2,
    },
    { key: 'draws', name: 'Draws', mark: null, value: score.draws },
  ];
  return (
    <section className="scoreboard" aria-labelledby="score-heading">
      <h3 id="score-heading" className="visually-hidden">
        Score
      </h3>
      <dl className="scoreboard__list">
        {rows.map((row) => (
          <div key={row.key} className="scoreboard__item">
            <dt>
              <span className="scoreboard__name">{row.name}</span>
              {row.mark && (
                <span className="scoreboard__mark">plays {row.mark}</span>
              )}
            </dt>
            <dd className="scoreboard__value">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
