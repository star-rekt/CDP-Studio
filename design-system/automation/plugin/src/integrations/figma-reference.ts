// Reads reference boards the user links to, so a run is grounded in real
// published work rather than authored defaults.
//
// Boards in the current file are read through the plugin API and need no
// network. This module covers the other case: a link to a different file,
// which only the REST API can reach.

import { measureBoard, findBoards, dedupe, measureLocalBoards,
  type BoardMeasure, type MeasureNode, type Box, type ReferenceBoards } from "../campaign/board-measure";

export { measureLocalBoards };
export type { ReferenceBoards };

export const FIGMA_HOST = "api.figma.com";

export type ReferenceLink = { url: string; fileKey: string; nodeId: string | null; name: string | null };

export function parseReferenceLink(input: string): ReferenceLink {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new Error("Paste a complete Figma board link."); }
  if (url.protocol !== "https:" || !/(^|\.)figma\.com$/.test(url.hostname) || url.username || url.password) {
    throw new Error("Use an HTTPS figma.com link.");
  }
  const m = url.pathname.match(/^\/(?:design|file)\/([0-9a-zA-Z]{22,128})(?:\/([^/]*))?/);
  if (!m) throw new Error("That is not a Figma design link. Copy the link from the board itself.");
  const node = url.searchParams.get("node-id");
  // A link without node-id measures the whole file, which is allowed but slower.
  const nodeId = node && /^\d+[:-]\d+$/.test(node) ? node.replace("-", ":") : null;
  return { url: input.trim(), fileKey: m[1], nodeId, name: m[2] ? decodeURIComponent(m[2]).replace(/-/g, " ").trim() : null };
}

// REST returns a different shape from the plugin API. Two fields have to be
// derived rather than read: fontSize lives under `style`, and rotation is only
// present as a transform matrix.
export function normalizeRestNode(node: any): MeasureNode {
  const t = node.relativeTransform;
  const rotation = Array.isArray(t) && t.length === 2
    ? -Math.atan2(t[1][0], t[0][0]) * 180 / Math.PI
    : (typeof node.rotation === "number" ? node.rotation : 0);
  const box = (b: any): Box | null =>
    b && typeof b.x === "number" ? { x: b.x, y: b.y, width: b.width, height: b.height } : null;
  const geom = Array.isArray(node.fillGeometry) && node.fillGeometry.length ? node.fillGeometry
    : (Array.isArray(node.strokeGeometry) && node.strokeGeometry.length ? node.strokeGeometry : null);
  return {
    type: node.type, name: node.name ?? "", characters: node.characters,
    strokes: Array.isArray(node.strokes) ? node.strokes : [],
    strokeWeight: typeof node.strokeWeight === "number" ? node.strokeWeight : undefined,
    strokeAlign: typeof node.strokeAlign === "string" ? node.strokeAlign : undefined,
    // REST names the outline fillGeometry; the plugin API calls it vectorPaths.
    vectorPaths: geom ? geom.map((g: any) => ({ windingRule: g.windingRule ?? "NONZERO", data: g.path ?? g.data ?? "" }))
      .filter((g: { data: string }) => g.data) : undefined,
    fontSize: node.style && typeof node.style.fontSize === "number" ? node.style.fontSize : undefined,
    rotation: (Math.round(rotation * 100) / 100) || 0,   // collapse -0
    cornerRadius: typeof node.cornerRadius === "number" ? node.cornerRadius : undefined,
    visible: node.visible,
    absoluteBoundingBox: box(node.absoluteBoundingBox),
    absoluteRenderBounds: box(node.absoluteRenderBounds),
    fills: Array.isArray(node.fills) ? node.fills : [],
    children: Array.isArray(node.children) ? node.children.map(normalizeRestNode) : undefined,
  };
}

const MESSAGES: Record<number, string> = {
  400: "Figma rejected the request. Check the board link.",
  403: "Figma rejected the token, or your account cannot open that file. Check the personal access token in Settings.",
  404: "That Figma file or node was not found. Check the link and that the file is shared with you.",
  429: "Figma is rate limiting requests. Wait a moment, then retry.",
};

export async function fetchReferenceBoards(
  links: string[], token: string, fetcher: typeof fetch = fetch,
): Promise<ReferenceBoards[]> {
  if (!token.trim()) throw new Error("Add your Figma personal access token in Settings to read reference boards from other files.");
  const parsed = links.map(parseReferenceLink);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const out: ReferenceBoards[] = [];
    for (const ref of parsed) {
      // geometry=paths is what makes outlines available; without it every
      // vector arrives as a bare bounding box and the border device is lost.
      const path = ref.nodeId
        ? `files/${encodeURIComponent(ref.fileKey)}/nodes?ids=${encodeURIComponent(ref.nodeId)}&geometry=paths`
        : `files/${encodeURIComponent(ref.fileKey)}?geometry=paths`;
      const response = await fetcher(`https://${FIGMA_HOST}/v1/${path}`, {
        headers: { "X-Figma-Token": token.trim(), Accept: "application/json" },
        signal: controller.signal, redirect: "error",
      });
      if (!response.ok) throw new Error(MESSAGES[response.status] ?? `Figma request failed (${response.status}). Retry later.`);
      const json = await response.json();
      const roots: any[] = ref.nodeId
        ? Object.values(json.nodes ?? {}).map((n: any) => n && n.document).filter(Boolean)
        : [json.document];
      if (!roots.length) throw new Error(`Figma returned no content for ${ref.name ?? ref.fileKey}.`);
      let scanned = 0;
      const boards: BoardMeasure[] = [];
      for (const root of roots) {
        const frames = findBoards(normalizeRestNode(root));
        scanned += frames.length;
        for (const fr of frames) {
          const m = measureBoard(fr);
          if (m && m.cb) boards.push(m);
        }
      }
      out.push({ fileKey: ref.fileKey, name: json.name ?? ref.name, boards: dedupe(boards), scanned });
    }
    return out;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("Figma timed out reading the reference boards.");
    if (error instanceof TypeError) throw new Error("Could not reach Figma. Check your connection and the plugin's network permissions.");
    throw error;
  } finally { clearTimeout(timeout); }
}
