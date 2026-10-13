# SAC Email Studio

An editable campaign asset studio. Three Figma-linked templates compose email,
social and site deliverables from a brief; the brief and manual plan determine
how many assets exist. Images, product shots, marks and logos can be replaced
from the media library without flattening the layouts.

```bash
npm install
npm run dev            # studio on :5178, AI connector on :5179
FIGMA_TOKEN=figd_... npm run photos   # pull the 31 catalogued photographs
```

`npm run dev` starts both halves. To run them apart: `npm run app` and `npm run ai`.

Template sources, fallbacks and the add-template workflow are documented in
[`docs/templates.md`](docs/templates.md). Run `npm run check` before shipping.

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

The original design-system references, both in `ioB3sP8LwBiTUPQN7jlF81`:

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

## Claude, in the studio

Two jobs that code is bad at, behind two buttons in the **Claude** tab of the
side panel. Neither asks for an API key — `claude -p` uses the Claude Code
login already on the machine.

### Reading the brief

**Claude is the parser.** `New campaign` reads the brief with Claude before it
builds anything; the pattern parser runs alongside as validator and fallback.
The reading is saved on the sheet, so changing template does not pay for it
again.

They lead on different things, by what each is actually good at:

| Claude leads | the parser leads |
|---|---|
| sale name, categories, concepts, phases, headline offer, imagery | percent, promo code, dates, campaign type |
| how many sends there are and what each one is *for* | the section stack inside an email |

Prose on the left, shapes that can be checked on the right. Where only one of
them found something, that one is used; where they disagree, the panel shows
it and neither is overruled quietly.

Per-send copy comes from Claude's read of the direction — the angle, what to
lead on, the markdown being led on, whether the extra stacks on top of it —
rather than from matching keywords against the `Design:` line. The model is
trusted to read intent; the numbers stay the brief's own, so it cannot invent
an offer.

#### Why, concretely

A real brief listed seven categories like this:

```
CPLP Text Links:
Men's Tops
(all activewear, hoodies, shirts, t-shirts, etc.)
Men's Jackets
(all jackets: rain, wind, technical, snow)
```

The pattern parser returned **none** — not wrongly, blankly — and the campaign
came out as 18 assets with no tiles and nothing to say why. Two bugs were
behind it, both fixed: the list pattern capped a line at 40 characters, so one
bracketed qualifier ended the run below its two-line minimum; and the New
dialog was a `<textarea>`, which throws away the bold labels this parser reads
in preference to any pattern.

With the cap raised the parser finds **three** of the seven, and then stops
again — the next qualifier contains a colon, which the pattern also excludes.
That is left alone on purpose. Every fix to the regex reveals the next thing it
cannot handle, which is the argument for the model doing the reading.

Claude reads all seven, in 17 seconds. 24 assets, seven tiles.

**Nothing is silent.** The panel says what was read, and a count of nought is
shown in red rather than hidden:

```
read by Claude, checked against the parser
no email sends named in the brief
7 category tiles
no social concepts named in the brief
2 phases
```

That brief genuinely names no sends — it asks for Email as a channel without
enumerating them — so one hero and one body is the right answer. The old
failure was not the zero, it was saying nothing about it.

On a brief the parser does handle, the two readings are compared directly:
20 checks, 14 agree, 6 worth a look.

| | parser | | Claude |
|---|---|---|---|
| sale name | END-OF-SEASON BLOWOUT | ≠ | BUNDLE & SAVE |
| phases | Launch, Ends Tomorrow, Ends Today | ≠ | Launch, Ends Today |
| headline offer | EXTRA 20% OFF | ≠ | Buy 3+, Save an Extra 20% |
| E6 imagery | — | + | hike |

The first row is not a bug in either. The brief's Key Messages list
*End-of-Season Summer Blowout* and its title line says *SAC Bundle & Save* —
one is the lockup on the artwork, the other is what the campaign is called. The
second row is a parser bug worth having found: Site Assets Requested lists two
phases, and reading a third out of E6's label builds every site asset three
times instead of twice.

### Looking at the result

Chrome renders the asset off the studio's own `?shot=<assetId>&s=<campaign>`
view and Claude is given the PNG. Same CSS, same masks, same webfonts — the
judge sees the deliverable, not a second drawing of it.

**Exporting and reviewing are one act**, because the PNG the judge opens *is*
the export. A verdict is never about a render nobody else can see, and there
is no second rendering path to keep honest. PNGs land in
`data/exports/<campaign>/` where you can open them, attach them to a ticket or
hand them to the Figma plugin.

