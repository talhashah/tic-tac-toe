import { describe, expect, it } from 'vitest';
import { chooseMove, type Level } from '../src/logic/ai';
import {
  applyMove,
  createGame,
  emptyCells,
  type GameState,
  type Player,
} from '../src/logic/game';
import { board, seededRng } from './helpers';

const LEVELS: Level[] = ['easy', 'medium', 'difficult'];

describe('chooseMove contract', () => {
  it.each(LEVELS)('%s throws on a full board', (level) => {
    expect(() => chooseMove(board('XOX XOO OXX'), 'X', level)).toThrow();
  });

  it.each(LEVELS)('%s throws on a board that is already won', (level) => {
    expect(() => chooseMove(board('XXX OO. ...'), 'O', level)).toThrow();
  });

  it.each(LEVELS)('%s returns the only empty cell', (level) => {
    expect(chooseMove(board('XOX XOO OX.'), 'X', level)).toBe(8);
  });
});

describe('Easy (AC6)', () => {
  it('only ever picks empty cells, for either mark, over 1,000 seeded runs', () => {
    const rng = seededRng(1);
    const position = board('X.O .X. O..');
    const empty = emptyCells(position);
    for (let i = 0; i < 1000; i++) {
      for (const player of ['X', 'O'] as const) {
        expect(empty).toContain(chooseMove(position, player, 'easy', rng));
      }
    }
  });

  it('reaches every empty cell (it is uniformly random, not scripted)', () => {
    const rng = seededRng(2);
    const position = board('X.. .O. ...');
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      seen.add(chooseMove(position, 'X', 'easy', rng));
    }
    expect([...seen].sort()).toEqual(emptyCells(position));
  });

  it('is not always optimal: sometimes misses an immediate win', () => {
    // O can win at 2. Count how often Easy does not take it.
    const rng = seededRng(3);
    const position = board('OO. XX. X..');
    let missed = 0;
    for (let i = 0; i < 1000; i++) {
      if (chooseMove(position, 'O', 'easy', rng) !== 2) missed++;
    }
    expect(missed).toBeGreaterThan(0);
  });

  it('falls back safely if the rng misbehaves and returns 1', () => {
    expect(chooseMove(board('X.. ... ...'), 'O', 'easy', () => 1)).toBe(8);
  });
});

describe('Medium (AC4)', () => {
  const runs = (fn: (rng: () => number) => void) => {
    const rng = seededRng(4);
    for (let i = 0; i < 200; i++) fn(rng);
  };

  it.each([
    ['row', 'OO. XX. X..', 'O', 2],
    ['column', 'X.O X.. .O.', 'X', 6],
    ['diagonal', 'O.X .OX ...', 'O', 8],
    ['anti-diagonal', '..X OX. ..O', 'X', 6],
  ] as const)(
    'takes an immediate win (%s)',
    (_name, picture, player, expected) => {
      runs((rng) => {
        expect(chooseMove(board(picture), player, 'medium', rng)).toBe(
          expected,
        );
      });
    },
  );

  it.each([
    ['row', 'XX. O.. ...', 'O', 2],
    ['column', 'O.X ..X ...', 'O', 8],
    ['diagonal', 'X.. .X. .O.', 'O', 8],
  ] as const)(
    'blocks the opponent’s immediate win (%s)',
    (_name, picture, player, expected) => {
      runs((rng) => {
        expect(chooseMove(board(picture), player, 'medium', rng)).toBe(
          expected,
        );
      });
    },
  );

  it('prefers winning over blocking', () => {
    // O can win at 5 (row 3-4-5) and X threatens 2 (row 0-1-2).
    runs((rng) => {
      expect(chooseMove(board('XX. OO. X..'), 'O', 'medium', rng)).toBe(5);
    });
  });

  it('picks randomly among several winning moves', () => {
    // X wins at 2 (row) or 6 (column).
    const rng = seededRng(5);
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      seen.add(chooseMove(board('XX. XO. .OO'), 'X', 'medium', rng));
    }
    expect([...seen].sort()).toEqual([2, 6]);
  });

  it('plays randomly when there is nothing to win or block', () => {
    const rng = seededRng(6);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      seen.add(chooseMove(createGame().board, 'X', 'medium', rng));
    }
    expect(seen.size).toBe(9);
  });

  it('can be beaten with a fork (spec concern 3)', () => {
    // X holds 0, 6 and 8; O holds 4. X threatens both 3 (column 0-3-6) and
    // 7 (row 6-7-8). Medium blocks one, and X wins with the other.
    const position = board('X.. .O. X.X');
    const rng = seededRng(7);
    for (let i = 0; i < 50; i++) {
      const block = chooseMove(position, 'O', 'medium', rng);
      expect([3, 7]).toContain(block);
      const afterBlock = position.map((c, j) => (j === block ? 'O' : c));
      const xWin = block === 3 ? 7 : 3;
      expect(chooseMove(afterBlock, 'X', 'medium', rng)).toBe(xWin);
    }
  });
});

describe('Difficult (AC5)', () => {
  it('prefers a faster win', () => {
    // X can win now at 2; other moves also win later. It must win now.
    expect(chooseMove(board('XX. OO. ...'), 'X', 'difficult')).toBe(2);
  });

  it('blocks an immediate threat', () => {
    expect(chooseMove(board('XX. .O. ...'), 'O', 'difficult')).toBe(2);
  });

  it('is deterministic', () => {
    const position = board('X.. ... ...');
    const first = chooseMove(position, 'O', 'difficult');
    for (let i = 0; i < 20; i++) {
      expect(chooseMove(position, 'O', 'difficult')).toBe(first);
    }
  });

  /**
   * Plays every possible sequence of human moves against Difficult and
   * returns how each game ended, from the computer's point of view.
   */
  function exhaust(computer: Player) {
    const result = { computerWins: 0, draws: 0, humanWins: 0, games: 0 };
    const losses: string[] = [];

    const visit = (game: GameState) => {
      if (game.status !== 'playing') {
        result.games++;
        if (game.status === 'draw') result.draws++;
        else if (game.winner === computer) result.computerWins++;
        else {
          result.humanWins++;
          losses.push(game.board.map((c) => c ?? '.').join(''));
        }
        return;
      }
      if (game.current === computer) {
        const move = chooseMove(game.board, computer, 'difficult');
        const next = applyMove(game, move);
        expect(next).not.toBe(game); // the computer's move must be legal
        visit(next);
      } else {
        for (const move of emptyCells(game.board)) {
          visit(applyMove(game, move));
        }
      }
    };

    visit(createGame());
    return { result, losses };
  }

  it('never loses as O, against every possible human (X) game', () => {
    const { result, losses } = exhaust('O');
    expect(losses).toEqual([]);
    // Pinned so an accidentally pruned search cannot pass silently.
    expect(result).toMatchInlineSnapshot(`
      {
        "computerWins": 386,
        "draws": 183,
        "games": 569,
        "humanWins": 0,
      }
    `);
  });

  it('never loses as X (moving first), against every possible human (O) game', () => {
    const { result, losses } = exhaust('X');
    expect(losses).toEqual([]);
    expect(result).toMatchInlineSnapshot(`
      {
        "computerWins": 71,
        "draws": 2,
        "games": 73,
        "humanWins": 0,
      }
    `);
  });
});
