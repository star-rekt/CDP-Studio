export type GifInfo = { header: string; width: number; height: number; loops: boolean; frames: number; bytes: number };
export function encodeGif(
  frames: { png: Buffer; delayCs: number }[],
  opts?: { loop?: boolean; dither?: boolean; transparent?: boolean; ffmpeg?: string },
): Buffer;
export function inspectGif(buf: Buffer): GifInfo;
