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
import { readFile } from 'node:fs/promises';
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
  dir: string; zip?: string; files: number; failed: { id: string; why: string }[];
  brief?: Record<string, unknown>; ms: number;
};

/** The manifest alone, with no folder written.
 *
 *  The plugin wants what to build, not a bundle to open: it reads the images
 *  from this same server, so copying them to disk first would be a detour
 *  through the filesystem on the way back to the same bytes. */
export async function briefOnly(
  session: string, name: string, assets: Asset[], origin: string,
): Promise<Record<string, unknown>> {
  const out = await exportCampaign(session, name, assets, origin);
  return out.brief ?? { v: 1, campaign: name, session, frames: 0, fontsNeeded: [], build: [] };
}

export async function exportCampaign(
  session: string, name: string, assets: Asset[], origin: string,
  onProgress?: (done: number, total: number) => void,
): Promise<Report> {
  const started = Date.now();
  const dir = join(EXPORTS, `${slug(name) || session}-figma`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(join(dir, 'editable'), { recursive: true });
  await mkdir(join(dir, 'reference'), { recursive: true });
  await mkdir(join(dir, 'photographs'), { recursive: true });

  const failed: Report['failed'] = [];
  const index: Record<string, unknown>[] = [];
  const build: Record<string, unknown>[] = [];
  const fonts = new Set<string>();
  const photos = new Set<string>();
  /** bundled path -> the web path it came from, for everything to copy in. */
  const want = new Map<string, string>();
  let done = 0;

  // Four at a time, the same as a review: more browsers than that and the
  // smallest assets start timing out under contention.
  const queue = assets.map((a, i) => ({ a, i }));
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { a, i } = job;
      const file = join(dir, 'reference', `${nameFor(a, i)}.png`);
      const url = `${origin}/?shot=${encodeURIComponent(a.id)}&s=${encodeURIComponent(session)}`;
      // One retry, as the review path does. The only failures seen are
      // timeouts under contention -- four browsers at once, and it is never
      // the same asset twice. Without this an export of forty quietly comes
      // back as thirty-nine and the one missing is arbitrary.
      const how = { small: false as const, svg: true, layers: true };
      let shot = await shoot(url, a.size[0], a.size[1], file, how);
      if (!shot.ok && /never finished|did not return|did not produce/.test(shot.error))
        shot = await shoot(url, a.size[0], a.size[1], file, how);
      if (!shot.ok) failed.push({ id: a.id, why: shot.error });
      else {
        // SVG is the one to drag in: Figma reads it as layers, with the type
        // still type. The PNG is kept beside it as the reference render --
        // what the asset is MEANT to look like, against which an import that
        // flattened a mask can be checked.
        if (shot.svg) await writeFile(join(dir, 'editable', `${nameFor(a, i)}.svg`), shot.svg);
        const got = shot.layers as
          { layers?: Record<string, unknown>[]; fonts?: string[] } | undefined;
        for (const f of got?.fonts ?? []) fonts.add(f);

        // Every picture a layer names has to BE here, under the name the
        // brief uses. They were web paths -- /photos/hike-07.jpg -- which do
        // not exist in the folder, so a brief that looked complete pointed at
        // nothing and the logos were not even copied.
        const used = (got?.layers ?? []).map(l => {
          if (l.type !== 'image' || typeof l.src !== 'string') return l;
          const web = l.src;
          const leaf = web.split('/').pop()!;
          const where = /\/logos\//.test(web) ? 'logos' : 'photographs';
          want.set(`${where}/${leaf}`, web);
          return { ...l, src: `${where}/${leaf}` };
        });
        index.push({ file: `editable/${nameFor(a, i)}.svg`,
                     reference: `reference/${nameFor(a, i)}.png`, assetId: a.id,
                     format: a.format, label: a.label,
                     size: [shot.w, shot.h], photograph: a.media?.photo ?? null });
        build.push({
          frame: nameFor(a, i), assetId: a.id,
          width: shot.w, height: shot.h,
          reference: `reference/${nameFor(a, i)}.png`,
          layers: used,
        });
        if (a.media?.photo) photos.add(a.media.photo);
      }
      onProgress?.(++done, assets.length);
    }
  }));

  // Everything any layer points at, under the name the brief uses, plus the
  // source photographs so a crop can be redone against the original rather
  // than against a flattened render.
  for (const id of photos) want.set(`photographs/${id}.jpg`, `/photos/${id}.jpg`);
  await mkdir(join(dir, 'logos'), { recursive: true });
  const missing: string[] = [];
  for (const [to, web] of want) {
    const from = join(import.meta.dirname, '..', 'public', web.replace(/^\//, ''));
    if (existsSync(from)) await copyFile(from, join(dir, to));
    else missing.push(web);
  }
  if (missing.length) failed.push({ id: 'media', why: `not found: ${missing.join(', ')}` });

  // The brief, which is the point of the folder.
  //
  //   The studio does not write a Figma file. It says what each asset is --
  //   a frame this size, a photograph here, a rounded orange rectangle tilted
  //   two degrees there, this string in Quiet Sans 800 at 58px at these
  //   coordinates -- and Claude builds it with Figma's own tools. What comes
  //   out is a native frame: text that can be retyped, rectangles that can be
  //   recoloured, a real mask where there is a mask. An SVG import is an
  //   approximation of all of that and flattens whatever it cannot express.
  build.sort((a, b) => String(a.frame).localeCompare(String(b.frame)));
  const brief = {
    v: 1, campaign: name, session,
    frames: build.length,
    units: 'pixels. x and y are from the frame top-left, y downwards. '
         + 'Sizes are as rendered, so place at 100%.',
    fontsNeeded: [...fonts].sort(),
    note: 'Each entry is one frame. The reference PNG beside it is what the '
        + 'frame should end up looking like; place it to check against and '
        + 'delete it when the frame matches.',
    steps: [
      'Load the /figma-use skill before calling use_figma.',
      'create_new_file, or ask which existing file to build into.',
      'For each frame below: make a frame of its width and height, named `frame`.',
      'Place the layers in the order given — they are already in back-to-front order.',
      'image: place the file named in `src`, relative to this folder. `x/y/width/height` is '
        + 'the visible box — clip to it. `draw` is where to put the image so it covers that box '
        + 'at its true aspect ratio; use those numbers rather than stretching it to the box, '
        + 'which is what skews a photograph.',
      'rect: a rectangle at its box, filled `fill`, corner radius `radius`, rotated `rotation` degrees about its centre where given.',
      'text: a text layer at its box with that string, font, weight, size, line height, letter spacing, colour and alignment. Keep it text — never outline it.',
      'Check each frame against its reference PNG and fix what differs.',
      'Two things the brief cannot carry: the punched hole in the offer tag is a mask, '
        + 'and the scrims over the photographs are gradients. Add those in Figma where the reference shows them.',
    ],
    build,
  };
  await writeFile(join(dir, 'figma-brief.json'), JSON.stringify(brief, null, 1));

  await writeFile(join(dir, 'manifest.json'), JSON.stringify({
    v: 1, session, campaign: name, exportedAt: new Date().toISOString(),
    note: 'Each PNG is one asset. The file name is the layer name Figma will use; '
        + 'assetId here is the exact identity, which a file name cannot hold.',
    assets: index.sort((a, b) => String(a.file).localeCompare(String(b.file))),
  }, null, 1));

  await writeFile(join(dir, 'HOW TO USE.txt'),
`${name}
${index.length} assets, exported ${new Date().toLocaleString()}

INTO FIGMA — the good way
  Give figma-brief.json to Claude with the Figma connector on, and ask it to
  build the frames. Claude makes them natively: text stays text and can be
  retyped, rectangles stay rectangles and can be recoloured, and a mask is a
  real mask. The brief carries every layer's exact position, size, font,
  weight, colour and rotation, and names the reference PNG to check against.

  This is the route worth using. The studio does not try to write a Figma
  file; it says what each asset is and lets Figma's own tools build it.

INTO FIGMA — the quick way
  Unzip first. Figma cannot read a .zip — dropping the archive gives
  "file format not recognized".

  Then open the "editable" folder, select the files inside and drag those
  onto the canvas. Dragging the FOLDER does nothing: Figma takes files.

  The SVGs import as layers and the type is still type, but it is an import
  rather than something built — masks flatten, the punched hole in the offer
  tag arrives as a solid corner, and the fonts must be installed under the
  names in fontsNeeded.

  A PNG from "reference" drags in too and is a flat picture. Useful for
  showing someone, useless for editing.

ONE WAY ONLY
  This is a snapshot. Changes made in Figma stay in Figma: exporting again
  overwrites these files and will not pick anything up from the board.
`);

  const zip = await zipUp(dir).catch(() => undefined);
  return { dir, zip, files: index.length, failed, brief, ms: Date.now() - started };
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


/** The campaign as one self-contained file, for the Figma plugin.
 *
 *  Everything travels inside it -- the layers, the photographs as base64, the
 *  vector marks as SVG. The plugin then needs no network permission at all,
 *  which is what lets it be shared rather than only run from a checkout, and
 *  means a campaign can be mailed, archived or opened next year without the
 *  studio being up.
 *
 *  Borrowed wholesale from meta_ads_template_image_v1, which had already
 *  worked out that a file beats a fetch here.
 */
export async function figmaDocument(
  session: string, name: string, revision: string, assets: Asset[], origin: string,
): Promise<Record<string, unknown>> {
  const brief = await briefOnly(session, name, assets, origin) as
    { build?: { frame: string; assetId: string; width: number; height: number;
                layers: Record<string, unknown>[] }[]; fontsNeeded?: string[] };

  const bytes: Record<string, string> = {};
  const vectors: Record<string, string> = {};

  const read = async (rel: string) => {
    const leaf = rel.split('/').pop()!;
    const dir = rel.startsWith('photographs') ? 'photos' : rel.split('/')[0];
    const file = join(import.meta.dirname, '..', 'public', dir, leaf);
    return readFile(file).catch(() => null);
  };

  for (const f of brief.build ?? []) for (const l of f.layers) {
    if (l.type !== 'image' || typeof l.src !== 'string') continue;
    const src = l.src;
    if (bytes[src] || vectors[src]) continue;
    const raw = await read(src);
    if (!raw) continue;
    // An SVG arrives as editable vector paths rather than a picture of a
    // shape, which is the difference between a mark a designer can recolour
    // and one they have to replace.
    if (/\.svg$/i.test(src)) vectors[src] = raw.toString('utf8');
    else bytes[src] = raw.toString('base64');
  }

  return {
    schema: 'sac-studio/1',
    project: { id: session, name, revision, width: 0, height: 0 },
    fontsNeeded: brief.fontsNeeded ?? [],
    variants: (brief.build ?? []).map(f => ({
      id: f.assetId, name: f.frame, width: f.width, height: f.height, layers: f.layers,
    })),
    assets: bytes,
    vectors,
  };
}
