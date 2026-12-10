import { describe, expect, it } from 'vitest';
import {
  computerMark,
  createSession,
  isComputerTurn,
  needsChangeModeConfirm,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from '../src/logic/session';

function run(...actions: SessionAction[]): SessionState {
  return actions.reduce(sessionReducer, createSession());
}

const twoPlayer: SessionAction = { type: 'chooseMode', mode: 'two-player' };
const vsComputer: SessionAction = { type: 'chooseMode', mode: 'computer' };
const play = (...cells: number[]): SessionAction[] =>
  cells.map((index) => ({ type: 'play', index }));

/** Plays the computer's move inside the reducer, as the hook would. */
function computer(state: SessionState, index: number): SessionState {
  return sessionReducer(state, {
    type: 'computerMove',
    index,
    gameId: state.gameId,
  });
}

describe('screens and modes (F5, F6, F7)', () => {
  it('starts on the start screen', () => {
    const s = createSession();
    expect(s.screen).toBe('start');
    expect(s.mode).toBeNull();
  });

  it('Two Players goes straight to a game; Player 1 is X and starts', () => {
    const s = run(twoPlayer);
    expect(s.screen).toBe('game');
    expect(s.mode).toBe('two-player');
    expect(s.humanMark).toBeNull();
    expect(s.game.current).toBe('X');
    expect(computerMark(s)).toBeNull();
  });

  it('Vs Computer asks for difficulty first, and Back returns to start', () => {
    const s = run(vsComputer);
    expect(s.screen).toBe('difficulty');
    const back = sessionReducer(s, { type: 'back' });
    expect(back.screen).toBe('start');
    expect(back.mode).toBeNull();
  });

  it('ignores actions that do not belong to the current screen', () => {
    const start = createSession();
    expect(sessionReducer(start, { type: 'play', index: 0 })).toBe(start);
    expect(
      sessionReducer(start, {
        type: 'chooseLevel',
        level: 'easy',
        humanStarts: true,
      }),
    ).toBe(start);
    expect(sessionReducer(start, { type: 'newGame', humanStarts: true })).toBe(
      start,
    );
    const game = run(twoPlayer);
    expect(sessionReducer(game, vsComputer)).toBe(game);
  });
});

describe('random starter, starter plays X (F6, AC13)', () => {
  it('human starts: human is X and moves first', () => {
    const s = run(vsComputer, {
      type: 'chooseLevel',
      level: 'medium',
      humanStarts: true,
    });
    expect(s.humanMark).toBe('X');
    expect(s.game.current).toBe('X');
    expect(isComputerTurn(s)).toBe(false);
  });

  it('computer starts: computer is X, moves first, human input is ignored', () => {
    const s = run(vsComputer, {
      type: 'chooseLevel',
      level: 'medium',
      humanStarts: false,
    });
    expect(s.humanMark).toBe('O');
    expect(computerMark(s)).toBe('X');
    expect(isComputerTurn(s)).toBe(true);
    expect(sessionReducer(s, { type: 'play', index: 4 })).toBe(s);

    const after = computer(s, 4);
    expect(after.game.board[4]).toBe('X');
    expect(isComputerTurn(after)).toBe(false);
  });

  it('New game picks the starter again and can swap marks', () => {
    const humanFirst = run(vsComputer, {
      type: 'chooseLevel',
      level: 'easy',
      humanStarts: true,
    });
    const next = sessionReducer(humanFirst, {
      type: 'newGame',
      humanStarts: false,
    });
    expect(next.humanMark).toBe('O');
    expect(next.level).toBe('easy');
    expect(isComputerTurn(next)).toBe(true);
  });
});

describe('computer moves', () => {
  const computerFirst = () =>
    run(vsComputer, { type: 'chooseLevel', level: 'easy', humanStarts: false });

  it('are ignored when it is not the computer’s turn', () => {
    const s = computer(computerFirst(), 0); // computer X plays 0
    const again = computer(s, 1); // now it is the human's turn
    expect(again).toBe(s);
  });

  it('are ignored when they belong to an earlier game (stale timer)', () => {
    const s = computerFirst();
    const staleId = s.gameId;
    const fresh = sessionReducer(s, { type: 'newGame', humanStarts: false });
    const after = sessionReducer(fresh, {
      type: 'computerMove',
      index: 0,
      gameId: staleId,
    });
    expect(after).toBe(fresh);
  });

  it('are ignored after Change mode', () => {
    const s = computerFirst();
    const changed = sessionReducer(s, { type: 'changeMode' });
    const after = sessionReducer(changed, {
      type: 'computerMove',
      index: 0,
      gameId: s.gameId,
    });
    expect(after).toBe(changed);
  });
});

describe('scoreboard (F9, F10)', () => {
  it('Two Players: X wins count for Player 1, O wins for Player 2', () => {
    // X: 0 1 2 wins.
    let s = run(twoPlayer, ...play(0, 3, 1, 4, 2));
    expect(s.score).toEqual({ player1: 1, player2: 0, draws: 0 });

    // O: 3 4 5 wins.
    s = sessionReducer(s, { type: 'newGame', humanStarts: true });
    s = play(0, 3, 1, 4, 8, 5).reduce(sessionReducer, s);
    expect(s.score).toEqual({ player1: 1, player2: 1, draws: 0 });
  });

  it('counts a draw', () => {
    const s = run(twoPlayer, ...play(0, 1, 2, 4, 3, 5, 7, 6, 8));
    expect(s.game.status).toBe('draw');
    expect(s.score).toEqual({ player1: 0, player2: 0, draws: 1 });
  });

  it('counts a finished game exactly once, even if clicks continue', () => {
    let s = run(twoPlayer, ...play(0, 3, 1, 4, 2));
    for (const index of [5, 6, 7, 8, 2]) {
      s = sessionReducer(s, { type: 'play', index });
    }
    expect(s.score.player1).toBe(1);
  });

  it('Vs Computer credits the human as Player 1 whichever mark they hold', () => {
    // Game 1: human is X and wins on the top row.
    let s = run(vsComputer, {
      type: 'chooseLevel',
      level: 'easy',
      humanStarts: true,
    });
    s = sessionReducer(s, { type: 'play', index: 0 });
    s = computer(s, 3);
    s = sessionReducer(s, { type: 'play', index: 1 });
    s = computer(s, 4);
    s = sessionReducer(s, { type: 'play', index: 2 });
    expect(s.score).toEqual({ player1: 1, player2: 0, draws: 0 });

    // Game 2: computer starts as X, human is O and wins the middle row.
    s = sessionReducer(s, { type: 'newGame', humanStarts: false });
    expect(s.humanMark).toBe('O');
    s = computer(s, 0);
    s = sessionReducer(s, { type: 'play', index: 3 });
    s = computer(s, 1);
    s = sessionReducer(s, { type: 'play', index: 4 });
    s = computer(s, 8);
    s = sessionReducer(s, { type: 'play', index: 5 });
    expect(s.game.winner).toBe('O');
    expect(s.score).toEqual({ player1: 2, player2: 0, draws: 0 });

    // Game 3: computer (X) wins: Player 2.
    s = sessionReducer(s, { type: 'newGame', humanStarts: false });
    s = computer(s, 0);
    s = sessionReducer(s, { type: 'play', index: 3 });
    s = computer(s, 1);
    s = sessionReducer(s, { type: 'play', index: 4 });
    s = computer(s, 2);
    expect(s.score).toEqual({ player1: 2, player2: 1, draws: 0 });
  });

  it('New game keeps the score; Change mode resets it and returns to start', () => {
    let s = run(twoPlayer, ...play(0, 3, 1, 4, 2));
    s = sessionReducer(s, { type: 'newGame', humanStarts: true });
    expect(s.score.player1).toBe(1);
    expect(s.game.board.every((c) => c === null)).toBe(true);

    s = sessionReducer(s, { type: 'changeMode' });
    expect(s.screen).toBe('start');
    expect(s.mode).toBeNull();
    expect(s.score).toEqual({ player1: 0, player2: 0, draws: 0 });
  });

  it('choosing a mode or difficulty starts from a zero score', () => {
    let s = run(twoPlayer, ...play(0, 3, 1, 4, 2));
    s = sessionReducer(s, { type: 'changeMode' });
    s = sessionReducer(s, vsComputer);
    s = sessionReducer(s, {
      type: 'chooseLevel',
      level: 'difficult',
      humanStarts: true,
    });
    expect(s.score).toEqual({ player1: 0, player2: 0, draws: 0 });
  });
});

describe('Change mode confirmation rule (F11)', () => {
  it('is not needed on a fresh game with a zero score', () => {
    expect(needsChangeModeConfirm(run(twoPlayer))).toBe(false);
  });

  it('is needed once a move has been made', () => {
    expect(needsChangeModeConfirm(run(twoPlayer, ...play(4)))).toBe(true);
  });

  it('is needed after a finished game, because the score is non-zero', () => {
    let s = run(twoPlayer, ...play(0, 3, 1, 4, 2));
    expect(needsChangeModeConfirm(s)).toBe(true);
    s = sessionReducer(s, { type: 'newGame', humanStarts: true });
    expect(needsChangeModeConfirm(s)).toBe(true);
  });

  it('is needed when the computer has already opened', () => {
    const s = computer(
      run(vsComputer, {
        type: 'chooseLevel',
        level: 'easy',
        humanStarts: false,
      }),
      4,
    );
    expect(needsChangeModeConfirm(s)).toBe(true);
  });

  it('is not needed outside the game screen', () => {
    expect(needsChangeModeConfirm(createSession())).toBe(false);
    expect(needsChangeModeConfirm(run(vsComputer))).toBe(false);
  });
});
