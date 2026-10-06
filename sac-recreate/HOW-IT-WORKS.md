# How it works

## In one sentence

The plugin **reads a board, writes down everything it sees, builds a new board
from those notes, then reads the new board the same way and lists every place
the two sets of notes disagree.**

## Why it is built that way

The obvious way to copy a board is `node.clone()`. That proves nothing: a copy
succeeding says Figma can duplicate, not that we understand what the board is
made of.

So instead the plugin has to *write down* what it sees and rebuild from the
notes. If the notes are missing something, the rebuild comes out wrong, and we
learn exactly what we failed to notice. That is the whole point — the notes
(the "spec") are the thing being tested, not the drawing.

```
  original board
        │
        │  capture()        read every property into a plain object
        ▼
     spec  ──────────────┐
        │                │
        │  rebuild()     │  build a new board from the object
        ▼                │
   rebuilt board         │
        │                │
        │  capture()     │  read the NEW board exactly the same way
        ▼                │
     spec' ◄─────────────┘
        │
        │  compare()        list every disagreement
        ▼
     the report
```

The last step is what makes it honest. It never trusts that the rebuild worked
— it goes and reads the result.

## The three files

| File | Job | Think of it as |
|---|---|---|
| `src/spec.ts` | `capture()` reads a node into a plain object. `compare()` diffs two of them. | the notebook, and the proofreader |
| `src/rebuild.ts` | `rebuild()` turns that object back into Figma nodes. | the builder |
| `src/main.ts` | Scans the page, runs capture → rebuild → compare, reports. | the foreman |

`src/probe.ts` is not part of the plugin. It runs the same two modules outside
the UI so a fix can be checked before it ships.

### `spec.ts` — the notebook

`NodeSpec` is the list of things worth writing down about one node: its
transform, size, fills, strokes, corner radii, effects, vector geometry, and —
for text — the font, size, line height, letter spacing, case and colour of
**each run of characters separately**, because one text node can hold several.

**The spec is the ceiling on everything.** A property it does not record cannot
be rebuilt, and — more importantly — cannot be *noticed as missing*, because
`compare()` only looks at what `capture()` wrote down. Zero differences means
"identical in the properties we thought of", never "identical".

### `rebuild.ts` — the builder

Takes a `NodeSpec` and makes the node. Nothing is inferred, improved or
defaulted: every value written comes from the spec, and whatever the spec does
not carry is left at Figma's default and shows up in the report.

A few things it has to get right that are not obvious:

- **Groups are formed last.** A Figma group has no geometry of its own — it is
  sized by whatever is inside it — so the children are built first and grouped
  afterwards.
- **Position comes from a transform, not from x/y.** A node inside a rotated
  group carries that rotation in its own transform. Setting x/y and then
  rotating turns the node about *its* centre, not the group's, and lands it
  about its own height away.
- **Vectors are rebuilt from their network, not their path.** `vectorPaths` is
  a derived view: assign it back and Figma may split one path into two, the
  second filling nothing. That is how the R and the A fell out of
  MOUNTAIN HARD WEAR.
- **Text is sized in trimmed line boxes.** SAC type sets `leadingTrim:
  CAP_HEIGHT`. Without it a line is up to 2.5× too tall, and since a node is
  positioned by the top of that box, every line sits low by a different amount.

### `main.ts` — the foreman

Three messages from the panel:

- `scan` — lists every top-level node on the current page with its type, size
  and node count. It does not filter; the board is the board, notes and
  dividers included.
- `rebuild` — captures the chosen nodes, **loads every font they use before
  drawing anything**, makes a new page, rebuilds, re-captures, compares, and
  reports per frame.
- `focus` — jumps to a node.

The font load is deliberately before the page is created. Figma refuses to
write to a text node whose face has not been loaded *in that run*, however the
font is installed on the machine, so a missing face stops the run with nothing
drawn rather than halfway through.

---

## What it would take to rebuild all eight boards as-is

### It already works, with conditions

Run it in each board's own file, one at a time. There is no batch mode across
files and there cannot be a simple one, for two reasons:

1. **Images live in the file.** An image fill points at a hash that only
   resolves where the bitmap is. Rebuild in another file and every photograph
   comes back empty.
2. **Fonts live on the machine.** The boards are set in Quiet Sans and Sofia
   Pro. Quiet Sans is installed locally only — not even Figma's own servers
   have it — so the rebuild only works where you are.

