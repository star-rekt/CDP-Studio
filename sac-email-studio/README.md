# SAC Email Studio

Seven email headers and seven email bodies, composed from the campaign brief and
grounded in the published design system. A React experiment answering one
question: **does code beat the Figma plugin for email, where the deliverable is
already code?**

```bash
npm install
npm run dev            # http://localhost:5178
FIGMA_TOKEN=figd_... npm run photos   # pull the 31 catalogued photographs
```

## Why email, and why this is not the plugin again

The plugin places published components. For email that is a ceiling it cannot
pass, because the brief describes an email as a stack of sections —

```
E1 = Hero + Lifestyle Category Tiles (6, with %) + Brand Tiles (4) + T&Cs
```

— and the library holds an email as **one** component, 1200×4190, with no parts.
You cannot set a section that does not exist as a thing. Composed from parts, it
is ordinary work.

## What is grounded, and in what

Nothing here is a number somebody typed in because it looked right.

| | from |
|---|---|
| Layout | **Blake's reference emails**, read off the design-system file |
| Colour | `design-system/tokens.json` — `#F14222` orange, `#79AC41` green, ink |
| Type | `design-system/typography.json` — Quiet Sans / Sofia Pro, the full scale |
| Words | the brief — **read as a direction, not printed** (see below) |
| Photography | the 31 catalogued zones, chosen by each send's own Design line |

The two references, both in `ioB3sP8LwBiTUPQN7jlF81`:

| node | what it gave |
|---|---|
| `284:6172` SAC Email Basic Layout | the shell — metadata block, nav with `Shop All` in green, orange teaser bar, body copy over a charcoal pill, orange section bands, the 2×2 product grid with brand / product / struck price / Shop Now, and the footer |
| `290:6620` Email Hero | the hero — the urgency line as a marquee cropped by the frame, the orange ticket tilted with a hole punched out of its corner, and the brand strip along the bottom |

**The ticket is solid orange.** It read as rose in the plugin's output because a
photograph was being swapped into it — the bug fixed in `54370c6`.

## What it reads out of the brief

`src/model/sections.ts` is the piece the plugin never had. Per send: the teaser
bar, the hero's Design and Copy directions, then every section with its items,
percentages, tile count and `(With %)` / `(No %)` flag.

```
E1 · Launch · TB: Free Shipping over $200
   hero          cta=Shop Now
   categoryTiles cta=Shop All   [Men's Apparel 65%, Women's Apparel 65%, …]
   brandTiles    cta=Shop All   [Columbia, The North Face, …] count=4 showPct=true
   terms
E3 · Brand Spotlight · TB: —
   hero · brandTiles count=6 showPct=true          ← no T&Cs: the brief lists none
E5 · Top Picks Of The Summer
   hero · productRecs · brandTiles count=4 showPct=false
```

Photography follows each send's own direction — E1 asks for hiking, E4 for fall
camping — and falls back to the campaign's pursuit where a send says *"same build
as the launch"*. Copy *i* takes element *i* of the cluster, the rule the plugin
settled on, because hashing a seed collides.

## The copy is not one paragraph seven times

The brief writes a Copy and a Design direction for every send, and they differ.
`src/model/copy.ts` reads them rather than printing them: the direction is an
instruction to a copywriter — *"Lead summer apparel on sale up to 60% off"* —
and what comes out is the copy that instruction asks for, in the campaign's own
numbers.

```
E1  launch         EXTRA 20% OFF              marquee OCTOBER 20–26
E2  category       UP TO 60% OFF + EXTRA 20%  marquee UP TO 60% OFF      stacked
E3  brand          EXTRA 20% OFF              marquee EXTRA 20% OFF
E4  category       UP TO 60% OFF + EXTRA 20%  marquee UP TO 60% OFF      stacked
E5  curated        EXTRA 20% OFF              marquee TOP PICKS OF THE SUMMER
E6  ends-tomorrow  EXTRA 20% OFF              marquee ENDS TOMORROW
E7  ends-today     EXTRA 20% OFF              marquee ENDS TODAY
```

It also decides the **shape** of the offer. E2 and E4 say *"show the stack
visually so the extra 20% reads as sitting on top of the existing markdown
rather than replacing it"* — that is not a wording change, it is a different
lockup, so those two get the stacked ticket: the markdown large with the bundle
sitting on it. The panel shows what decided each one.

Type fits the copy rather than the copy fitting the type: the ticket's display
size falls as its longest line grows, and a longer body paragraph sets smaller
so the band keeps its shape.

## Editing

Edits are kept apart from the composed document, in `src/edit/store.ts`. Re-reading
the brief never discards the work, and every change can be shown, undone and
exported as a diff against what the brief asked for.

| | |
|---|---|
| **Open editor** | the panel is opened from the bar, not always on screen |
| **Edit text** | click any run and type — 135 of them |
| **Resize a run** | select it, then the Scale slider or the ±0.02 / ±0.1 steps |
| **Move text** | hold <kbd>Alt</kbd> and drag |
| **Replace a photograph** | pick from the 31 zones, or upload a file |
| **Crop** | drag the image; scroll to zoom |
| **Adjust** | brightness, contrast, saturation |

Alt-drag rather than plain drag, because a plain drag inside a contenteditable is
how you select text.

## Photographs and logos

`FIGMA_TOKEN=figd_... npm run photos` fetches all 31 catalogued photographs: it
resolves each zone's published component key through `/v1/components/:key`, then
renders them in one batched call. They are gitignored — run it once per clone.
Downscale afterwards (`sips -Z 1600`), or 31 of them come to 173MB.

The logos in `public/logos/` are the published marks, not type. Setting the
wordmark as type got the ampersand wrong — it is navy, not green — and lost the
rule and the Backcountry line. Green belongs to `Shop All` and nothing else.
Mountain Hardwear needs the hero-strip version (`290:6692`); the one at
`284:3667` is the dark mark and vanishes on a photograph.

A photograph that fails to load hides and shows a stand-in carrying its id and
surface — but the image stays mounted, so picking another from the panel is a
fresh attempt. Unmounting it meant anyone who opened the page before the fetch
had no image left to point anywhere, and the dropdown looked broken.

## Known gaps

- Quiet Sans and Sofia Pro are licensed faces. Without webfont files the stack
  falls back to Helvetica, so the type is right in scale and weight and wrong in
  face.
- Product recommendation tiles are placeholders. The brief says *"Merch to
  supply"* and no feed is wired.
- This renders for screen, not for an ESP. Email-safe HTML is tables and inline
  CSS; `react-email` or MJML is the next step if these are to ship as sends.
