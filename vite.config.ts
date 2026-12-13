import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  root: path.resolve(import.meta.dirname, 'client'),
  publicDir: 'public',
  plugins: [
    react(),
    {
      name: 'import-xml-as-text',
      transform(code, id) {
        if (id.endsWith('.xml')) {
          return { code: `export default ${JSON.stringify(code)};`, map: null };
        }
      },
    },
  ],
  server: {
    port: 3000,
    fs: {
      allow: [import.meta.dirname],
    },
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  build: {
    outDir: path.resolve(import.meta.dirname, 'public'),
    emptyOutDir: true,
  },
  test: {
    root: import.meta.dirname,
    include: ['src/**/*.test.ts', 'client/src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
  lint: {
    ignorePatterns: ['dist/**', 'public/**', 'bin/**', '_cache_files/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    ignorePatterns: ['dist/**', 'public/**', 'bin/**', '_cache_files/**', 'package-lock.json'],
    singleQuote: true,
  },
});
