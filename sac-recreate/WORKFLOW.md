# The workflow

Three stages. Each one works on its own and is useful before the next exists.

```
  A. REGISTER            B. GENERATE              C. VARY
  ───────────            ──────────               ───────
  8 boards, once         brief → artwork          2 alternatives per frame

  full spec ──┐                                   colour
  (per file)  │          brief ─┐                 corners
              ├─ role map ──────┼─→ frames        (text = pick another layout)
  role map ───┘          gallery┘
  (bundled)
```

---

## Stage A — Register the eight boards

Run the plugin in each board's own file. Two things come out, and they are
layered because they have opposite needs.

**The full spec** stays where it is — captured live, in the board's own file. It
is what rebuilds a board verbatim and it is already working (SC26_0021: 1,062
nodes, 77 differences, 31 of 43 frames exact). It cannot be bundled: the vector
networks alone would be tens of megabytes across eight boards, and image fills
reference hashes that only resolve in the file that holds the bitmap.

**The role map** is bundled into the plugin. It is small — a few hundred numbers
per board — and it is what generation reads:

| | |
|---|---|
| copy roles | rect, cap fraction, alignment, colour, font, per format |
| imagery | full-bleed or tiled, how many, where, and the crop window |
| palette | which colours, on what, how much of the frame |
| device | the signature marks and where they sit |

The full spec is the fidelity check; the role map is the thing a brief can
drive. Neither replaces the other.

---

## Stage B — Generate from a brief

```
brief ──→ campaign type, offer, code, dates, formats requested
            │
            ├─→ pick a registered layout        (by type, or chosen)
            │
            └─→ for each format: instantiate that layout's role map
                                 with the brief's copy
                                 and imagery from the gallery
```

A generated frame is a **registered layout filled with new content**. It is not
assembled from parts and it is not sampled from a space of options — which is
what produced boards nobody could explain.

---

## Stage C — Variations

Three, each one named knob on a proven rebuild:

**Accent recoloured** — the colour covering most of the board swapped for
another the campaign already uses.

**Hard-edged** — every corner rounded 4px or more taken to zero.

**Copy moved, photograph changed** — the two together, because neither works
alone. The photograph becomes one reviewed as able to carry type, and the copy
moves into its published copy zone. Offered only on a frame whose picture fills
it: swapping the photograph behind one tile of a collage changes a tile, not the
composition.

The panel chooses which **pursuit** the swap may draw from. Left on *any*, the
pool is all 31 and a sale with nothing to do with the sea can be handed a beach.
Set, the swap stays inside that cluster and a frame with nothing that fits is
left without the variation rather than given an unrelated picture — the same
rule the old gallery stated: *filter by the requested pursuit first, and report
nothing rather than substitute an unrelated one.*

| | |
|---|---|
| Hike 6 · Product & gear 6 · Water & swim 5 · Camp 4 | the working clusters |
| General 3 · Brand 2 · Climb 2 · Gallery 2 · Landscape 1 | thin; expect frames with no swap |

The cluster is read off the photograph's own id (`water-swim-04` → `water-swim`),
so there is no second list to keep in step.

---

# How text is approached

## Roles come from type size, not from names

Rank the text in a frame by font size and the roles fall out. Measured on both
boards, every format:

| Rank | SC26_0021 | SC26_0060 |
|---|---|---|
| 1 | `70 % OFF` / `75 % OFF` | `EXTRA 20% OFF` |
| 2 | `FLASH SALE` | `CODE CHILLY20` |
| 3 | `3 DAYS ONLY` | `Shop Now` |
| 4 | `UP TO` | `4 DAYS ONLY` |

Rank 1 is the offer on every frame of both. Names were the obvious alternative
and they do not work: SC26_0060 names its copy (`Eyebrow`, `Headline`,
`Subhead`, `CTA`) and **SC26_0021 names none of its 122 text nodes.**

