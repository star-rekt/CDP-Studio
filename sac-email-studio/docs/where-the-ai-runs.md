# Where the AI runs: the studio, not the Figma plugin

**Decision.** The AI that reads a brief, writes copy and judges artwork runs in the
Email Studio. The Figma plugin keeps one job: placing finished work into Figma.

---

## The question

We have two pieces of software that could host it. The Figma plugin already runs inside
Figma and can reach the published component library. The Email Studio is a local React
app that composes a campaign from a brief and renders every asset.

Both could call Claude. Only one should.

## The answer, in five lines

| | |
|---|---|
| **The output** | The studio's exported PNGs *are* the deliverable. Judging them judges the real thing; judging a Figma copy judges a copy. |
| **The cost** | The studio needs no API key — it uses the Claude Code licence a designer already has. A plugin would need a key per user, held in a browser context. |
| **The risk** | Composition in one place. Two systems making the same decisions is how we ended up with assets that disagreed with each other before. |
| **The plugin** | Places the finished sheet into Figma. Nothing more. |
| **The exception** | Judging artwork a designer hand-edited *inside* Figma can only be done by the plugin. That is a later phase, not this one. |

---

## Evidence: the visual judgement works, locally, today

Not a proposal. This is real output from a local run with no API key, asked to judge our
own Winter in July hero:

> **copyOnSubject:** false
> **verdict:** "Dark copy on bright snow gives strong contrast. The copy block is
> right-aligned and doesn't touch the skier, who is on the left, and the poles lead the
> eye toward the headline."
> **issues:** "The subhead is set in a light weight over textured snow, so it has less
> contrast than the rest of the copy." · "The snow spray from the skis reaches toward the
> Shop Now button and leaves little clear space to its left."

Every one of those observations is correct about that image. It identified where the
subject sits, that the copy avoids it, and two real polish problems.

**Why this matters beyond polish.** Our design notes have carried one unsolved problem for
months: a layout says *"copy right, subject left"*, the chosen photograph has its subject
on the right, and the type lands on someone's face. We have 31 photographs and the field
that records where copy can safely sit is **empty on all 31**. An earlier attempt to
measure it automatically was thrown away — it marked a forest canopy as clear space,
because dense foliage is statistically uniform even though no one would set type on it.

Measurement could not see what the eye sees. A model that looks at the picture can.

---

## Evidence: why the brief needs it too

The brief parser is 605 lines of rules. It works. It also broke six times against a single
family of briefs during one week of testing:

| what happened | why |
|---|---|
| read **4 categories** where the brief listed **9** | a general rule matched a list inside an email section first |
| **lost the CPLP tiles entirely** | that brief put them after the email plan |
| **lost every email send** | a paste that arrived without line breaks |
| **built 1 email where the brief asked for 7** | the fallback when sends read as zero |

Each was fixed. Each fix was specific to how that author writes.

The deeper cost is not breakage, it is what gets thrown away. The brief says *"avoid snow
or winter imagery"* five times; we parse that phrase and then do nothing with it, so a snow
photograph can still be chosen for a summer clearout. Each email's design direction —
*"show the stack visually so the extra 20% reads as sitting on top of the existing
markdown"* — survives only because someone hand-wrote a rule for that sentence. Written
differently next time, it is gone.

**A regex matches words. A brief is written in intent.**

### The shape is not model instead of code

Claude reads the brief into a structured result. The existing deterministic checks then
**verify** it — the brief states its own email count as E1…E7, so the parse is marked
against that; coverage confirms every asset type is present; the category check rejects a
percentage mistaken for a category name.

The model reads. The code checks. Better than either alone, and the checks already exist.

---

## What this means in practice

- **No API key, no procurement.** Runs on the Claude Code licence a designer already has.
- **No round trip.** The designer stays in the studio; there is no copying between apps.
- **The plugin stays simple.** It imports published components and places them. That is
  the thing it is genuinely good at and it has been reliable at it.
- **It can be checked.** Every judgement the model makes is attached to a rendered image
  and a reason, so a person can disagree with it.

## What it does not cover

Work done by hand inside Figma after export does not come back. Reading a Figma board back
into the studio is a later phase, and when it lands, that part has to run in the plugin —
it is the only one that can see a board someone has edited.
