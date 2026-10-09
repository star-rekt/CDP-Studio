/** The shape the studio publishes, and the only contract between the two.
 *
 *  The studio renders the campaign in a browser, measures what it drew, and
 *  states it as frames and layers. This plugin builds exactly that and decides
 *  nothing: the same reason the renderer and the PNG exporter both read the
 *  sheet rather than each having an opinion.
 */
export type Layer =
  | { n: number; name: string; type: 'image'; src: string;
      x: number; y: number; width: number; height: number; radius?: number;
      draw: { x: number; y: number; width: number; height: number } }
  | { n: number; name: string; type: 'rect'; fill: string; opacity?: number;
      radius?: number; rotation?: number;
      x: number; y: number; width: number; height: number }
  | { n: number; name: string; type: 'text'; text: string; font: string;
      weight: number; size: number; lineHeight: number; letterSpacing: number;
      colour: string; align: string;
      x: number; y: number; width: number; height: number };

export type Frame = {
  frame: string; assetId: string; width: number; height: number;
  reference: string; layers: Layer[];
};

export type Brief = {
  v: 1; campaign: string; session: string; frames: number;
  fontsNeeded: string[]; build: Frame[];
};

export type Card = { id: string; name: string; assets: number; updatedAt: string };
