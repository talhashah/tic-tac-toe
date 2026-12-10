import { useCallback, useEffect, useReducer } from 'react';
import { chooseMove, type Level, type Rng } from '../logic/ai';
import {
  computerMark,
  createSession,
  isComputerTurn,
  needsChangeModeConfirm,
  sessionReducer,
  type Mode,
  type SessionState,
} from '../logic/session';

/** The computer "thinks" for a random time in this range (spec F13). */
export const THINK_MIN_MS = 600;
export const THINK_MAX_MS = 900;

export interface UseGameOptions {
  /** Randomness for who starts, the thinking delay, and Easy/Medium moves. */
  rng?: Rng;
}

export interface UseGame {
  state: SessionState;
  /** The computer is about to move: show the thinking indicator, ignore input. */
  thinking: boolean;
  /** Change mode should ask first (F11). */
  needsConfirm: boolean;
  chooseMode: (mode: Mode) => void;
  chooseLevel: (level: Level) => void;
  back: () => void;
  play: (index: number) => void;
  newGame: () => void;
  changeMode: () => void;
}

export function useGame({ rng = Math.random }: UseGameOptions = {}): UseGame {
  const [state, dispatch] = useReducer(
    sessionReducer,
    undefined,
    createSession,
  );
  const thinking = isComputerTurn(state);

  // Schedule the computer's move. The cleanup cancels it if the game changes
  // or the component unmounts; the gameId check in the reducer is a backstop.
  useEffect(() => {
    if (!thinking) return;
    const mark = computerMark(state);
    if (!mark || !state.level) return;

    const { board } = state.game;
    const { gameId, level } = state;
    const delay = THINK_MIN_MS + rng() * (THINK_MAX_MS - THINK_MIN_MS);
    const timer = setTimeout(() => {
      dispatch({
        type: 'computerMove',
        index: chooseMove(board, mark, level, rng),
        gameId,
      });
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [thinking, state, rng]);

  const coinFlip = useCallback(() => rng() < 0.5, [rng]);

  return {
    state,
    thinking,
    needsConfirm: needsChangeModeConfirm(state),
    chooseMode: useCallback((mode: Mode) => {
      dispatch({ type: 'chooseMode', mode });
    }, []),
    chooseLevel: useCallback(
      (level: Level) => {
        dispatch({ type: 'chooseLevel', level, humanStarts: coinFlip() });
      },
      [coinFlip],
    ),
    back: useCallback(() => {
      dispatch({ type: 'back' });
    }, []),
    play: useCallback((index: number) => {
      dispatch({ type: 'play', index });
    }, []),
    newGame: useCallback(() => {
      dispatch({ type: 'newGame', humanStarts: coinFlip() });
    }, [coinFlip]),
    changeMode: useCallback(() => {
      dispatch({ type: 'changeMode' });
    }, []),
  };
}
