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

As now: **accent recoloured** and **hard-edged**, each one named knob on a
proven rebuild.

Text placement is not a knob here. See below.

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
