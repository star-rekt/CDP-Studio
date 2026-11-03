import type { Recipe } from './validate.mjs';

export const EASE: Record<'linear' | 'easeInOut', (p: number) => number>;
export const durationOf: (r: Recipe) => number;
export function stateAt(r: Recipe, t: number): { from: number; to: number; progress: number; index: number };
export const hasVideo: (r: Recipe) => boolean;
export function clipElapsed(r: Recipe, i: number, t: number): number;
/** The moments to photograph, each with its GIF delay in whole centiseconds. */
export function schedule(r: Recipe): { t: number; delayCs: number }[];
export const totalCs: (r: Recipe) => number;
