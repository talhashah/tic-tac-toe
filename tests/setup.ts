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
