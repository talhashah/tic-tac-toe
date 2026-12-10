// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/components/App';
import { THINK_MAX_MS } from '../src/hooks/useGame';

/* Change-mode confirmation (F11). Keyboard only, like tests/app.test.tsx. */

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(rng: () => number = () => 0.1) {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<App rng={rng} />);
  async function press(el: HTMLElement, key = '{Enter}') {
    for (let i = 0; i < 40 && document.activeElement !== el; i++) {
      await user.tab();
    }
    expect(el).toHaveFocus();
    await user.keyboard(key);
  }
  return { user, press };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const cell = (index: number) =>
  within(screen.getByRole('group', { name: 'Board' })).getAllByRole('button')[
    index
  ] as HTMLElement;
const dialog = () => screen.queryByRole('dialog', { name: 'Change mode?' });
const startHeading = () =>
  screen.queryByRole('heading', { name: 'Choose a mode' });

async function startTwoPlayer(press: (el: HTMLElement) => Promise<void>) {
  await press(button(/Two Players/));
}

describe('Change mode confirmation (F11)', () => {
  it('does not ask on a fresh game with a zero score', async () => {
    const { press } = setup();
    await startTwoPlayer(press);
    await press(button('Change mode'));
    expect(dialog()).toBeNull();
    expect(startHeading()).toHaveFocus();
  });

  it('asks once a move has been made, with focus on Cancel', async () => {
    const { press } = setup();
    await startTwoPlayer(press);
    await press(cell(4));
    await press(button('Change mode'));

    const d = dialog();
    expect(d).not.toBeNull();
    expect(d).toHaveAccessibleDescription(
      'This ends the current game and resets the score.',
    );
    expect(
      within(d as HTMLElement).getByRole('button', { name: 'Cancel' }),
    ).toHaveFocus();
  });

  it('Cancel keeps the game and returns focus to Change mode', async () => {
    const { user, press } = setup();
    await startTwoPlayer(press);
    await press(cell(4));
    await press(button('Change mode'));
    await user.keyboard('{Enter}'); // Cancel has focus

    expect(dialog()).toBeNull();
    expect(cell(4)).toHaveAccessibleName('Row 2, column 2, X');
    expect(button('Change mode')).toHaveFocus();
  });

  it('Escape cancels too', async () => {
    const { user, press } = setup();
    await startTwoPlayer(press);
    await press(cell(4));
    await press(button('Change mode'));
    await user.keyboard('{Escape}');

    expect(dialog()).toBeNull();
    expect(cell(4)).toHaveAccessibleName('Row 2, column 2, X');
    expect(button('Change mode')).toHaveFocus();
  });

  it('confirming goes to the start screen and resets the score', async () => {
    const { user, press } = setup();
    await startTwoPlayer(press);
    for (const i of [0, 3, 1, 4, 2]) await press(cell(i)); // X wins
    expect(screen.getByText('Player 1').closest('div')).toHaveTextContent('1');

    await press(button('Change mode'));
    const d = dialog() as HTMLElement;
    await user.tab(); // Cancel → Change mode (confirm)
    expect(
      within(d).getByRole('button', { name: 'Change mode' }),
    ).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(dialog()).toBeNull();
    expect(startHeading()).toHaveFocus();
    await startTwoPlayer(press);
    expect(screen.getByText('Player 1').closest('div')).toHaveTextContent('0');
  });

  it('asks after a finished game even on a fresh board, because the score is non-zero', async () => {
    const { press } = setup();
    await startTwoPlayer(press);
    for (const i of [0, 3, 1, 4, 2]) await press(cell(i));
    await press(button('New game'));
    await press(button('Change mode'));
    expect(dialog()).not.toBeNull();
  });

  it('asks when the computer has already opened', async () => {
    const { press } = setup(() => 0.9); // computer starts
    await press(button(/Vs Computer/));
    await press(button(/Easy/));
    act(() => {
      vi.advanceTimersByTime(THINK_MAX_MS);
    });
    await press(button('Change mode'));
    expect(dialog()).not.toBeNull();
  });
});
