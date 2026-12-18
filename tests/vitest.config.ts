/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['../frontend/src/test/setup.ts'],
    include: ['unit/ui.components.test.tsx'],
    coverage: {
      provider: 'v8',
    },
  },
});
