/** A folder of this campaign, ready to drag into Figma.
 *
 *  The plugin route needs a plugin installed, a manifest change and network
 *  permission; this needs none of them. Figma takes a multiple-file drop onto
 *  a canvas and names each layer after the file, which is the part worth
 *  knowing: the FILENAME IS THE STAMP. Drop forty-one PNGs and you get
 *  forty-one layers already named for the asset they are, without anything
 *  having written plugin data.
 *
 *  The folder also carries the photographs, so a designer who wants to
 *  re-crop something in Figma has the source rather than a flattened render,
 *  and a manifest that says exactly what each file is, which is the thing a
 *  filename cannot hold losslessly.
 */
import { mkdir, writeFile, copyFile, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFile } from 'node:child_process';
import { shoot, EXPORTS } from './shot.ts';

export type Asset = {
  id: string; format: string; label: string; size: [number, number];
  media?: { photo?: string };
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Readable, sorts by type, and unique. Figma shows this as the layer name. */
const nameFor = (a: Asset, n: number) =>
  `${String(n + 1).padStart(2, '0')}-${slug(a.format)}-${slug(a.label)}`.slice(0, 70);

export type Report = {
  dir: string; zip?: string; files: number; failed: { id: string; why: string }[]; ms: number;
};

export async function exportCampaign(
  session: string, name: string, assets: Asset[], origin: string,
  onProgress?: (done: number, total: number) => void,
): Promise<Report> {
  const started = Date.now();
  const dir = join(EXPORTS, `${slug(name) || session}-figma`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(join(dir, 'assets'), { recursive: true });
  await mkdir(join(dir, 'photographs'), { recursive: true });

  const failed: Report['failed'] = [];
  const index: Record<string, unknown>[] = [];
  const photos = new Set<string>();
  let done = 0;

  // Four at a time, the same as a review: more browsers than that and the
  // smallest assets start timing out under contention.
  const queue = assets.map((a, i) => ({ a, i }));
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { a, i } = job;
      const file = join(dir, 'assets', `${nameFor(a, i)}.png`);
      const url = `${origin}/?shot=${encodeURIComponent(a.id)}&s=${encodeURIComponent(session)}`;
      const shot = await shoot(url, a.size[0], a.size[1], file, { small: false });
      if (!shot.ok) failed.push({ id: a.id, why: shot.error });
      else {
        index.push({ file: `assets/${nameFor(a, i)}.png`, assetId: a.id,
                     format: a.format, label: a.label,
                     size: [shot.w, shot.h], photograph: a.media?.photo ?? null });
        if (a.media?.photo) photos.add(a.media.photo);
      }
      onProgress?.(++done, assets.length);
    }
  }));

  // The photographs themselves, so a crop can be redone in Figma against the
  // source rather than against a flattened render.
  for (const id of photos) {
    const from = join(import.meta.dirname, '..', 'public', 'photos', `${id}.jpg`);
    if (existsSync(from)) await copyFile(from, join(dir, 'photographs', `${id}.jpg`));
  }

  await writeFile(join(dir, 'manifest.json'), JSON.stringify({
    v: 1, session, campaign: name, exportedAt: new Date().toISOString(),
    note: 'Each PNG is one asset. The file name is the layer name Figma will use; '
        + 'assetId here is the exact identity, which a file name cannot hold.',
    assets: index.sort((a, b) => String(a.file).localeCompare(String(b.file))),
  }, null, 1));

  await writeFile(join(dir, 'HOW TO USE.txt'),
`${name}
${index.length} assets, exported ${new Date().toLocaleString()}

INTO FIGMA
  Open the file you want them in, then select everything inside the
  "assets" folder and drag it onto the canvas. Figma places each PNG as its
  own layer and names it after the file, so the layers arrive already named.

  Dragging the folder itself does nothing — Figma takes files, not folders.

WHAT IS HERE
  assets/         one PNG per asset, at its own size
  photographs/    the source photographs used, for re-cropping in Figma
  manifest.json   what each file is, including its exact asset id

ONE WAY ONLY
  This is a snapshot. Changes made in Figma stay in Figma: exporting again
  overwrites these files and will not pick anything up from the board.
`);

  const zip = await zipUp(dir).catch(() => undefined);
  return { dir, zip, files: index.length, failed, ms: Date.now() - started };
}

/** macOS and Linux both ship `zip`; without it the folder is still there. */
const zipUp = (dir: string) => new Promise<string>((res, rej) => {
  const out = `${dir}.zip`;
  execFile('zip', ['-r', '-q', out, dir.split('/').pop()!],
    { cwd: dirname(dir), timeout: 120_000 }, e => e ? rej(e) : res(out));
});

export const listExports = async () => {
  const names = existsSync(EXPORTS) ? await readdir(EXPORTS) : [];
  return names.filter(n => n.endsWith('-figma'));
};
