import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { appVersion } from './versionNumber';

// Builds one self-contained dist/index.html, so the calculator runs from any
// web host or straight from a file without a server. The version number is
// worked out here and written into the page as __APP_VERSION__.
export default defineConfig(({ command }) => ({
  base: './',
  plugins: [viteSingleFile()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion(command === 'serve')),
  },
  test: {
    globals: true,
    include: ['tests/**/*.test.ts'],
  },
}));
