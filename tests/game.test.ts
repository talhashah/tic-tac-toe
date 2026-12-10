import { describe, expect, it } from 'vitest';
import {
  WIN_LINES,
  applyMove,
  createGame,
  emptyCells,
  findWinner,
  type GameState,
  type Line,
  type Player,
} from '../src/logic/game';

function play(moves: readonly number[], from: GameState = createGame()) {
  return moves.reduce(applyMove, from);
}

function hasLine(cells: readonly number[]): boolean {
  return WIN_LINES.some((line) => line.every((i) => cells.includes(i)));
}

/** First k-element subset of `pool` (in index order) that contains no winning line. */
function safeFiller(pool: readonly number[], k: number): number[] {
  const pick = (start: number, chosen: number[]): number[] | null => {
    if (chosen.length === k) return hasLine(chosen) ? null : chosen;
    for (let i = start; i < pool.length; i++) {
      const found = pick(i + 1, [...chosen, pool[i] as number]);
      if (found) return found;
    }
    return null;
  };
  const result = pick(0, []);
  if (!result) throw new Error('no safe filler');
  return result;
}

/** A legal move sequence in which `winner` completes `line` on their third mark. */
function sequenceWinningOn(line: Line, winner: Player): number[] {
  const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !line.includes(i));
  const loserMoves = safeFiller(others, winner === 'X' ? 2 : 3);
  const [w1, w2, w3] = line;
  const [l1, l2, l3] = loserMoves as [number, number, number?];
  return winner === 'X'
    ? [w1, l1, w2, l2, w3]
    : [l1, w1, l2, w2, l3 as number, w3];
}

describe('createGame (F1)', () => {
  it('starts with an empty board, X to move, still playing', () => {
    const game = createGame();
    expect(game.board).toEqual(Array(9).fill(null));
    expect(game.current).toBe('X');
    expect(game.status).toBe('playing');
    expect(game.winner).toBeNull();
    expect(game.line).toBeNull();
  });
});

describe('turns (F1)', () => {
  it('alternates X and O', () => {
    let game = createGame();
    const seen: string[] = [];
    for (const move of [4, 0, 8, 2]) {
      seen.push(game.current);
      game = applyMove(game, move);
    }
    expect(seen).toEqual(['X', 'O', 'X', 'O']);
    expect(game.board).toEqual([
      'O',
      null,
      'O',
      null,
      'X',
      null,
      null,
      null,
      'X',
    ]);
  });

  it('does not mutate the previous state', () => {
    const before = createGame();
    const snapshot = structuredClone(before);
    applyMove(before, 4);
    expect(before).toEqual(snapshot);
  });
});

describe('wins (AC1, F3)', () => {
  it('has exactly 8 distinct winning lines', () => {
    expect(new Set(WIN_LINES.map((l) => l.join())).size).toBe(8);
  });

  for (const winner of ['X', 'O'] as const) {
    it.each(WIN_LINES.map((line) => [line.join('-'), line] as const))(
      `detects ${winner} winning on line %s`,
      (_name, line) => {
        const moves = sequenceWinningOn(line, winner);
        const beforeLast = play(moves.slice(0, -1));
        expect(beforeLast.status).toBe('playing');

        const game = play(moves);
        expect(game.status).toBe('won');
        expect(game.winner).toBe(winner);
        expect(game.line).toEqual(line);
      },
    );
  }

  it('treats a win on the 9th move as a win, not a draw', () => {
    // X: 0 4 5 7 8 (wins on 0-4-8), O: 1 2 3 6.
    const game = play([0, 1, 4, 2, 5, 3, 7, 6, 8]);
    expect(emptyCells(game.board)).toEqual([]);
    expect(game.status).toBe('won');
    expect(game.winner).toBe('X');
    expect(game.line).toEqual([0, 4, 8]);
  });
});

describe('draw (AC2, F3)', () => {
  it('declares a draw when the board is full with no line', () => {
    // X O X
    // X O O
    // O X X
    const game = play([0, 1, 2, 4, 3, 5, 7, 6, 8]);
    expect(game.status).toBe('draw');
    expect(game.winner).toBeNull();
    expect(game.line).toBeNull();
    expect(emptyCells(game.board)).toEqual([]);
  });
});

describe('invalid moves change nothing (AC3, F2, F4)', () => {
  it('ignores a move on an occupied cell', () => {
    const game = play([4]);
    expect(applyMove(game, 4)).toBe(game);
  });

  it.each([-1, 9, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'ignores out-of-range index %s',
    (index) => {
      const game = createGame();
      expect(applyMove(game, index)).toBe(game);
    },
  );

  it('ignores moves after a win', () => {
    const won = play([0, 3, 1, 4, 2]);
    expect(won.status).toBe('won');
    expect(applyMove(won, 8)).toBe(won);
  });

  it('ignores moves after a draw', () => {
    const drawn = play([0, 1, 2, 4, 3, 5, 7, 6, 8]);
    expect(drawn.status).toBe('draw');
    expect(applyMove(drawn, 0)).toBe(drawn);
  });
});

describe('helpers', () => {
  it('emptyCells lists empty indexes in order', () => {
    expect(emptyCells(play([4, 0]).board)).toEqual([1, 2, 3, 5, 6, 7, 8]);
  });

  it('findWinner returns null on an empty board', () => {
    expect(findWinner(createGame().board)).toBeNull();
  });
});

describe('every reachable game', () => {
  // Walks the full game tree through applyMove and checks invariants at every
  // state. Problems are collected and asserted once: ~550k states is too many
  // for per-state expect() calls on slow CI runners.
  it('stops at the first win, ends in a draw only when full, and keeps counts legal', () => {
    const problems: string[] = [];
    let wins = 0;
    let draws = 0;

    const visit = (game: GameState) => {
      const where = game.board.map((c) => c ?? '.').join('');
      const x = game.board.filter((c) => c === 'X').length;
      const o = game.board.filter((c) => c === 'O').length;
      if (x - o !== 0 && x - o !== 1) problems.push(`${where}: bad counts`);

      const win = findWinner(game.board);
      if (game.status === 'won') {
        if (win?.winner !== game.winner) problems.push(`${where}: winner`);
        wins++;
        return;
      }
      if (win) problems.push(`${where}: line on board but not won`);
      if (game.status === 'draw') {
        if (emptyCells(game.board).length > 0) {
          problems.push(`${where}: draw with empty cells`);
        }
        draws++;
        return;
      }
      if (game.current !== (x === o ? 'X' : 'O')) {
        problems.push(`${where}: wrong player to move`);
      }
      for (const move of emptyCells(game.board)) {
        visit(applyMove(game, move));
      }
    };

    visit(createGame());
    expect(problems.slice(0, 10)).toEqual([]);
    // Known totals for tic-tac-toe: 255,168 possible games, 46,080 of them draws.
    expect(wins + draws).toBe(255_168);
    expect(draws).toBe(46_080);
    expect(wins).toBe(209_088);
  }, 30_000);
});