Scope is a dropdown: **this asset**, **this tab**, or **the whole campaign**.
Three run at a time and each reports as it lands, so a 41-asset pass shows its
work instead of going quiet. **Export only** skips the model call — about a
second an asset, which is what you want when you just need the files.

Scope matters more than it looks. One asset answers *is this right*; a whole
tab answers *do these seven read as one campaign*, which is the question a
reviewer actually asks and the one nothing here could answer before.

On the E1 hero it returned `fix` and six issues, including one nobody had
noticed:

> The frame is landscape, about 1.45:1, but the spec is a 1200×1510 portrait
> hero. At the specified size the composition would be cropped or letterboxed.

It is right, and exporting all 41 showed it is not alone:

| format | spec says | actually draws |
|---|---|---|
| `email-hero` | 1200×1510 | 1200×826 |
| `email-body` | 1199×2187 | up to 1199×4865 |

The PNGs are correct — the page is measured, not trusted — but **the sheet's
`size` is wrong for both**, and that is the number a Figma frame would be
built from.

### The rules

[`server/rules.md`](server/rules.md) holds them — numbered, read on every
request, so an edit takes effect on the next review without a restart. The
review and the fix read the same file, so what gets judged is what gets fixed,
and adding a rule does not mean remembering to add it twice.

| | |
|---|---|
| 1 | Nothing collides |
| 2 | Rule of thirds |
| 3 | Copy relates to the subject |
| 4 | Nothing important is cropped |
| 5 | Contrast |
| 6 | Type and graphic size |
| 7 | The photograph is framed, not just placed |
| 8 | Protected copy |

Rule 3 is the one that separates a composition from a collage: subject left →
copy right, subject centred → copy top or bottom, never within 40px of a face,
and where the copy cannot move far enough, move the photograph instead.

**Thirds is arithmetic, not an opinion.** The server computes the third lines
and every element's distance from them, and hands that over as fact rather
than letting a model estimate from pixels:

```
The frame is 1200x826. Its third lines are vertical at x=400 and x=800 …
- E2/header/ticket (block) x318 y196, 640x363 · 23% of the frame
  · centre 638,378 is 162px from the x⅔ line and 38px from the middle
```

### Where type can sit

`zones.json` carries a hand-reviewed clear band for all 31 photographs — a
normalised rect on the source image with a note saying what the surface is. It
had been in the repo the whole time and nothing read it: the `Zone` type did
not declare `rect`, and the composer placed copy at a fixed 5% from the left
whatever was behind it. That is why a review of nearly every hero came back
failing the rule about copy relating to its subject.

The file is explicit that **the rect is on the source image**, so a crop that
cuts the band out does not have it. [`model/safe.ts`](src/model/safe.ts)
therefore reads a band as a *side* rather than as coordinates: which third is
clear survives an ordinary cover-crop, a pixel rect does not. Across the 31
that gives 7 left, 5 right and 19 centre — mostly full-width sky, which is
honest for outdoor photography.

It is used in three places. The composer puts copy on the clear side when the
ground is a photograph. The judge is told the band as fact, so rule 3 is
checked rather than estimated. The fixer gets the same, so a proposed move has
somewhere correct to move to.

**The email ticket, measured.** It was 640 wide at a fixed `left: 318`, which
put its centre 38px from the middle of the frame and ran it past both third
lines — so every send in a seven-send campaign failed the thirds rule and the
copy-to-subject rule in the same place. One template problem wearing seven
faces.

| | before | after |
|---|---|---|
| width | 640 (53% of the frame) | 520 (43%) |
| centre | x638, 38px from the middle | **x400, on the x⅓ line** |
| height | 363 | 232 |
| `UP TO 60% OFF` | 94px, wrapped, `OFF` stranded | 58px, one line |

Which third it sits on comes from the photograph's own band. All seven sends
now place on a third with the offer on one line.

Three things had to be fixed to get there, and each was hiding the next:

- **`fit` sized type without knowing its container** — a character count
  against a constant. That is what stranded `OFF`, and it means narrowing the
  ticket first would have made the wrap worse. It solves for the width
  available now. The same bug then surfaced in the foot row, where `SHOP NOW >`
  ran past the orange and read `SHOP NO`.
