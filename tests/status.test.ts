import { describe, expect, it } from 'vitest';
import {
  createSession,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from '../src/logic/session';
import {
  cellLabel,
  modeLabel,
  scoreLabels,
  statusMessage,
} from '../src/logic/status';

function run(...actions: SessionAction[]): SessionState {
  return actions.reduce(sessionReducer, createSession());
}
const twoPlayer: SessionAction = { type: 'chooseMode', mode: 'two-player' };
const vsComputer = (humanStarts: boolean): SessionAction[] => [
  { type: 'chooseMode', mode: 'computer' },
  { type: 'chooseLevel', level: 'medium', humanStarts },
];
const play = (index: number): SessionAction => ({ type: 'play', index });
const cpu = (s: SessionState, index: number) =>
  sessionReducer(s, { type: 'computerMove', index, gameId: s.gameId });

describe('mode label (F8)', () => {
  it('names the mode and difficulty', () => {
    expect(modeLabel(run(twoPlayer))).toBe('Two Players');
    expect(modeLabel(run(...vsComputer(true)))).toBe('Vs Computer · Medium');
  });
});

describe('status message (F8)', () => {
  it('Two Players: whose turn, then the winner', () => {
    let s = run(twoPlayer);
    expect(statusMessage(s, false).text).toBe('Player 1 (X) to move.');
    s = sessionReducer(s, play(0));
    expect(statusMessage(s, false).text).toBe('Player 2 (O) to move.');
    s = [3, 1, 4, 2].map(play).reduce(sessionReducer, s);
    expect(statusMessage(s, false).text).toBe('Player 1 (X) wins!');
  });

  it('Two Players: draw', () => {
    const s = run(twoPlayer, ...[0, 1, 2, 4, 3, 5, 7, 6, 8].map(play));
    expect(statusMessage(s, false).text).toBe('It’s a draw.');
  });

  it('Vs Computer, human first: says so and shows the mark', () => {
    let s = run(...vsComputer(true));
    expect(statusMessage(s, false)).toEqual({
      text: 'You go first. You’re X.',
      thinking: false,
    });
    s = cpu(sessionReducer(s, play(0)), 4);
    expect(statusMessage(s, false).text).toBe('Your turn (X).');
  });

  it('Vs Computer, computer first: says so while thinking', () => {
    const s = run(...vsComputer(false));
    expect(statusMessage(s, true)).toEqual({
      text: 'Computer goes first. You’re O. Computer is thinking',
      thinking: true,
    });
  });

  it('Vs Computer: thinking mid-game, then results', () => {
    let s = run(...vsComputer(true), play(0));
    expect(statusMessage(s, true)).toEqual({
      text: 'Computer is thinking',
      thinking: true,
    });
    // Human X wins the top row.
    s = cpu(s, 3);
    s = cpu(sessionReducer(s, play(1)), 4);
    s = sessionReducer(s, play(2));
    expect(statusMessage(s, false).text).toBe('You win!');

    // Computer X wins.
    s = sessionReducer(s, { type: 'newGame', humanStarts: false });
    s = cpu(s, 0);
    s = cpu(sessionReducer(s, play(3)), 1);
    s = cpu(sessionReducer(s, play(4)), 2);
    expect(statusMessage(s, false).text).toBe('Computer wins.');
  });
});

describe('score labels (F9)', () => {
  it('Two Players: Player 1 plays X, Player 2 plays O', () => {
    expect(scoreLabels(run(twoPlayer))).toEqual({
      player1: { name: 'Player 1', mark: 'X' },
      player2: { name: 'Player 2', mark: 'O' },
    });
  });

  it('Vs Computer: you and the computer, with this game’s marks', () => {
    expect(scoreLabels(run(...vsComputer(false)))).toEqual({
      player1: { name: 'Player 1 (you)', mark: 'O' },
      player2: { name: 'Player 2 (computer)', mark: 'X' },
    });
  });
});

describe('cell labels (N2, N5)', () => {
  it('names row, column, contents and the winning line', () => {
    expect(cellLabel(0, null, false)).toBe('Row 1, column 1, empty');
    expect(cellLabel(5, 'O', false)).toBe('Row 2, column 3, O');
    expect(cellLabel(8, 'X', true)).toBe('Row 3, column 3, X, winning line');
  });
});
