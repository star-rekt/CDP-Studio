/** Runs the two-board study.
 *
 *  study.ts imports the corpus and the measurement code the renderer itself
 *  uses, so it is TypeScript. Bundling it here keeps the study reading exactly
 *  what the plugin reads -- a reimplementation in plain JS would be a second
 *  measurement that could drift from the first.
 */
import {build} from 'esbuild';
import {mkdirSync, rmSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const out = 'node_modules/.cache/sac-repro/study.mjs';
mkdirSync('node_modules/.cache/sac-repro', {recursive: true});
await build({
  entryPoints: ['scripts/reproduce.ts'],
  bundle: true, outfile: out, format: 'esm', platform: 'node', target: 'node18',
  loader: {'.json': 'json'}, logLevel: 'warning',
});
await import(pathToFileURL(out).href);
rmSync('node_modules/.cache/sac-repro', {recursive: true, force: true});
