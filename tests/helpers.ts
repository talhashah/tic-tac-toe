import type { Board, Cell } from '../src/logic/game';

/**
 * Seeded PRNG (mulberry32). Returns numbers in [0, 1).
 * Use instead of Math.random so random behaviour is repeatable in tests.
 */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a board from a 9-character picture, row by row: 'X', 'O' or '.'.
 * Whitespace is ignored, so boards can be written as 3 lines.
 */
export function board(picture: string): Board {
  const chars = picture.replace(/\s/g, '').split('');
  if (chars.length !== 9) throw new Error(`board needs 9 cells: ${picture}`);
  return chars.map((ch): Cell => {
    if (ch === 'X' || ch === 'O') return ch;
    if (ch === '.') return null;
    throw new Error(`bad cell '${ch}' in ${picture}`);
  });
}
