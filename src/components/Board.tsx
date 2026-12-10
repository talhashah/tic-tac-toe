import type { Board as BoardCells, Line } from '../logic/game';
import { cellLabel } from '../logic/status';
import { Mark } from './Mark';

interface BoardProps {
  board: BoardCells;
  line: Line | null;
  /** The computer is thinking: input is ignored, so tell assistive tech. */
  busy: boolean;
  onPlay: (index: number) => void;
}

/** Centre of a cell in the 300×300 overlay coordinate space. */
function centre(index: number): { x: number; y: number } {
  return { x: (index % 3) * 100 + 50, y: Math.floor(index / 3) * 100 + 50 };
}

/**
 * Nine real buttons in reading order (N2). Taken cells and a finished board
 * stay focusable and silently ignore presses (waiver W2); the visible mark and
 * the accessible name show why.
 */
export function Board({ board, line, busy, onPlay }: BoardProps) {
  const start = line ? centre(line[0]) : null;
  const end = line ? centre(line[2]) : null;

  return (
    <div className="board" role="group" aria-label="Board" aria-busy={busy}>
      {board.map((mark, index) => {
        const inLine = line?.includes(index) ?? false;
        return (
          <button
            // The board never reorders, so the index is a stable key.
            key={index}
            type="button"
            className={`cell${inLine ? ' cell--win' : ''}`}
            aria-label={cellLabel(index, mark, inLine)}
            onClick={() => {
              onPlay(index);
            }}
          >
            {mark && <Mark mark={mark} />}
          </button>
        );
      })}
      {start && end && (
        // Win line: drawn over the cells, in addition to the status text (N4).
        <svg
          className="win-line"
          viewBox="0 0 300 300"
          aria-hidden="true"
          focusable="false"
          data-testid="win-line"
        >
          <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
        </svg>
      )}
    </div>
  );
}
