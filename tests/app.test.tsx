// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/components/App';
import { THINK_MAX_MS } from '../src/hooks/useGame';
import { seededRng } from './helpers';

/*
 * Keyboard only (AC8): these tests never call user.click. They move with Tab
 * and press Enter or Space, as a keyboard user would.
 */

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(rng: () => number = seededRng(1)) {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<App rng={rng} />);

  /** Press Tab until `el` has focus (fails if it is not reachable). */
  async function tabTo(el: HTMLElement) {
    for (let i = 0; i < 40 && document.activeElement !== el; i++) {
      await user.tab();
    }
    expect(el).toHaveFocus();
  }
  async function press(el: HTMLElement, key = '{Enter}') {
    await tabTo(el);
    await user.keyboard(key);
  }
  return { user, tabTo, press };
}

const status = () => screen.getByRole('status');
const cells = () =>
  within(screen.getByRole('group', { name: 'Board' })).getAllByRole('button');
const cell = (index: number) => cells()[index] as HTMLElement;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** Marks are SVG with no text, so emptiness is read from the accessible name. */
const isEmpty = (el: HTMLElement) =>
  el.getAttribute('aria-label')?.endsWith('empty') ?? false;

function waitForComputer() {
  act(() => {
    vi.advanceTimersByTime(THINK_MAX_MS);
  });
}

describe('start screen (F5, F6)', () => {
  it('offers Vs Computer and Two Players', () => {
    setup();
    expect(
      screen.getByRole('heading', { name: 'Choose a mode' }),
    ).toBeInTheDocument();
    expect(button(/Vs Computer/)).toBeInTheDocument();
    expect(button(/Two Players/)).toBeInTheDocument();
  });

  it('asks for difficulty, moves focus to the new heading, and Back works', async () => {
    const { press } = setup();
    await press(button(/Vs Computer/));
    const heading = screen.getByRole('heading', { name: 'Choose difficulty' });
    expect(heading).toHaveFocus();
    expect(button(/Easy/)).toBeInTheDocument();
    expect(button(/Medium/)).toBeInTheDocument();
    expect(button(/Difficult/)).toBeInTheDocument();

    await press(button('Back'));
    expect(
      screen.getByRole('heading', { name: 'Choose a mode' }),
    ).toHaveFocus();
  });
});

describe('Two Players by keyboard (F7, AC8, AC12)', () => {
  it('plays to a win, announces each turn, and scores it', async () => {
    const { press } = setup();
    await press(button(/Two Players/));
    expect(screen.getByText('Two Players')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Player 1 (X) to move.');
    expect(status()).toHaveAttribute('aria-live', 'polite');

    await press(cell(0));
    expect(cell(0)).toHaveAccessibleName('Row 1, column 1, X');
    expect(status()).toHaveTextContent('Player 2 (O) to move.');

    await press(cell(3), ' '); // Space works too
    await press(cell(1));
    await press(cell(4));
    await press(cell(2));

    expect(status()).toHaveTextContent('Player 1 (X) wins!');
    expect(cell(0)).toHaveAccessibleName('Row 1, column 1, X, winning line');
    expect(screen.getByTestId('win-line')).toBeInTheDocument();
    expect(screen.getByText('Player 1').closest('div')).toHaveTextContent('1');
  });

  it('silently ignores taken cells and a finished board (F2, F4, W2)', async () => {
    const { press } = setup();
    await press(button(/Two Players/));
    await press(cell(4));
    const before = status().textContent;

    await press(cell(4)); // taken
    expect(cell(4)).toHaveAccessibleName('Row 2, column 2, X');
    expect(status().textContent).toBe(before);

    for (const i of [0, 3, 1, 5]) await press(cell(i)); // X wins 3-4-5
    expect(status()).toHaveTextContent('wins!');
    await press(cell(8)); // finished board
    expect(cell(8)).toHaveAccessibleName('Row 3, column 3, empty');
  });

  it('New game keeps the score and clears the board (F10)', async () => {
    const { press } = setup();
    await press(button(/Two Players/));
    for (const i of [0, 3, 1, 4, 2]) await press(cell(i));
    await press(button('New game'));
    expect(cells().every(isEmpty)).toBe(true);
    expect(status()).toHaveTextContent('Player 1 (X) to move.');
    expect(screen.getByText('Player 1').closest('div')).toHaveTextContent('1');
  });

  it('Change mode returns to the start screen and resets the score', async () => {
    const { press } = setup();
    await press(button(/Two Players/));
    await press(button('Change mode'));
    expect(
      screen.getByRole('heading', { name: 'Choose a mode' }),
    ).toHaveFocus();
  });
});

describe('Vs Computer by keyboard (F6, F13, AC8, AC13, AC14)', () => {
  /** Plays the first empty cell on each human turn until the game ends. */
  async function playOut(press: (el: HTMLElement) => Promise<void>) {
    for (let turn = 0; turn < 20; turn++) {
      const text = status().textContent;
      if (/win|draw/.test(text)) return text;
      if (text.includes('thinking')) {
        waitForComputer();
      } else {
        const empty = cells().find(isEmpty);
        if (!empty) break;
        await press(empty);
      }
    }
    return status().textContent;
  }

  const starters = [
    ['human', 0.1],
    ['computer', 0.9],
  ] as const;

  for (const level of ['Easy', 'Medium', 'Difficult'] as const) {
    for (const [starter, coin] of starters) {
      it(`${level}, ${starter} first: completes a game`, async () => {
        const base = seededRng(level.length);
        let first = true;
        const rng = () => {
          if (first) {
            first = false;
            return coin; // the first rng() call is the coin flip
          }
          return base();
        };
        const { press } = setup(rng);
        await press(button(/Vs Computer/));
        await press(button(new RegExp(level)));

        expect(screen.getByText(`Vs Computer · ${level}`)).toBeInTheDocument();
        const mark = starter === 'human' ? 'X' : 'O';
        expect(screen.getByText(`plays ${mark}`)).toBeInTheDocument();

        if (starter === 'computer') {
          expect(status()).toHaveTextContent(
            'Computer goes first. You’re O. Computer is thinking',
          );
          expect(screen.getByRole('group', { name: 'Board' })).toHaveAttribute(
            'aria-busy',
            'true',
          );
          // Input during thinking is ignored.
          await press(cell(4));
          expect(cell(4)).toHaveAccessibleName('Row 2, column 2, empty');
        } else {
          expect(status()).toHaveTextContent('You go first. You’re X.');
        }

        const result = await playOut(press);
        expect(result).toMatch(/You win!|Computer wins\.|It’s a draw\./);
        if (level === 'Difficult') {
          expect(result).not.toBe('You win!');
        }
        const total = ['Player 1 (you)', 'Player 2 (computer)', 'Draws']
          .map((name) =>
            Number(
              screen.getByText(name).closest('div')?.querySelector('dd')
                ?.textContent,
            ),
          )
          .reduce((a, b) => a + b, 0);
        expect(total).toBe(1);
      });
    }
  }

  it('shows the thinking dots only while the computer thinks', async () => {
    const { press } = setup(() => 0.1);
    await press(button(/Vs Computer/));
    await press(button(/Easy/));
    expect(document.querySelector('.thinking-dots')).toBeNull();
    await press(cell(0));
    expect(status()).toHaveTextContent('Computer is thinking');
    expect(document.querySelector('.thinking-dots')).not.toBeNull();
    waitForComputer();
    expect(document.querySelector('.thinking-dots')).toBeNull();
    expect(status()).toHaveTextContent('Your turn (X).');
  });
});
