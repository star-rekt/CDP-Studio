/** Turning proposed operations into edits.
 *
 *  Every op is something the designer could have done by hand -- the same
 *  move, resize and retype the panel offers -- so a fix needs no new machinery
 *  and no special undo. It lands in `Edits`, autosaves with everything else,
 *  and `Reset this` takes any one of them back.
 *
 *  Moves and sizes COMPOUND on what is already there, because the proposal was
 *  computed against the render as it stands. Treating a dx of -40 as absolute
 *  would silently discard a nudge the designer had already made.
 */
import { moveOf, sizeOf, type Edits } from '../edit/store';
import type { Op } from './types';

export function applyOps(e: Edits, ops: Op[]): Edits {
  const text = { ...e.text }, move = { ...e.move }, size = { ...e.size };
  for (const op of ops) {
    if (op.move) {
      const was = moveOf(e, op.id);
      move[op.id] = { dx: was.dx + op.move.dx, dy: was.dy + op.move.dy };
    }
    // Clamped to the same range the panel's own slider allows, so a fix can
    // never put an element somewhere the designer could not have put it.
    if (op.size !== undefined)
      size[op.id] = Math.max(0.4, Math.min(2.5, sizeOf(e, op.id) * op.size));
    if (op.text !== undefined) text[op.id] = op.text;
  }
  return { ...e, text, move, size };
}

/** What an op will do, in words, for the list the designer approves. */
export const describe = (op: Op): string => [
  op.move && `move ${Math.abs(op.move.dx)}px ${op.move.dx < 0 ? 'left' : 'right'}`
           + (op.move.dy ? ` and ${Math.abs(op.move.dy)}px ${op.move.dy < 0 ? 'up' : 'down'}` : ''),
  op.size !== undefined && `${op.size > 1 ? 'grow' : 'shrink'} to ${Math.round(op.size * 100)}%`,
  op.text !== undefined && `set to "${op.text}"`,
].filter(Boolean).join(', ') || 'no change';
