import { expect, test } from '@playwright/test';
import {
  layoutProblems,
  pressButton,
  startComputerFirst,
  tabTo,
  watchPage,
} from './helpers';

const cell = (index: number) => `.board .cell >> nth=${String(index)}`;

test.describe('safety: console and network (AC9, N1)', () => {
  test('a full session has no console errors and only same-origin requests', async ({
    page,
    baseURL,
  }) => {
    const watched = watchPage(page);
    await page.goto('./');

    // Two Players to a win, then Vs Computer with thinking, then the dialog.
    await page.getByRole('button', { name: /Two Players/ }).click();
    for (const i of [0, 3, 1, 4, 2]) await page.locator(cell(i)).click();
    await expect(page.getByRole('status')).toHaveText('Player 1 (X) wins!');
    await page.getByRole('button', { name: 'Change mode' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Change mode' })
      .click();
    await startComputerFirst(page, 'Difficult');
    await expect(page.getByRole('status')).toHaveText(/Your turn/, {
      timeout: 3000,
    });
    await page.getByRole('switch', { name: 'Dark theme' }).click();

    expect(watched.errors).toEqual([]);
    const origin = new URL(baseURL ?? '').origin;
    const base = new URL(baseURL ?? '').pathname;
    const outside = watched.requests.filter((url) => {
      const u = new URL(url);
      return u.origin !== origin || !u.pathname.startsWith(base);
    });
    expect(outside).toEqual([]);
    expect(watched.requests.length).toBeGreaterThan(0);
  });
});

test.describe('layout at 360px (AC10, N6)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const theme of ['light', 'dark'] as const) {
    test(`no horizontal scroll and 44px targets on every screen (${theme})`, async ({
      page,
    }) => {
      if (theme === 'dark') {
        await page.addInitScript(() => {
          localStorage.setItem('ttt-theme', 'dark');
        });
      }
      await page.goto('./');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      expect(await layoutProblems(page), 'start').toEqual([]);

      await page.getByRole('button', { name: /Vs Computer/ }).click();
      expect(await layoutProblems(page), 'difficulty').toEqual([]);

      await page.getByRole('button', { name: /Medium/ }).click();
      expect(await layoutProblems(page), 'game').toEqual([]);

      // If the computer started, wait for its move: clicks during its turn are ignored.
      await expect(page.getByRole('status')).not.toContainText('thinking', {
        timeout: 3000,
      });
      await page.getByRole('button', { name: /empty/ }).first().click();
      await page.getByRole('button', { name: 'Change mode' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      expect(await layoutProblems(page), 'dialog').toEqual([]);
    });
  }
});

test.describe('keyboard only in a real browser (AC8)', () => {
  test('Two Players to a win, then the theme switch, using only the keyboard', async ({
    page,
  }) => {
    await page.goto('./');
    await pressButton(page, /Two Players/);
    await expect(page.getByRole('heading', { name: 'Game' })).toBeFocused();

    for (const [i, key] of [
      [0, 'Enter'],
      [3, ' '],
      [1, 'Enter'],
      [4, ' '],
      [2, 'Enter'],
    ] as const) {
      await pressButton(
        page,
        `Row ${String(Math.floor(i / 3) + 1)}, column ${String((i % 3) + 1)}, empty`,
        key,
      );
    }
    await expect(page.getByRole('status')).toHaveText('Player 1 (X) wins!');

    // The theme switch is reachable by Tab and toggles with Space.
    const toggle = page.getByRole('switch', { name: 'Dark theme' });
    for (let i = 0; i < 40; i++) {
      if (await toggle.evaluate((el) => el === document.activeElement)) break;
      await page.keyboard.press('Tab');
    }
    await expect(toggle).toBeFocused();
    await page.keyboard.press(' ');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('a Vs Computer game where the computer starts, using only the keyboard', async ({
    page,
  }) => {
    await page.goto('./');
    await startComputerFirst(page, 'Easy');
    const status = page.getByRole('status');
    for (let turn = 0; turn < 10; turn++) {
      const text = (await status.textContent()) ?? '';
      if (/win|draw/.test(text)) break;
      if (text.includes('thinking')) {
        await expect(status).not.toHaveText(/thinking/, { timeout: 3000 });
        continue;
      }
      await pressButton(page, /empty$/);
    }
    await expect(status).toHaveText(/You win!|Computer wins\.|It’s a draw\./);
  });
});

test.describe('theme persists across a real reload (AC7, N12)', () => {
  test('first visit is Light and writes nothing; Dark survives reload with no flash', async ({
    page,
  }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => localStorage.length)).toBe(0);

    await page.getByRole('switch', { name: 'Dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Check the theme at DOMContentLoaded, before React has run: no flash.
    await page.reload({ waitUntil: 'commit' });
    await page.waitForLoadState('domcontentloaded');
    expect(
      await page.evaluate(() => document.documentElement.dataset.theme),
    ).toBe('dark');
    await expect(
      page.getByRole('switch', { name: 'Dark theme' }),
    ).toHaveAttribute('aria-checked', 'true');
  });
});

test.describe('Change mode dialog in a real browser (F11)', () => {
  test('is modal: focus stays inside, the board behind is inert, Escape returns focus', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: /Two Players/ }).click();
    await page.locator(cell(4)).click();
    await tabTo(page, 'Change mode');
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: 'Change mode?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();

    // Tab several times: focus never reaches anything behind the dialog.
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      const outside = await page.evaluate(() => {
        const el = document.activeElement;
        return el !== null && el !== document.body && !el.closest('dialog');
      });
      expect(outside).toBe(false);
    }

    // A click on the board behind the dialog does nothing.
    const box = await page.locator(cell(0)).boundingBox();
    if (box)
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(cell(0))).toHaveAccessibleName(
      'Row 1, column 1, empty',
    );

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Change mode', exact: true }),
    ).toBeFocused();
    await expect(page.locator(cell(4))).toHaveAccessibleName(
      'Row 2, column 2, X',
    );
  });
});

test.describe('thinking indicator and reduced motion (F13, AC14, N7)', () => {
  test('thinking dots animate normally', async ({ page }) => {
    await page.goto('./');
    await startComputerFirst(page, 'Medium');
    await expect(page.getByRole('group', { name: 'Board' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    const running = await page
      .locator('.thinking-dots span')
      .first()
      .evaluate((el) => el.getAnimations().length);
    expect(running).toBeGreaterThan(0);
  });

  test.describe('with prefers-reduced-motion: reduce', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('thinking text shows but nothing animates', async ({ page }) => {
      await page.goto('./');
      await startComputerFirst(page, 'Medium');
      await expect(page.getByRole('status')).toContainText(
        'Computer is thinking',
      );
      const animations = await page.evaluate(
        () => document.getAnimations().length,
      );
      expect(animations).toBe(0);

      // A move and a win also run without animation.
      await expect(page.getByRole('status')).toHaveText(/Your turn/, {
        timeout: 3000,
      });
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(
        0,
      );
    });
  });
});