- **The marquee started 40px off the left edge**, cutting its first word
  mid-letter — `UP TO 60% OFF` arriving as `P TO 60% OFF`. Every review of
  every send read that as a mistake rather than a device, and they were right.
  It starts flush; it still runs off the right, which reads as continuing.
- **The marquee out-sized the offer**, so the band out-ranked the thing being
  sold.

Two of my own errors came out of the same work. The band was being published
for assets whose copy is not on a photograph at all — a collage hero sets its
type on cream — which was describing a different asset. And rule 3 fired on
paid social, whose copy sits on a solid dark panel beside a photo window:
nothing competes for those pixels, so there is nothing to be opposite of. The
rule says so now, because left alone it would have cost a fix cycle on every
social asset forever.

### Fast by shape, not by a smaller model

The first version of this answered all eight rules in prose. It was genuinely
good — it found five real failures with coordinates — and it took **199
seconds for one asset**, which is three quarters of an hour for a campaign, so
it is not a thing anyone runs.

Measured on one email hero, same rules, same picture:

| answer | model | image | wall | quality |
|---|---|---|---|---|
| prose | default | 860KB png | 199s | excellent |
| classifier | Haiku | 860KB png | 56s | poor, self-contradictory |
| classifier | Haiku | 84KB jpeg | 119s | poor |
| classifier | default | 860KB png | 46s | accurate |
| **classifier** | **default** | **84KB jpeg** | **36s** | **accurate** |

**The small model was slower and worse.** What bought the time was the shape
of the answer, not the size of the brain: five short tuples instead of eight
paragraphs. `SAC_QUICK_MODEL` is left as an override for when the models
change, but nothing uses it.

The reduced image is a second capture Chrome takes while it is already on the
page, so there is no image tool to install and the export stays a full-size
PNG. It matters because the picture is re-sent on every turn.

Asking for a pass/fail per rule *and* a list of issues produced `FFFFFFFF`
beside five issues naming five rules — two answers to one question,
disagreeing. A rule now fails if and only if an issue cites it.

A whole tab of seven email heroes reviews in **73 seconds**, four at a time.
The thorough pass is still there as **Look closer at this one**, for the asset
worth arguing about.

### And fixing it

A review is only half of it. Every judged row offers **What can Claude fix
here?**, and a fix is a patch to the same `Edits` a person makes by hand — the
same move, resize and retype the panel offers. So it persists, renders, resets
and re-exports with everything else, and needs no machinery of its own.

For that, Claude has to name things rather than point at pixels. Every
editable element carries `data-id`, and the inventory is read off the same
paint the photograph comes from, so an id and a box describe exactly what is
in the PNG:

```
picture  E2/header/photo    x0 y0 1200x826
block    E2/header/ticket   x318 y196 640x363
text     E2/header/offer    x359 y286 558x198  94px  "UP TO 60% OFF"  inside E2/header/ticket
text     E2/header/more     x1049 y725 87x30   28px  "& More"
```

**The honest half is `cannotFix`.** Given five review notes on the E2 hero it
proposed two changes and listed five as needing a design change — *"a dark
gradient scrim about 180px tall across the bottom band"*, *"the ticker made
editable"*. A scrim is a change to the template, not an edit, and a fix that
silently drops most of itself is worse than no fix. It also corrected the
review: *"'& More' was flagged as about 8-10px. It is already 28px at 1200
wide… its legibility problem is the missing scrim behind it."*

Nothing is applied without being seen. The proposal lists each change in words
with its reason, `Apply` is a separate press, and `Reset this` takes any one of
them back.

Measured on the E2 hero, before and after applying:

| | before | after |
|---|---|---|
| `E2/header/ticket` x | 318 | 248 |
| `E2/header/more` type | 28px | 42px |

**`inside` is load-bearing.** The first run proposed moving the ticket *and*
its four text runs 50px left. Those runs are nested in the ticket and both
apply their own `translate`, so the children would have moved 100px. The
inventory names the parent and the prompt says children follow it; five
operations became two. Two guards back it up: an id not on the asset is
dropped before it reaches the studio, and a size is clamped to the same 0.4–2.5
the panel's own slider allows, so a fix can never do something the designer
could not have done.

Offers, prices, discounts and promo codes are never retyped — they are legally
checked copy. Moving and resizing them is allowed. Asked about a bad line break
in the headline it said so itself: *"the offer is legally checked copy, so it
shouldn't be retyped here."*

### The page says when it is worth photographing

