/**
 * Text shown in the status line and scoreboard (spec F8, F9). Pure functions,
 * no React, so every message can be tested in Node.
 */
import type { Level } from './ai';
import { otherPlayer, type Player } from './game';
import type { SessionState } from './session';

export const LEVEL_LABELS: Record<Level, string> = {
  easy: 'Easy',
  medium: 'Medium',
  difficult: 'Difficult',
};

/** The mode part of the status line, e.g. "Vs Computer · Medium". */
export function modeLabel(state: SessionState): string {
  if (state.mode === 'two-player') return 'Two Players';
  if (state.mode === 'computer' && state.level) {
    return `Vs Computer · ${LEVEL_LABELS[state.level]}`;
  }
  return '';
}

export interface StatusMessage {
  /** Announced through the aria-live region. */
  text: string;
  /** Show the animated thinking dots after the text. */
  thinking: boolean;
}

/** Whose turn it is, or the result (F8). */
export function statusMessage(
  state: SessionState,
  thinking: boolean,
): StatusMessage {
  const { game } = state;
  const empty = game.board.every((cell) => cell === null);

  if (state.mode === 'computer' && state.humanMark) {
    const human = state.humanMark;
    if (game.status === 'won') {
      return {
        text: game.winner === human ? 'You win!' : 'Computer wins.',
        thinking: false,
      };
    }
    if (game.status === 'draw')
      return { text: 'It’s a draw.', thinking: false };
    if (thinking) {
      return {
        text: empty
          ? `Computer goes first. You’re ${human}. Computer is thinking`
          : 'Computer is thinking',
        thinking: true,
      };
    }
    return {
      text: empty ? `You go first. You’re ${human}.` : `Your turn (${human}).`,
      thinking: false,
    };
  }

  // Two Players: Player 1 is X, Player 2 is O.
  const name = (mark: Player) =>
    `${mark === 'X' ? 'Player 1' : 'Player 2'} (${mark})`;
  if (game.status === 'won' && game.winner) {
    return { text: `${name(game.winner)} wins!`, thinking: false };
  }
  if (game.status === 'draw') return { text: 'It’s a draw.', thinking: false };
  return { text: `${name(game.current)} to move.`, thinking: false };
}

export interface ScoreLabel {
  name: string;
  mark: Player;
}

/** Scoreboard labels: Player 1 / Player 2 with their current marks (F9). */
export function scoreLabels(state: SessionState): {
  player1: ScoreLabel;
  player2: ScoreLabel;
} {
  if (state.mode === 'computer' && state.humanMark) {
    return {
      player1: { name: 'Player 1 (you)', mark: state.humanMark },
      player2: {
        name: 'Player 2 (computer)',
        mark: otherPlayer(state.humanMark),
      },
    };
  }
  return {
    player1: { name: 'Player 1', mark: 'X' },
    player2: { name: 'Player 2', mark: 'O' },
  };
}

/** Accessible name for a board cell, e.g. "Row 1, column 2, X, winning line". */
export function cellLabel(
  index: number,
  mark: Player | null,
  inWinningLine: boolean,
): string {
  const row = Math.floor(index / 3) + 1;
  const column = (index % 3) + 1;
  const parts = [
    `Row ${String(row)}, column ${String(column)}`,
    mark ?? 'empty',
  ];
  if (inWinningLine) parts.push('winning line');
  return parts.join(', ');
}
