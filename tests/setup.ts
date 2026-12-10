import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
});

// React Testing Library waits on a zero-length setTimeout after each
// user-event action, and only advances fake timers if it finds Jest's. Under
// Vitest fake timers that wait never ends, so point its `jest` check at
// Vitest. No effect when real timers are in use.
Object.assign(globalThis, {
  jest: {
    advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms),
  },
});

// jsdom has <dialog> but not showModal()/close(). This minimal stand-in covers
// open/close and Escape (which fires a cancelable "cancel" event). The real
// focus trap and inert background are checked in a browser by Playwright (T11).
if (
  typeof HTMLDialogElement !== 'undefined' &&
  typeof HTMLDialogElement.prototype.showModal !== 'function'
) {
  HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const dialog = document.querySelector('dialog[open]');
    if (!dialog) return;
    const cancel = new Event('cancel', { cancelable: true });
    if (dialog.dispatchEvent(cancel)) (dialog as HTMLDialogElement).close();
  });
}
