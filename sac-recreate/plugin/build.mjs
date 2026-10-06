import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
await build({ entryPoints: ['src/main.ts'], bundle: true, outfile: 'dist/code.js',
  format: 'iife', target: 'es2017', logLevel: 'info' });
writeFileSync('dist/ui.html', readFileSync('src/ui.html', 'utf8'));
console.log('dist/ui.html written');
