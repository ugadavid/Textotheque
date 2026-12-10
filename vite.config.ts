import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import lock from './package-lock.json';
import packageJson from './package.json';

const packages = ['electron', 'react', 'typescript', 'vite', 'better-sqlite3', '@electron-forge/cli', '@electron-forge/maker-squirrel'] as const;
const sqliteHeader = readFileSync(new URL('./node_modules/better-sqlite3/deps/sqlite3/sqlite3.h', import.meta.url), 'utf8');
const sqliteVersion = /^#define SQLITE_VERSION\s+"([^"]+)"/m.exec(sqliteHeader)?.[1];
const toolVersions = Object.fromEntries(packages.map(name => [name, lock.packages[`node_modules/${name}`].version]));

export default defineConfig({
  base: './',
  define: {
    __TOOL_VERSIONS__: JSON.stringify({ ...toolVersions, sqlite: sqliteVersion }),
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
