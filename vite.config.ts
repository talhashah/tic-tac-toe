import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the project at https://<user>.github.io/tic-tac-toe/
  base: '/tic-tac-toe/',
  plugins: [react()],
  test: {
    // Logic tests run in plain Node. UI tests opt into jsdom with a
    // `// @vitest-environment jsdom` comment at the top of the file.
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
