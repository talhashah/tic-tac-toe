/**
 * Computer player. Framework-free: no React, no DOM (spec N13).
 *
 * Levels (spec section 1, "Computer difficulty"):
 * - easy: a random empty cell.
 * - medium: win if possible, else block the opponent's win, else random.
 * - difficult: minimax; never loses.
 */
import {
  WIN_LINES,
  emptyCells,
  findWinner,
  otherPlayer,
  type Board,
  type Player,
} from './game';

export type Level = 'easy' | 'medium' | 'difficult';

/** Returns a number in [0, 1). Injectable so tests are deterministic. */
export type Rng = () => number;

/**
 * Pick the cell index `player` should play next.
 *
 * Precondition: the game is still in progress (no winner, at least one empty
 * cell). Throws otherwise, because asking the computer to move in a finished
 * game is a bug in the caller.
 */
export function chooseMove(
  board: Board,
  player: Player,
  level: Level,
  rng: Rng = Math.random,
): number {
  const empty = emptyCells(board);
  if (empty.length === 0 || findWinner(board)) {
    throw new Error('chooseMove called on a finished game');
  }

  switch (level) {
    case 'easy':
      return pickRandom(empty, rng);
    case 'medium':
      return chooseMedium(board, player, empty, rng);
    case 'difficult':
      return chooseDifficult(board, player, empty);
  }
}

function pickRandom(cells: readonly number[], rng: Rng): number {
  // Clamp so a faulty rng that returns 1 still yields a valid index.
  const i = Math.min(Math.floor(rng() * cells.length), cells.length - 1);
  return cells[Math.max(i, 0)] as number;
}

/** Empty cells that would complete a line for `player`. */
function completingMoves(board: Board, player: Player): number[] {
  const moves = new Set<number>();
  for (const line of WIN_LINES) {
    const marks = line.filter((i) => board[i] === player).length;
    const gaps = line.filter((i) => board[i] === null);
    if (marks === 2 && gaps.length === 1) moves.add(gaps[0] as number);
  }
  return [...moves].sort((a, b) => a - b);
}

function chooseMedium(
  board: Board,
  player: Player,
  empty: readonly number[],
  rng: Rng,
): number {
  const wins = completingMoves(board, player);
  if (wins.length > 0) return pickRandom(wins, rng);

  const blocks = completingMoves(board, otherPlayer(player));
  if (blocks.length > 0) return pickRandom(blocks, rng);

  return pickRandom(empty, rng);
}

/**
 * Minimax with depth scoring: a win scores 10 minus the moves it takes, so
 * the computer prefers faster wins and slower losses. Ties go to the lowest
 * cell index, so the choice is deterministic.
 */
function chooseDifficult(
  board: Board,
  player: Player,
  empty: readonly number[],
): number {
  let bestMove = empty[0] as number;
  let bestScore = -Infinity;
  for (const move of empty) {
    const score = -negamax(place(board, move, player), otherPlayer(player), 1);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}

// Board positions repeat a lot across games; cache scores by position.
const scoreCache = new Map<string, number>();

/**
 * Score of `board` from the point of view of `toMove`, who moves next.
 * `depth` is the number of moves already played in this search.
 */
function negamax(board: Board, toMove: Player, depth: number): number {
  const key = `${board.map((c) => c ?? '.').join('')}${toMove}${String(depth)}`;
  const cached = scoreCache.get(key);
  if (cached !== undefined) return cached;

  let score: number;
  const win = findWinner(board);
  if (win) {
    // The previous mover won.
    score = win.winner === toMove ? 10 - depth : depth - 10;
  } else {
    const empty = emptyCells(board);
    if (empty.length === 0) {
      score = 0;
    } else {
      score = -Infinity;
      for (const move of empty) {
        const child = -negamax(
          place(board, move, toMove),
          otherPlayer(toMove),
          depth + 1,
        );
        if (child > score) score = child;
      }
    }
  }

  scoreCache.set(key, score);
  return score;
}

function place(board: Board, index: number, player: Player): Board {
  return board.map((cell, i) => (i === index ? player : cell));
}
