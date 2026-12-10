import { expect, type Page } from '@playwright/test';

/** Records console errors, page errors and every request the page makes. */
export function watchPage(page: Page) {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => requests.push(request.url()));
  return { errors, requests };
}

/** Press Tab until the locator's element has focus (keyboard-only navigation). */
export async function tabTo(page: Page, name: string | RegExp, max = 40) {
  // First match: with several (e.g. /empty$/) take the first in tab order.
  const target = page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first();
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

export async function pressButton(
  page: Page,
  name: string | RegExp,
  key = 'Enter',
) {
  await tabTo(page, name);
  await page.keyboard.press(key);
}

/** Vs Computer at `level`, by keyboard, pressing New game until the computer starts. */
export async function startComputerFirst(page: Page, level: string) {
  await pressButton(page, /Vs Computer/);
  await pressButton(page, new RegExp(level));
  const status = page.getByRole('status');
  for (let i = 0; i < 40; i++) {
    if ((await status.textContent())?.includes('Computer goes first')) return;
    await pressButton(page, 'New game');
  }
  throw new Error('computer never started');
}

/** Sideways overflow and buttons smaller than 44×44 on the current screen. */
export async function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const problems: string[] = [];
    if (doc.scrollWidth > doc.clientWidth) {
      problems.push(
        `horizontal scroll: ${String(doc.scrollWidth)} > ${String(doc.clientWidth)}`,
      );
    }
    for (const button of document.querySelectorAll('button')) {
      const box = button.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue; // not rendered
      if (box.width < 44 || box.height < 44) {
        const name = button.getAttribute('aria-label') ?? button.textContent;
        problems.push(
          `button "${name.trim()}" is ${String(Math.round(box.width))}×${String(Math.round(box.height))}`,
        );
      }
    }
    return problems;
  });
}
