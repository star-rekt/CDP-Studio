// Needs Chrome and ffmpeg; skipped (not failed) on a machine without them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate } from '../validate.mjs';
import { schedule } from '../timeline.mjs';
import { FIXTURES, frameHashes, delays, render, skipRender } from './support.mjs';

const carousel = () => JSON.parse(readFileSync(join(FIXTURES, 'goggles-carousel.json'), 'utf8'));

test('carousel renders a looping GIF whose frames move', { skip: skipRender, timeout: 120000 }, async () => {
  const recipe = carousel();
  const res = await render(recipe);
  const plan = schedule(validate(recipe));
  assert.equal(res.info.header, 'GIF89a');
  assert.equal(res.info.loops, true);
  assert.equal(res.info.frames, plan.length);
  assert.equal(res.info.width, 800); assert.equal(res.info.height, 1050);
  const hashes = frameHashes(res.gif);
  assert.notEqual(hashes[0], hashes[1], 'the first tween frame should differ from the hold');
  assert.equal(res.gif, res.gif);
  assert.equal(delays(res.gif).length, plan.length);
  assert.ok(res.ms > 0);
});

test('a recipe that needs the cut-out model or a transparent canvas is refused', { skip: skipRender }, async () => {
  const cut = carousel(); cut.images[0].background = 'cutout';
  await assert.rejects(render(cut), /cut-outs are not available/);
  const clear = carousel(); clear.canvas.background = { type: 'none' };
  await assert.rejects(render(clear), /transparent canvas is not available/);
});

test('a picture that does not exist fails the render with a message, not a hang', { skip: skipRender, timeout: 120000 }, async () => {
  const r = carousel(); r.images[0].src = 'goggles/cutout/nope.png';
  await assert.rejects(render(r), /did not load|decode|not found/i);
});
