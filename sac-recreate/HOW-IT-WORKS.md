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

## Running it

Figma → Plugins → Development → Import plugin from manifest → `plugin/manifest.json`.
The built files are committed, so no build step is needed.

Open a board, select its page, run **SAC Recreate** → *Scan this page* →
*Rebuild selected*.

`npm run build` only after editing `src/`.