So: open board, run plugin, read report. Eight times.

### Where it stands today

Measured on SC26_0021: **1,062 nodes, 77 differences, 31 of 43 frames exact.**
The paid-social tile renders indistinguishably from its original.

### What is still missing, in priority order

**1. One text node's line height.** `EXTRA 20% OFF` comes back at 1.2× the
captured percentage. Reproducing it in Inter did not fail, so the cause is not
yet known; it needs looking at on a machine with Quiet Sans. **Small, and it is
the only remaining difference that lands on something drawn.**

**2. Component instances — 30 on that board.** They are rebuilt as plain
frames. The picture is right; the link to the component is gone. Restoring them
means importing each by key and re-applying its overrides. **Medium.**

**3. Nothing else, if "as-is" means it looks right.**

### If "as-is" means an editable file rather than a picture

Then two more, and they are the bigger half:

| Missing | Nodes on SC26_0021 | Why it matters |
|---|---|---|
| `constraints` | **584 of 1,043** | the rebuild will not reflow when resized |
| auto-layout | 35 | rebuilt as fixed positions — identical to look at, different to edit |

Neither affects a single screenshot. Both decide whether the result is
something a designer can work in. **This is the decision to make before any
more work goes in:** a faithful picture, or a working file.

---

## Variations

Reproduction is the hard part; variation is the easy part *because* the
reproduction works. A variation is **the same spec with one named field
changed, rebuilt through the same builder**. The builder is unchanged, so a
variation can only differ from the reproduction where the change says it does.

Two are proposed per frame, both derived from the frame itself:

**Accent recoloured.** The colour covering most of the board is swapped for
another colour *the campaign already uses on its own artwork*. On SC26_0021's
hero that is `#F14222` → `#D79503`; on the paid tile, `#79AC41` → `#D79503`. No
palette is defined anywhere in this code — a palette written here would be a
design decision smuggled into a tool.

**Hard-edged.** Every corner rounded by 4px or more goes to zero. Colour, type
and layout untouched. Zero needs no source, so this removes a decision rather
than inventing one. Corners under 4px are left alone: those soften an edge
rather than state a radius.

Three rules keep it from becoming chaos:

1. **Nothing structural moves.** No node added, removed, re-parented or
   re-ordered. No geometry changes except where a knob says so.
2. **Every value comes from the board.**
3. **Every change is counted** — "11 paints recoloured", "22 corners squared" —
   so a frame that looks unchanged can be told from one where the knob found
   nothing to turn.

### Only colours you can actually see

A paint stack is painted bottom-up, so a solid with an opaque image above it in
the same stack is never seen. Photo rectangles on these boards carry exactly
that — `SOLID + IMAGE + IMAGE + IMAGE + IMAGE`, a placeholder under the
photograph. Counting it made a pale sand look like the dominant colour of a
hero at **51% of the frame**, and recolouring it produced a variation
pixel-identical to the reproduction. That is worse than no variation: it
reports a change nobody can see.

Hidden paints are now skipped when reading the palette *and* when recolouring,
so the count is honest, and each variation reports roughly what share of the
frame it changed.

The accent is also swapped **in type**, not only in fields. On these boards the
accent is often in the type — `CODE CHILLY20` is set in `#F14222` and nothing
else on that hero is. White on an orange plate is unaffected either way,
because white is not the colour being swapped.

### Contrast ranks the candidates, it does not just complain

The first version picked the gold of the paired marks and dropped white type
from 3.8:1 to 2.6:1 — a legible lockup made illegible and offered as a design
idea. Candidates are now ordered by what they do to the type sitting on that
colour.

A swap that still costs contrast is **offered with the cost stated**, not
withheld: SAC's own white-on-orange is 3.8:1, so a rule demanding more would
refuse the brand. The frame reports it both ways —

> `#F14222` recoloured to `#D79503` — both already on this board (2 and 4
> paints). Nothing else changes. **Type on it goes from 3.8:1 to 2.6:1.**

### Text placement — tried, withdrawn

A "composition mirrored" variation was built and removed. It failed in two
independent ways, either of which is fatal.

**The copy cannot be identified mechanically.** "Top-level children that contain
type" is the only definition available without making a judgement, and on
SC26_0060's hero it resolves to one group **1314px wide inside a 1440px frame**
— the group holds the photographs too. The mirror offset came out at 22px, so
the result was a nudge that detached the eyebrow from the lockup rather than a
reflection of anything.

