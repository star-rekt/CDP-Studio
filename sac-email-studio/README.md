# SAC Email Studio

Seven email headers and seven email bodies, composed from the campaign brief and
grounded in the published design system. A React experiment answering one
question: **does code beat the Figma plugin for email, where the deliverable is
already code?**

```bash
npm install
npm run dev            # studio on :5178, AI connector on :5179
FIGMA_TOKEN=figd_... npm run photos   # pull the 31 catalogued photographs
```

`npm run dev` starts both halves. To run them apart: `npm run app` and `npm run ai`.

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

## Claude, in the studio

Two jobs that code is bad at, behind two buttons in the **Claude** tab of the
side panel. Neither asks for an API key — `claude -p` uses the Claude Code
login already on the machine.

### Reading the brief

`brief.ts` is 605 lines of pattern matching and it is exact on anything with a
shape: E-numbers, percentages, a code, a date range. It is guessing at
everything else, and a send's `Design:` line — the sentence that actually says
what the email should be — gets matched against a handful of keywords and
otherwise ignored.

So both read it, and **the studio shows where they disagree rather than picking
a winner**. On the Bundle & Save brief: 20 checks, 14 agree, 6 worth a look.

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

Chrome renders the asset off the studio's own `?shot=<assetId>` view and Claude
is given the PNG. Same CSS, same masks, same webfonts — the judge sees the
deliverable, not a second drawing of it. About 1.3s to shoot, 30s to judge.

On the E1 hero it returned `fix` and six issues, including one nobody had
noticed:

> The frame is landscape, about 1.45:1, but the spec is a 1200×1510 portrait
> hero. At the specified size the composition would be cropped or letterboxed.

It is right — `email-hero` is measured at 1200×1510 and draws at 1200×826.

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
- `email-hero` is measured at 1200×1510 and draws at 1200×826. The sheet's size
  is wrong for it, so a PNG export or a Figma frame built from that number will
  be the wrong shape. Found by the judge; not yet fixed.
- A judgement and a brief reconciliation are not kept. The edits are; those
  two are re-run on demand.
- No undo. Edits accumulate and `Reset this` / `Reset all` are the only way
  back.
- Campaigns are local files, so two people cannot work on one. That is the
  same trade the Figma export makes — Figma is the collaboration layer, the
  studio is single-player.