Chrome waits on `document.fonts.ready` and `img.decode()`, and that was not
enough once campaigns loaded over HTTP: a shot view still fetching its
campaign has no fonts pending and no images pending, so every signal read
*settled* and the judge was handed a screenshot of the word `opening…` — then
duly reported that the hero had no photograph, no headline and poor contrast.
The page now sets `data-shot` when it has actually painted, and refuses the
shot outright when it cannot render, because a verdict on an error message is
worse than no verdict.

### How it is wired

```
server/claude.ts    spawn `claude -p`, prompt on stdin, JSON out
server/shot.ts      Chrome over DevTools -> PNG
server/prompts.ts   the two prompts
server/index.ts     node:http, no dependencies
src/ai/reconcile.ts the model's reading vs the parser's
```

The server runs the model and hands back what it said; it decides nothing. The
reconciliation happens in the app, next to the parser that disagrees — putting
it in the server would mean a second copy of the parser, the sheet and the
renderer, which is the mistake this repo has already paid for once.

Tools are granted per call and the grant is the whole security story. The brief
reader gets `--allowed-tools ""` and so cannot touch the machine at all, which
matters because a brief is untrusted text. The judge gets `Read` and can open
the one PNG it was handed.

Chrome is driven over DevTools rather than with `--screenshot`, which never
returns against a dev server: the HMR socket stays open and Chrome waits for a
network idle that never comes. Driving it also lets the shutter wait on
`document.fonts.ready` and `img.decode()` specifically, so the judge is never
shown a half-loaded page and never reports contrast problems nobody has.

## Taking it to Figma

**The studio does not write a Figma file.** It says what each asset is — a
frame this size, a photograph here, a rounded orange rectangle tilted two
degrees there, this string in Quiet Sans 800 at 58px at these coordinates —
and Claude builds that with Figma's own tools. What comes out is a native
frame: text that can be retyped, rectangles that can be recoloured, a real
mask where there is a mask.

That shape is borrowed from `Social_Static`'s `illustrator_brief`, which hands
Illustrator an artboard spec and a locked reference image rather than trying to
produce an `.ai` file.

**Download assets for Figma** creates one self-contained `.figma.json` file.
The file contains one frame per asset currently on the campaign sheet, plus
only the media those frames use. It does not create an export folder.

The optional **Export review folder (SVG + PNG)** writes:

```
<campaign>.figma.json   THE ONE TO USE — the whole campaign, for the plugin
reference/              what each frame should look like, as PNG
editable/               the same assets as SVG, for dragging in without it
media/                  only referenced photos, reference art, graphics and logos
figma-brief.json        the same layers as plain JSON
manifest.json           file -> exact assetId, format, label, rendered size
HOW TO USE.txt
```

The `.figma.json` in that folder is identical in purpose to the single-file
download; the SVGs, PNGs and manifest are review/support files, not additional
Figma frames. The plugin refuses a file with missing media or missing font
faces instead of silently substituting grey boxes or off-brand type.

A layer in the brief:

```json
{"n":7,"name":"block","type":"rect","fill":"#F14222",
 "radius":26,"rotation":-2.2,"x":134.8,"y":122.1,"width":530.3,"height":298.5}
{"n":8,"name":"header/lead","type":"text","text":"EXTRA","font":"Quiet Sans",
 "weight":800,"size":104,"lineHeight":98,"letterSpacing":-2,
 "colour":"#FFFFFF","align":"left","x":176,"y":153.6,"width":443.4,"height":114.6}
```

Back-to-front ordered, with `fontsNeeded` at the top and the reference PNG
named per frame so Claude can check what it built and fix what differs.

The brief says what it **cannot** carry rather than pretending to be complete:
the punched hole in the offer tag is a mask and the scrims over photographs are
gradients, and it asks for those to be added in Figma where the reference shows
them.

### The quick way, without Claude

Unzip first — Figma cannot read an archive. Then open `editable`, select the
files inside and drag those. Dragging the *folder* does nothing: Figma takes
files.

The SVGs import as layers and the type stays type, but it is an import rather
than something built. Masks flatten, so the brush mark behind an eyebrow
arrives as a plain rectangle and the punched hole in the offer tag as a solid
corner.

**The fonts must be installed** under the names in `fontsNeeded`. This is not a
cosmetic point: Figma substitutes a font it does not have and then squeezes the
text to keep the original advance width, so missing fonts show up as type that
looks skewed rather than as type in the wrong face.

A PNG from `reference` drags in too and is a flat picture — fine for showing
someone, useless for editing.

