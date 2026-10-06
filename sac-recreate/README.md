# sac-recreate

One job: **rebuild a published SAC board, verbatim, with a plugin.**

> **New here? Read [HOW-IT-WORKS.md](HOW-IT-WORKS.md)** — what the plugin does in
> plain terms, and what it would take to rebuild all eight reference boards.
>
> **Where this is going: [WORKFLOW.md](WORKFLOW.md)** — register, generate, vary,
> and how text is handled.

Nothing here generates, varies, grounds or infers. If the rebuilt board is not
indistinguishable from the original, the method is wrong and everything built on
top of it would be wrong too.

## Why this is a fresh start

The previous approach rebuilt boards from `dissections.json` — an interpretation
that reduces a frame to a copy rectangle, a cap height, an alignment and a list
of element roles. Measured against the real board, that throws away almost
everything that makes it the design:

| SC26_0021 hero, as it really is | What the dissection kept |
|---|---|
| `70 % OFF` Quiet Sans ExtraBold 186.2px, line-height 180.7px, letter-spacing −3% (−14% on the space) | a copy rect and `capHeight: 0.253` |
| Paired gold `#D79503` marks flanking FLASH SALE, one rotated 180°, boolean unions | `device: "paired-marks"` |
| `3 DAYS ONLY` on a traced vector with **two** fills — `#F14222` plus a texture image — rotated −0.1° | one element, role `plate` |
| CTA in Sofia Pro Bold 54.4px on a 25.5-radius plate | `cta` |
| Two deliberately hidden variants (`UP TO` in cream, `Ends 2/2`) | nothing |

It also counted 130 "assets" on a board whose real deliverable artwork is about
eight frames; the rest are notes, dividers and section headings. Rebuilding all
130 is what produced a page of repeated backpacks and unreadable type.

## Method

1. **Capture** the real node tree of each deliverable frame into `spec/`.
   Geometry, fills, strokes, radii, rotation, vector paths, and text with
   per-segment font, size, line-height, letter-spacing, case and colour.
2. **Rebuild** from that spec with a plugin, in the source file, so image
   hashes resolve and the local fonts are present.
3. **Compare** the rebuild against the original, frame by frame.

Rebuilding in the source file is deliberate. An image paint references a hash
that only resolves where the bitmap lives, and the SAC faces are installed
locally — so the one place a verbatim rebuild is possible is the file the board
is already in.

`node.clone()` would be a copy, not a rebuild, and would prove nothing about
whether a plugin can construct the board. The spec is the contract: if it is
missing something, the rebuild shows it.

## Running it

Figma → Plugins → Development → **Import plugin from manifest…** → pick
`plugin/manifest.json`. That is all; the plugin is already built and
`dist/code.js` is committed alongside the source so it can be imported without
a toolchain.

Open the board, select its page, run **SAC Recreate** → *Scan this page* →
*Rebuild selected*. It reports, per frame, every property the rebuild did not
reproduce.

`npm run build` is only needed after editing `src/`.

## Adopting from the old codebase

Only where it cannot change the outcome. The old renderer's layout decisions,
grounding, variation, archetypes and seeded tables are all excluded by
definition — they exist to produce something *other* than the original.

## Verification so far

Run against the real SC26_0021 hero (`43:394`) through the Plugin API, using the
hero's own values:

| Primitive | Result |
|---|---|
| Image `CROP` paint | hash matches, `imageTransform` preserved exactly |
| Vector path + 180° rotation, AABB corrected | wanted 701.187/336.073, got 701.186/336.073 |
| `figma.union` of two vectors, then filled | wanted 31.228×69, got 31.228×68.999 at 691/307.001 |
| Two fills on one vector (solid + image at 22% SCREEN) | both preserved, path intact |

**Text is not verified here.** The MCP runner has 1,949 font families and not
Quiet Sans, so the probe stopped at the font gate — which is the correct
behaviour and is now proven: nothing was drawn. The board is set in Quiet Sans
ExtraBold / Regular and Sofia Pro Bold / Medium, so the text path can only be
exercised where those are installed.

## Status

Excluding the badging mockups, which are device screenshots rather than
campaign artwork: **23 of 33 nodes rebuild with zero differences**, including
both site heroes.

Classified across the paid-social tile, the email hero and Email 1, only **7
differences fall on a drawn mark**. The rest are:

| | count | what it is |
|---|---|---|
| `GROUP` transform/size | 96 | derived from children, not drawn. The leaves inside are correct to 0.005px. |
| `BOOLEAN_OPERATION` transform/size | 42 | same — the rendered shape comes from its children |
| `INSTANCE` → `FRAME` | 16 | rebuilt as frames; the published component is not recreated |
| `TEXT` line height | 7 | one node, open — see below |

The paid-social tile renders indistinguishably from its original.

### What "it can recreate what it sees" does and does not mean

Measured on SC26_0021 (1,043 nodes): **77 differences, 31 of 43 frames at zero.**

The claim is true in a precise sense and false in three specific ones, and the
difference matters.

**True:** it reproduces the *appearance* of a static node tree, in the file the
original lives in, and reports where it failed. Geometry, transform, fills,
strokes, radii, effects, opacity, vector networks and per-segment text styling
all round-trip.

**False, and worth knowing:**

| Not captured | Nodes carrying it | Consequence |
|---|---|---|
| `constraints` | **584 of 1,043** | the rebuild will not reflow when resized |
| auto-layout | 35 | rebuilt as absolutely-positioned children; looks identical, behaves differently |
| component instances | 30 | rebuilt as frames, detached from their components |
| `exportSettings` | 21 | export presets lost |
| fill styles, hyperlinks | 8 | the colour is right; the binding is gone |

So the output is a **picture of the board, not a working copy of it.** It is the
right thing for answering "can the plugin put back what it measured". It is not
a file anyone should edit and ship.

**And the limit that matters most:** the comparison can only see what the spec
captures. A property the spec ignores is invisible to the rebuild *and* to the
check, so "0 differences" means "identical in the properties I thought to
record" — never "identical". That is why the spec, not the renderer, is the
thing to grow when something looks wrong and the diff says it is fine.

### Open

One text node, `EXTRA 20% OFF`, carries a PERCENT line height that comes back
at 1.2x — 68.57% rebuilt as 82.284% — and its width with it. Reordering the
trim against the range styling changed nothing when the case was reproduced in
Inter, so the cause is not yet known. It is set in Quiet Sans, which no host
available for testing here can load, so this one needs diagnosing on a machine
that has the font.
