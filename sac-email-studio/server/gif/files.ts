/** The pictures a GIF is drawn from that are not in the photo library: a keyed
 *  cut-out the browser made, stored once by its content under `gif-cache/`.
 *  Also how a recipe's `src` finds its file. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import type { IncomingMessage } from 'node:http';
import { DATA, PUBLIC } from '../paths.ts';

export const CACHE = join(DATA, 'gif-cache');
export const MAX_BYTES = 20 * 1024 * 1024;
const URL_PREFIX = '/api/gif/file/';
const NAME = /^[0-9a-f]{16}\.(png|jpg)$/;

/** What the bytes are by their first bytes, not by what the client called them. */
const kindOf = (b: Buffer) =>
  b.length > 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png'
    : b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : null;

/** The request's body as bytes, or an error naming the limit (the rest is read and dropped, so the client gets an answer). */
export const readBytes = (req: IncomingMessage) => new Promise<Buffer>((ok, bad) => {
  const parts: Buffer[] = [];
  let size = 0;
  req.on('data', (c: Buffer) => { size += c.length; if (size <= MAX_BYTES) parts.push(c); });
  req.on('end', () => size > MAX_BYTES ? bad(new RangeError(`over ${MAX_BYTES / 1024 / 1024} MB`)) : ok(Buffer.concat(parts)));
  req.on('error', bad);
});

/** Keep a PNG or JPEG under its own hash; the same bytes are the same file. */
export function storeFile(bytes: Buffer): { src: string } {
  const kind = kindOf(bytes);
  if (!kind) throw new TypeError('only PNG and JPEG pictures are kept');
  const name = `${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${kind}`;
  mkdirSync(CACHE, { recursive: true });
  const file = join(CACHE, name);
  if (!existsSync(file)) writeFileSync(file, bytes);
  return { src: URL_PREFIX + name };
}

/** The stored file for `/api/gif/file/<name>`, or null when it is not a name this module made. */
export const storedFile = (name: string) => NAME.test(name) && existsSync(join(CACHE, name)) ? join(CACHE, name) : null;
export const storedName = (pathname: string) => pathname.startsWith(URL_PREFIX) ? pathname.slice(URL_PREFIX.length) : null;

/** A recipe `src` to its file: a stored picture, a library photo, or (for the route's own slides) a path already. */
export function fileFor(src: string): string {
  const stored = storedName(src);
  if (stored !== null) {
    const file = storedFile(stored);
    if (!file) throw new Error(`no stored picture ${src}`);
    return file;
  }
  if (src.startsWith('/photos/')) {
    const file = normalize(join(PUBLIC, src));
    if (!file.startsWith(join(PUBLIC, 'photos') + sep)) throw new Error(`not a library photo: ${src}`);
    return file;
  }
  return src;
}

/** A PNG with a transparency channel: what a keyed cut-out must be. */
export function hasAlpha(file: string): boolean {
  const head = readFileSync(file).subarray(0, 33);
  return kindOf(head) === 'png' && (head[25] === 6 || head[25] === 4);
}
