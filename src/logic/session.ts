/**
 * Session rules: screens, modes, who plays which mark, and the scoreboard.
 * Framework-free and pure (spec N13). Randomness (who starts) and timing
 * (the computer's thinking delay) are supplied by the caller, so this module
 * stays deterministic and testable.
 */
import type { Level } from './ai';
import {
  applyMove,
  createGame,
  otherPlayer,
  type GameState,
  type Player,
} from './game';

export type Mode = 'computer' | 'two-player';
export type Screen = 'start' | 'difficulty' | 'game';

/** Wins are counted by player, not by mark (spec F9). */
export interface Score {
  readonly player1: number;
  readonly player2: number;
  readonly draws: number;
}

export interface SessionState {
  readonly screen: Screen;
  readonly mode: Mode | null;
  readonly level: Level | null;
  /**
   * The human's mark in Vs Computer, null in Two Players. The starter plays X
   * (spec F6), so this is 'X' when the human starts and 'O' when the computer does.
   */
  readonly humanMark: Player | null;
  readonly game: GameState;
  /** Increases with every new game; stale computer moves are ignored by it. */
  readonly gameId: number;
  readonly score: Score;
}

export type SessionAction =
  | { type: 'chooseMode'; mode: Mode }
  | { type: 'chooseLevel'; level: Level; humanStarts: boolean }
  | { type: 'back' }
  | { type: 'play'; index: number }
  | { type: 'computerMove'; index: number; gameId: number }
  | { type: 'newGame'; humanStarts: boolean }
  | { type: 'changeMode' };

export const EMPTY_SCORE: Score = { player1: 0, player2: 0, draws: 0 };

export function createSession(): SessionState {
  return {
    screen: 'start',
    mode: null,
    level: null,
    humanMark: null,
    game: createGame(),
    gameId: 0,
    score: EMPTY_SCORE,
  };
}

/** Whose mark the computer plays, or null if there is no computer. */
export function computerMark(state: SessionState): Player | null {
  return state.mode === 'computer' && state.humanMark
    ? otherPlayer(state.humanMark)
    : null;
}

/** True while the game waits for the computer to move. */
export function isComputerTurn(state: SessionState): boolean {
  return (
    state.screen === 'game' &&
    state.game.status === 'playing' &&
    state.game.current === computerMark(state)
  );
}

/**
 * Change mode asks for confirmation only when something would be lost:
 * a game with at least one move still in progress, or a non-zero score (F11).
 */
export function needsChangeModeConfirm(state: SessionState): boolean {
  if (state.screen !== 'game') return false;
  const inProgress =
    state.game.status === 'playing' &&
    state.game.board.some((cell) => cell !== null);
  const { player1, player2, draws } = state.score;
  return inProgress || player1 + player2 + draws > 0;
}

/** Which player a winning mark belongs to (F9). */
export function playerForMark(
  state: SessionState,
  mark: Player,
): 'player1' | 'player2' {
  if (state.mode === 'computer') {
    return mark === state.humanMark ? 'player1' : 'player2';
  }
  return mark === 'X' ? 'player1' : 'player2';
}

function startGame(
  state: SessionState,
  humanMark: Player | null,
): SessionState {
  return {
    ...state,
    screen: 'game',
    humanMark,
    game: createGame(),
    gameId: state.gameId + 1,
  };
}

/** Apply a move and, if it ends the game, update the score exactly once. */
function withMove(state: SessionState, index: number): SessionState {
  const game = applyMove(state.game, index);
  if (game === state.game) return state; // invalid move: silently ignored (W2)

  let score = state.score;
  if (game.status === 'won' && game.winner) {
    const who = playerForMark(state, game.winner);
    score = { ...score, [who]: score[who] + 1 };
  } else if (game.status === 'draw') {
    score = { ...score, draws: score.draws + 1 };
  }
  return { ...state, game, score };
}

export function sessionReducer(
  state: SessionState,
  action: SessionAction,
): SessionState {
  switch (action.type) {
    case 'chooseMode':
      if (state.screen !== 'start') return state;
      if (action.mode === 'computer') {
        return { ...state, screen: 'difficulty', mode: 'computer' };
      }
      return startGame(
        { ...state, mode: 'two-player', level: null, score: EMPTY_SCORE },
        null,
      );

    case 'chooseLevel':
      if (state.screen !== 'difficulty') return state;
      return startGame(
        { ...state, level: action.level, score: EMPTY_SCORE },
        action.humanStarts ? 'X' : 'O',
      );

    case 'back':
      if (state.screen !== 'difficulty') return state;
      return { ...state, screen: 'start', mode: null };

    case 'play':
      // Human input is ignored outside a game and during the computer's turn.
      if (state.screen !== 'game' || isComputerTurn(state)) return state;
      return withMove(state, action.index);

    case 'computerMove':
      if (action.gameId !== state.gameId || !isComputerTurn(state)) {
        return state;
      }
      return withMove(state, action.index);

    case 'newGame':
      // Same mode, score kept (F10). Vs Computer picks a new starter (F6).
      if (state.screen !== 'game') return state;
      return startGame(
        state,
        state.mode === 'computer' ? (action.humanStarts ? 'X' : 'O') : null,
      );

    case 'changeMode':
      // Back to the start screen; score resets (F9, F10).
      return { ...createSession(), gameId: state.gameId + 1 };
  }
}
