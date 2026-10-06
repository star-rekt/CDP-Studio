import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
await build({ entryPoints: ['src/main.ts'], bundle: true, outfile: 'dist/code.js',
  format: 'iife', target: 'es2017', logLevel: 'info' });
// The panel script is TypeScript so the compiler sees it; it is inlined here
// because a Figma plugin's UI is a single HTML document.
const ui = await build({ entryPoints: ['src/ui.ts'], bundle: true, write: false,
  format: 'iife', target: 'es2017', logLevel: 'info' });
const js = ui.outputFiles[0].text;
const html = readFileSync('src/ui.html', 'utf8').replace('/*INLINE_JS*/', () => js);
writeFileSync('dist/ui.html', html);
console.log('dist/ui.html written');
