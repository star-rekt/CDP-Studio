# Notes toward a SAC campaign UI skill

Working notes from composing a full CHILLY20 campaign in Figma through the MCP server. These
are the things that had to be learned by failing at them; a skill should encode them so the
next run does not repeat the failures.

## What the host can and cannot do

Quiet Sans is not installed on the MCP render host (9,023 faces available, none of them Quiet
Sans; Sofia Pro is present). Consequences, all verified:

- `characters` cannot be written, on new or existing nodes.
- `textAutoResize`, `fontSize`, `fontName`, `lineHeight` cannot be set — they all throw
  "Cannot write to node with unloaded font".
- `rescale()` on a text node **does** work and changes the rendered size. This is the only way
  to set type.
- `clone()`, reparenting, `fills`, `x`/`y`, `rotation`, `opacity` and `resize()` all work.
- `setProperties({Tone: ...})` works, **but swapping a variant resets text overrides**, and the
  overrides cannot be restored without the font. Avoid variant swaps on text-bearing components.

So: never author text. Harvest already-typeset nodes from an existing generated campaign, clone
them, and scale them. Build a bank of `{string -> node id}` once per session.

## Measuring type

Use `absoluteRenderBounds`, not `absoluteBoundingBox` or `height`. Render bounds give the ink
box; the bounding box includes line-height padding, which differs per style and will misalign
words set at the same size. Baselines are matched by aligning the ink bottom of words that have
no descenders.

`absoluteRenderBounds` returns **null when a node is clipped out of its frame**. A freshly
cloned node keeps its source coordinates and will usually land outside. Compose with
`clipsContent = false` and turn clipping on for every frame as the last step.

## Composition

Follow `design-system/exploration/composition-grammar.json`. The short version:

- Set the offer as one flush block at the cap height the grammar gives for that surface. Do not
  place the `Promo/Message` lockup and move it around — it fixes the offer at roughly a tenth of
  the frame width and no arrangement of it reaches published quality.
- Put urgency copy inside a torn badge or ribbon. Do not place a graphic next to copy.
- Spend the accent colour at most twice, and drop it from the CTA when a graphic has taken it.
- Crop so the subject sits opposite the type mass. There are no subject boxes yet, so bias the
  crop window away from the type side and check the render.
- Optically centre the copy stack in its field. Anchoring to a fixed top offset leaves dead
  space at the bottom of every short format; this was wrong in six frames on the first pass.
- Paid social carries no CTA.

## Working loop

Compose, screenshot, diagnose, fix, screenshot again. Every defect in this build — accent
crossing the support line, an oversized badge, copy stacks riding high, a garbled coordinate
expression putting a line off-canvas — was found by looking at the render, not by reasoning
about the script. Budget for at least one correction pass per archetype.

Return node ids from every write so the correction pass can address frames directly.

## Known placeholders in the current build

Urgency reads "LIMITED TIME" on every phase because the other strings do not exist as typeset
nodes. Brand tiles carry blank plates instead of logos. Product recommendation imagery is
gallery photography, not SKUs.

## Crop pan range (learned the hard way, twice)

Setting a focal point frequently appears to do nothing. The reason is arithmetic, not the API:
the crop window width is `sw = min(1, ratio) / zoom` and the pan range available is `1 - sw`. A
3:2 photograph in a 1.565:1 hero at zoom 1 gives `sw = 0.952`, so the whole pan range is 0.048
— under 5% of the frame. Buy range with zoom before trying to place a subject:
`requiredZoom = min(1, ratio) / (1 - desiredPanRange)`.

## Gradient scrims

Span the scrim across the whole frame. A partial rectangle shows its own edge as a hard vertical
seam even when the gradient itself is correct, and that seam is easy to miss at thumbnail size.
Ramp over at least half the width.

## The offer lockup

Do not place `Promo/Message` and scale it. Clone the individual words from the parts frame and
assemble them with the ratios in `composition-grammar.json` under `offerLockup`. Variant A is the
default: prefix rotated 90 degrees at 0.97 of the numeral cap height, unit 0.605, suffix 0.296,
code 0.155 sitting on an image plate 1.19x its width and 2.05x its height.

Grain on the offer words is an IMAGE paint over the solid, not instead of it. The design system's
Grunge texture is dark, so it needs MULTIPLY at roughly 0.17 opacity; at 0.5 it turns white type
grey.

## Two audit traps that hid real defects

**Clipping hides overflow from the check.** Once `clipsContent` is true, `absoluteRenderBounds`
returns the *clipped* box, so an element hanging off the canvas reports as perfectly inside. An
overflow audit run against clipped frames will always pass. Turn clipping off, audit, then turn
it back on.

**Bounding box is not ink.** A text node's `absoluteBoundingBox` is its text frame, which is
routinely several times wider than the glyphs. Aligning or measuring with it produces offsets
that are wildly wrong — one correction pass shifted blocks by 700-1000px because of this. Use
`absoluteRenderBounds` for anything positional, and only with clipping off.

**Being inside the frame is not the same as being in the right place.** A block can clear every
frame edge and still sit on top of the photography. Audit copy against the art rectangles too,
and move the block into the free column. Exempt full-bleed art and scrims, which are meant to
sit behind type.

## Where the rotated prefix puts the block origin

`lockupA` places the numeral at the x it is given, and the rotated prefix then extends *left* of
that. So the x passed in is not the block's left edge. Either pass the numeral x already offset
by the prefix thickness plus gap, or place first and re-align the whole group to the margin
afterwards. Getting this wrong pushed several blocks off the left edge.