## Position and scale come from the registered layout

Same role, same format, two shipped answers:

```
offer on a 1x1    SC26_0021  x=0.28 y=0.59      SC26_0060  x=0.04 y=0.30
offer on a hero   SC26_0021  x=0.42 y=0.46      SC26_0060  x=0.04 y=0.09
```

Offer scale is a property of the layout too, and it varies by format in a
readable way — SC26_0021 runs 0.21 → 0.17 → 0.14 → 0.10 of frame height as the
format narrows.

## Copy content comes from the brief; the block is the constraint

The registered block width and cap fraction are fixed. A longer offer wraps
inside that block rather than shrinking the type — the layout decides how big
the offer is, the brief decides what it says.

## Text placement is never moved on its own

This is the rule, and it is the lesson from the withdrawn mirror: copy moved
across a photograph that was not designed for it lands on the subject.

**A layout's copy position and its imagery treatment are one thing.** SC26_0021
is not "copy at x=0.42" — it is "full-bleed photograph, subject left, copy
right, offer at 0.21 of frame height". Those were designed together and they
travel together.

So text placement varies by **choosing a different registered layout**, and the
image relationship arrives with it. Nothing ever nudges type across a picture.

## The one open problem

A registered layout says "copy right, subject left". The gallery photograph
chosen for a generated frame may have its subject on the right. Then the copy
collides, exactly as before.

Two ways out, and they are not exclusive:

1. **Measure the photograph.** Mean luminance and variance behind the copy
   block. A region carries type only if it is both dark or light enough and
   even enough. Measurable: export the frame, sample the pixels under the block.
2. **Choose the crop to suit the layout.** Pan the window so the subject sits
   opposite the copy. This needs the subject's position, which is the same
   measurement.

`gallery.json` already has a `copySafeAreas` field for this and it is
`null` — explicitly unreviewed — on every one of the eight images. That field
being filled in, by measurement or by review, is what closes this.

**Until it is closed, generated imagery is the risk in the pipeline, not
generated copy.**

---

# Which photographs can carry copy

**Reviewed by eye, not measured.** 62 of 76 images rendered at hero crop and
judged. `data/image-copy-classification.json`.

| | |
|---|---|
| **31 carry copy** | one large even area — nearly always sky, snow, open water, or a flat man-made wall |
| **31 need a panel** | dense foliage, close-up product, a face filling the frame, detailed rock |
| 14 not reviewed | Figma's asset service throttled the imports and they would not render |

Where the copy goes, across the 31: **top 19, right 5, left 4, top-left 2, most
of the frame 1.** It is overwhelmingly the sky band.

The band is recorded against the **source image**, not per crop. A crop that
includes the band has it; one that cuts it out does not — a 9:16 story takes 37%
of the width and often loses a side band entirely.

### Why this is not measured

An automated version was built and thrown away. It marked a forest canopy as
clear space and outlined the lower three-quarters of a hero — trees, a Jeep and
a person — as the largest region that could carry type.

Two reasons, and the second is the one that matters. Sampling a 240px thumbnail
loses variance the full-size asset has: measured on one hero, σ fell from 0.282
to 0.241 and three cells flipped from busy to clear. But even at full 1440px the
forest cells read σ 0.04–0.12, well inside any sane threshold, because **dense
foliage is dark and statistically uniform** — and WCAG relative luminance
linearises sRGB, which crushes exactly the darks where that detail lives. The
measure cannot see what the eye sees.

Looking at 76 photographs takes an afternoon and is correct. A threshold that is
wrong on foliage is wrong on half this pool.


Run **Measure image safe space** in the plugin. It cuts every gallery
photograph to each asset format, samples the pixels, and marks what cannot
carry type.

**Cropping backwards.** The format decides the crop and the crop decides where
copy can go, so each photograph is measured **once per format**, not once. The
same 2400x1598 image gives six different windows:

| format | window of the source | aspect |
|