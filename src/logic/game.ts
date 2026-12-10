/**
 * Tic-tac-toe rules. Framework-free: no React, no DOM (spec N13).
 *
 * Cells are indexed 0..8, row by row:
 *   0 | 1 | 2
 *   3 | 4 | 5
 *   6 | 7 | 8
 */

export type Player = 'X' | 'O';
export type Cell = Player | null;
export type Board = readonly Cell[];
export type GameStatus = 'playing' | 'won' | 'draw';
export type Line = readonly [number, number, number];

export interface GameState {
  readonly board: Board;
  /** Whose turn it is. Once the game ends, this is the player who made the last move. */
  readonly current: Player;
  readonly status: GameStatus;
  readonly winner: Player | null;
  /** The winning line, or null if nobody has won. */
  readonly line: Line | null;
}

export const BOARD_SIZE = 9;

/** All 8 winning lines: 3 rows, 3 columns, 2 diagonals. */
export const WIN_LINES: readonly Line[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

/** X always moves first (spec F1). */
export function createGame(): GameState {
  return {
    board: Array<Cell>(BOARD_SIZE).fill(null),
    current: 'X',
    status: 'playing',
    winner: null,
    line: null,
  };
}

export function otherPlayer(player: Player): Player {
  return player === 'X' ? 'O' : 'X';
}

/** Indexes of empty cells, in ascending order. */
export function emptyCells(board: Board): number[] {
  const result: number[] = [];
  board.forEach((cell, index) => {
    if (cell === null) result.push(index);
  });
  return result;
}

/** The first completed line on the board, if any. */
export function findWinner(
  board: Board,
): { winner: Player; line: Line } | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const first = board[a];
    if (first != null && first === board[b] && first === board[c]) {
      return { winner: first, line };
    }
  }
  return null;
}

function isValidIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < BOARD_SIZE;
}

/**
 * Place the current player's mark at `index` and return the new state.
 *
 * Never mutates `state`. An invalid move (game over, occupied cell, or index
 * outside 0..8) returns the same `state` object, so callers can check
 * `next === state` to see that nothing happened (spec F2, F4).
 */
export function applyMove(state: GameState, index: number): GameState {
  if (state.status !== 'playing') return state;
  if (!isValidIndex(index) || state.board[index] !== null) return state;

  const board = state.board.map((cell, i) =>
    i === index ? state.current : cell,
  );

  const win = findWinner(board);
  if (win) {
    return {
      board,
      current: state.current,
      status: 'won',
      winner: win.winner,
      line: win.line,
    };
  }

  if (board.every((cell) => cell !== null)) {
    return {
      board,
      current: state.current,
      status: 'draw',
      winner: null,
      line: null,
    };
  }

  return {
    board,
    current: otherPlayer(state.current),
    status: 'playing',
    winner: null,
    line: null,
  };
}
