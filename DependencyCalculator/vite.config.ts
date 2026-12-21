import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds one self-contained dist/index.html, so the calculator runs from any
// web host or straight from a file without a server.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  test: {
    globals: true,
    include: ['tests/**/*.test.ts'],
  },
});
