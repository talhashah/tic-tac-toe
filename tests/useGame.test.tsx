// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THINK_MAX_MS, THINK_MIN_MS, useGame } from '../src/hooks/useGame';
import { seededRng } from './helpers';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/** An rng that returns the given values in order, then repeats the last. */
function scripted(...values: number[]) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] as number;
}

const HUMAN_STARTS = 0.1; // coin flip: rng() < 0.5
const COMPUTER_STARTS = 0.9;

function setup(rng: () => number) {
  return renderHook(() => useGame({ rng }));
}

describe('useGame: computer turn (F13, AC14)', () => {
  it('when the computer starts, it thinks, then moves without input', () => {
    const { result } = setup(scripted(COMPUTER_STARTS, 0));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('difficult');
    });

    expect(result.current.state.humanMark).toBe('O');
    expect(result.current.thinking).toBe(true);

    act(() => {
      vi.advanceTimersByTime(THINK_MIN_MS - 1);
    });
    expect(result.current.state.game.board.every((c) => c === null)).toBe(true);

    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS);
    });
    expect(result.current.thinking).toBe(false);
    expect(result.current.state.game.board.filter(Boolean)).toEqual(['X']);
  });

  it('waits between the minimum and maximum delay', () => {
    // Coin flip, then delay draw at the top of the range.
    const { result } = setup(scripted(COMPUTER_STARTS, 0.999));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('difficult');
    });
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS - 2);
    });
    expect(result.current.thinking).toBe(true);
    act(() => {
      vi.advanceTimersByTime(2);
    });
    expect(result.current.thinking).toBe(false);
  });

  it('ignores human clicks while thinking', () => {
    const { result } = setup(scripted(COMPUTER_STARTS, 0));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('difficult');
    });
    const before = result.current.state;
    act(() => {
      result.current.play(4);
    });
    expect(result.current.state).toBe(before);
  });

  it('answers the human’s move after thinking', () => {
    const { result } = setup(scripted(HUMAN_STARTS, 0));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('difficult');
    });
    expect(result.current.thinking).toBe(false);

    act(() => {
      result.current.play(0);
    });
    expect(result.current.thinking).toBe(true);
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS);
    });
    expect(result.current.thinking).toBe(false);
    expect(result.current.state.game.board.filter(Boolean)).toHaveLength(2);
  });

  it('cancels a pending computer move on New game', () => {
    // Game 1: computer starts. Game 2: human starts.
    const { result } = setup(scripted(COMPUTER_STARTS, 0, HUMAN_STARTS, 0));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('easy');
    });
    expect(result.current.thinking).toBe(true);

    act(() => {
      result.current.newGame();
    });
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS * 2);
    });
    expect(result.current.state.humanMark).toBe('X');
    expect(result.current.state.game.board.every((c) => c === null)).toBe(true);
  });

  it('cancels a pending computer move on Change mode', () => {
    const { result } = setup(scripted(COMPUTER_STARTS, 0));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('easy');
    });
    act(() => {
      result.current.changeMode();
    });
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS * 2);
    });
    expect(result.current.state.screen).toBe('start');
    expect(result.current.state.game.board.every((c) => c === null)).toBe(true);
  });

  it('leaves no timer running after unmount', () => {
    const { result, unmount } = setup(scripted(COMPUTER_STARTS, 0));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('easy');
    });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('never moves for anyone in Two Players', () => {
    const { result } = setup(seededRng(1));
    act(() => {
      result.current.chooseMode('two-player');
    });
    act(() => {
      result.current.play(4);
    });
    expect(result.current.thinking).toBe(false);
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS * 5);
    });
    expect(result.current.state.game.board.filter(Boolean)).toEqual(['X']);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('useGame: random starter over many games (AC13)', () => {
  it('both the human and the computer start sometimes; the starter is X', () => {
    const { result } = setup(seededRng(42));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('medium');
    });

    const starters = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const { humanMark } = result.current.state;
      starters.add(humanMark === 'X' ? 'human' : 'computer');
      // The starter always plays X, and X always moves first.
      expect(result.current.state.game.current).toBe('X');
      expect(result.current.thinking).toBe(humanMark === 'O');
      act(() => {
        result.current.newGame();
      });
    }
    expect(starters).toEqual(new Set(['human', 'computer']));
  });

  it('a full Vs Computer game reaches a result and updates the score once', () => {
    const { result } = setup(seededRng(7));
    act(() => {
      result.current.chooseMode('computer');
    });
    act(() => {
      result.current.chooseLevel('difficult');
    });

    for (let turn = 0; turn < 9; turn++) {
      if (result.current.state.game.status !== 'playing') break;
      if (result.current.thinking) {
        act(() => {
          vi.advanceTimersByTime(THINK_MAX_MS);
        });
      } else {
        const empty = result.current.state.game.board.findIndex(
          (c) => c === null,
        );
        act(() => {
          result.current.play(empty);
        });
      }
    }
    // Finish any last computer move.
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS);
    });

    const { game, score } = result.current.state;
    expect(game.status).not.toBe('playing');
    expect(score.player1 + score.player2 + score.draws).toBe(1);
    // Difficult never loses.
    expect(score.player1).toBe(0);
  });
});