**Panning a crop cannot make room for type.** On the 1x1 the copy moved 325px
and landed on a sunlit log and open sky, unreadable. The window moved; what is
*in* the photograph at the new position is whatever the photograph has there.
Choosing among crops of the same image cannot fix it, because the clear space
may simply not exist in that image.

#### What it would actually take

Three things, none of them small, and all three are needed together:

| | |
|---|---|
| **A definition of the lockup** | Measured from the boards — a naming convention, or a shape these campaigns consistently use — not inferred from "has words in it". |
| **A measurement of where a photograph is quiet** | Mean luminance and variance behind the candidate box. A region is usable for type only if it is both dark/light enough and even enough. This is measurable: export the frame, sample the pixels under each candidate position. |
| **A pool of images to choose from** | Because when the current photograph has no quiet region at the new position, the answer is a different photograph, not a different crop. `gallery.json` has a `copySafeAreas` field for exactly this and it is explicitly unreviewed on every image. |

Until those exist, moving type produces what it produced.

### Only colours you can actually see

A paint stack is painted bottom-up, so a solid with an opaque image above it in
the same stack is never seen. Photo rectangles on these boards carry exactly
that — `SOLID + IMAGE + IMAGE + IMAGE + IMAGE`, a placeholder under the
photograph. Counting it made a pale sand look like the dominant colour of a
hero at **51% of the frame**, and recolouring it produced a variation
pixel-identical to the reproduction. That is worse than no variation: it
reports a change nobody can see.

Hidden paints are now skipped when reading the palette *and* when recolouring,
so the count is honest, and each variation reports roughly what share of the
frame it changed.

The accent is also swapped **in type**, not only in fields. On these boards the
accent is often in the type — `CODE CHILLY20` is set in `#F14222` and nothing
else on that hero is. White on an orange plate is unaffected either way,
because white is not the colour being swapped.

### Contrast ranks the candidates, it does not just complain

The first version picked the gold of the paired marks and dropped white type
from 3.8:1 to 2.6:1 — a legible lockup made illegible and offered as a design
idea. Candidates are now ordered by what they do to the type sitting on that
colour.

A swap that still costs contrast is **offered with the cost stated**, not
withheld: SAC's own white-on-orange is 3.8:1, so a rule demanding more would
refuse the brand. The frame reports it both ways —

> `#F14222` recoloured to `#D79503` — both already on this board (2 and 4
> paints). Nothing else changes. **Type on it goes from 3.8:1 to 2.6:1.**

**Composition mirrored.** The copy reflects across the frame's centre line —
**and the imagery reflects with it.**

Text placement only means anything alongside the image it sits on. Move the
copy to the other side on its own and it lands on the subject, which is what
made the previous attempt unusable. So three things move together:

- the copy cluster moves as **one block**, by a single offset, so the lockup
  keeps its internal arrangement — reflecting each part separately would
  reverse their order and take the lockup apart;
- flush-left type becomes flush-right and vice versa, because type pushed to
  the opposite edge with its old alignment reads as a mistake. Centred type is
  left alone;
- every image element reflects, and a photograph already **filling** the frame
  cannot move, so its crop window pans to the mirrored position instead. The
  image is never flipped — reversing a photograph turns the people and any
  lettering in it around, which is a different and much worse change.

Measured on SC26_0021's hero: copy moves 444px left, 6 text blocks realign, the
frame's own crop window pans from 0.236 to 0 — the full room it has.

It is derived rather than invented: these boards put hero copy on both sides —
SC26_0021's sits right of centre at 0.66, SC26_0060's sits top-left — so the
mirror is a position the brand uses, just not the one this frame chose.

Two guards stop it where it would not work. The mirrored copy must stay inside
the frame, and it must not land on something it was clear of. Where the copy is
already centred the offset is under 8px and the variation is not offered at all
— which is why the square and story tiles get a colour variation and no mirror.

---

## Running it

Figma → Plugins → Development → Import plugin from manifest → `plugin/manifest.json`.
The built files are committed, so no build step is needed.

Open a board, select its page, run **SAC Recreate** → *Scan this page* →
*Rebuild selected*.

`npm run build` only after editing `src/`.