#### Cover is computed, not requested

`preserveAspectRatio="xMidYMid slice"` is the correct way to write
`object-fit: cover`, and **Figma ignores it** — it stretches the image to
whatever width and height the tag gives, so every photograph arrived skewed to
its frame.

Both routes now work the crop out and state it. The image is emitted at its
true aspect and clipped to the visible box, so there is nothing left to
stretch: a 3:2 photograph in a 1080×1920 story is drawn 2692×1920 at x−806 and
clipped. The brief gives the same as a `draw` rectangle beside the box, because
`"fit": "cover"` leaves the crop to be rediscovered and whoever rediscovers it
gets a different answer.

### One way

Changes made in Figma stay in Figma. Exporting again overwrites the files and
picks nothing up from the board. The bundle says so itself rather than relying
on whoever forwards it.

22 assets in about 25 seconds, four browsers at a time.

### What the renderer had to learn to do this

Three things were wrong the first time and each hid the next.

Every text element emitted a rectangle underneath itself, so a headline was two
layers. The marquee's repeats were listed as layers to build, including one at
`x1455` on a 1200-wide frame. And the brief named images by their web path —
`/photos/hike-07.jpg` — which does not exist in the folder, while the logos
were not copied at all: a brief that read as complete and pointed at nothing.

The export now fails loudly if a layer names a file it cannot bundle, rather
than shipping a brief that breaks on the first image.

## Campaigns

A campaign is a file in `data/sessions/`, and it is the sheet: the brief text,
the template, every asset's copy and photograph, and the designer's edits on
top. There is no separate session format to keep in step, and a file that lands
there can be read by the PNG exporter and the Figma plugin without translation.
Plain JSON in a visible folder on purpose — one can be copied, diffed, mailed
to someone or dropped in git.

**There is no Save button.** Every change is written a beat after it stops
changing, because the thing being fixed is work disappearing on a reload, and a
Save button only fixes that for people who remember to press it. The badge in
the toolbar says where it stands, and says *not saved — is the connector
running?* rather than lying when the write fails.

- **New** takes a brief and a template. That is the whole of a campaign: the
  brief decides the content and the count, the template decides the look.
- **Open** lists what is on disk, newest first.
- Opening the studio reopens the campaign you were last in. The first time,
  the bundled brief becomes the first campaign rather than being something you
  work in and then lose.

The judge is pointed at the session, so what it photographs carries your edits.
Rename a headline and it judges the headline you wrote, not the one the brief
asked for.

### Two sends numbered the same

A real brief in this repo numbers two different sends `E3` — *10/4 Ends Tmr*
and *10/5 Ends Tdy*. Asset ids are derived from the scope, so that typo lands
two deliverables on one id, which React drops one of and which would put two
Figma frames on the same stamp. The ids are kept apart and the card says why,
rather than one of the two quietly disappearing.

## Known gaps

- Quiet Sans and Sofia Pro are licensed faces. Without webfont files the stack
  falls back to Helvetica, so the type is right in scale and weight and wrong in
  face.
- Product recommendation tiles are placeholders. The brief says *"Merch to
  supply"* and no feed is wired.
- This renders for screen, not for an ESP. Email-safe HTML is tables and inline
  CSS; `react-email` or MJML is the next step if these are to ship as sends.
- `email-hero` and `email-body` carry measured sizes that do not match what
  they draw (see the table above). The exports are right; the sheet's `size`
  is not, and a Figma frame built from it would be the wrong shape. Found by
  the judge, confirmed across all 41; not yet fixed.
- `bar`, `badge`, `strip` and `hero-mobile` are still on the placeholder `BAR`
  outlook. `pdp-badging-mock` exports as a squashed `EXTRA20%OFF` on white,
  which is what that placeholder looks like at full size.
- One asset in 41 stalled while three browsers ran at once — the smallest,
  375×83, which renders in a second on its own. There is a 30s deadline and
  one retry; without the deadline it hung the whole export indefinitely.
- A judgement and a brief reconciliation are not kept. The edits are; those
  two are re-run on demand.
- No undo. Edits accumulate and `Reset this` / `Reset all` are the only way
  back — including for an applied fix.
- A fix can only move, resize and retype. Most review notes ask for a scrim, a
  recolour or a crop, and those land in `cannotFix` for a person to do.
- Campaigns are local files, so two people cannot work on one. That is the
  same trade the Figma export makes — Figma is the collaboration layer, the
  studio is single-player.
