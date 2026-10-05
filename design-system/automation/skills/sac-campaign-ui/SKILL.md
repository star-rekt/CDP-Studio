---
name: sac-campaign
description: Compose a Steep & Cheap Bump or sale campaign in Figma from a brief — heroes, GT, CB, badging, CPLP tiles, paid social, email heroes and modules — using the SAC design system and the measured composition grammar. Use when given an SC campaign brief and a Figma file link.
---

# SAC campaign composition

Compose a full campaign in Figma from a brief. The grammar in `references/composition-grammar.json`
is the design authority; this file is the workflow.

## Before anything

1. **Ask for the Figma file link** if none was given. Extract `fileKey` from
   `figma.com/design/<fileKey>/...`. Never create a new file unless asked.
2. **Create a new page** for the campaign, named `SAC · <CAMPAIGN> · <date>`. Never build on an
   existing campaign page.
3. **Default file is `Figma_Automation_tests`** (`ioB3sP8LwBiTUPQN7jlF81`). The gallery imagery
   and the typeset word parts live there. In any other file, see *Running elsewhere* below.
4. Read `references/composition-grammar.json`. Read `references/image-gallery.json` only when
   choosing photography. Load `references/helpers.js` and paste the blocks you need.

## Hard constraint: text cannot be authored

Quiet Sans is not installed on the MCP render host, so `characters`, `fontSize`, `fontName`,
`lineHeight` and `textAutoResize` all throw. `rescale()`, `clone()`, reparenting and `fills` work.

Therefore: **never try to write copy.** Harvest typeset words once into a PARTS frame
(`harvestParts` in helpers), then clone and scale them. Strings that do not already exist in the
file cannot be produced — record them as placeholders and say so in the report.

Also: swapping a component variant resets text overrides and they cannot be restored. Do not
change variants on text-bearing components; use variable modes for tone.

## Workflow

1. **Parse the brief** into assets: channel, placement, phase, viewport. Sizes come from
   `formats` in the grammar — never invent one.
2. **Harvest parts** into the PARTS frame if it is not already on the page.
3. **Choose photography before composing.** Every archetype except `flat-field-grain-type`
   carries imagery. Pick from `references/image-gallery.json` with `pickPursuit()`, resolve with
   `galleryPaint(componentKey)`, and place with `photo()`. Do this first so the crop and the
   type column are designed together.
4. **Sample a choice vector per asset** with `sampleDistinct()` at the requested degree
   (default level-2). `phaseEscalation` is a sensible default, **not** a rule — the archetype,
   lockup variant, placement, cap ratio, urgency carrier, photo treatment and crop are all axes
   in `variationAxes`, and a run that leaves them at their defaults has not explored.
   Call `previousVectors(campaignName)` first and sample with `sampleAcrossRuns()`, so a rebuild
   differs from earlier runs and not merely from its own siblings. Call `recordChoice()` on each
   frame. Report any draw that came back `forced`.
5. **Compose in channel batches** from the sampled vectors. One `use_figma` call per channel.
6. **Audit with `auditPage`** — sizes, overflow, collisions, safe zones. It is far cheaper than
   looking, and it must run with clipping off.
7. **Run `keepCopyOffArt`**, then **`reconcileFrame()` on every frame** — it clamps copy inside
   the margins, clears ribbon keep-out regions and separates residual overlaps. Small CTA
   overflows and ribbon collisions have shipped on three runs; this removes them
   deterministically, so they must never appear under *Needs your eye*.
8. **Run `addImageAlternates()`**, then check `auditAlternates()` is empty. Every type-only
   asset ships with an imagery twin labelled `· Type` / `· Image`. This has been skipped twice;
   it is not optional and not a judgement call.
9. **Lay out with `layoutRows`.** Never hand-place frames; overlapping boards have happened twice.
10. **Check every photograph for clipped people.** In the screenshot pass, look at each image:
   if a person is cut by the frame edge, that is a defect, not a limitation. Move the focal
   point toward the figure and lower the zoom until they are whole — remembering a lower zoom
   also reduces pan range — or choose a different photograph. Re-render only the frames you
   changed.
11. **Screenshot one asset per archetype**, not per asset, and **only after the final
   reconciliation**. Verify corrections with `auditPage`, never by re-screenshotting — that is
   what pushed the last run to 11 screenshots against a budget of 6.
12. **Report** — see *Reporting* below.

## Rules that are not negotiable

- The offer lockup is assembled from words at the measured ratios (`offerLockup` in the grammar),
  never by placing and scaling `Promo/Message`. That component fixes the offer near a tenth of
  frame width and cannot reach published quality.
- Urgency copy goes *inside* a torn badge or ribbon. Never float a decorative mark near the copy.
- The accent colour is spent at most twice and the CTA yields when a graphic takes it.
- Paid social carries no CTA, and every meaning-carrying element sits inside the Meta safe
  rectangle (`safeZones`). Only photography and colour fields bleed.
- Crop so the subject sits opposite the type. Buy pan range with zoom first — see `cropMechanics`;
  at zoom 1 a 3:2 source in a hero frame has almost none.
- **If an asset ends up as type only, also build an image alternate and keep both**
  (`deliveryRules`). Label the pair `· Type` and `· Image`.
- **Never substitute a solid rectangle for a photograph.** If no pursuit matches the campaign
  theme, fall back down the chain in `pickPursuit()` and name the substitution in the report. A
  grey plate where imagery belongs is a failed asset, not a placeholder — the one thing that is
  never acceptable is an all-type board that was supposed to carry photography. Placeholder
  plates are only for brand logos and live SKU imagery, which genuinely do not exist.
- **Vary deliberately.** Run `auditVariety()` before reporting. If every asset shares an
  archetype and a lockup placement, the run has failed regardless of how correct each frame is —
  resample and rebuild. Two runs of the same brief must not produce the same board.
- **No person may be clipped by a frame edge.** This is checked by eye after the first
  screenshot and fixed by re-cropping, never reported as a caveat.
- A corner ribbon is built with `cornerRibbon()` and its `keepOut` rect is passed to
  `reconcileFrame()`. A rotated node's bounds are not where it was placed; improvising one
  collides with the CTA every time.
- **A placeholder wears the real element's clothes.** Where copy cannot be produced, draw the
  element at the size and fill it would really have — an accent CTA, an accent code plate — and
  mark it unresolved with a dashed stroke. Never a grey box: grey boxes make a correct
  composition read as broken, and they hide whether the layout actually works.
- The code line sits on an image or accent plate at 1.19x its width and 2.05x its ink height.

## Reporting

**If everything passed, say "Finished" and give the page link. Nothing else.**

Otherwise, bullets only — never a written report. One line per item, at most these four groups,
and omit any group that is empty:

- **Built** — one line, counts by channel.
- **Placeholder** — what could not be produced and why, one line each.
- **Corrected** — real defects only.
- **Needs your eye** — genuine visual judgement calls.

Rules for the report:

- Do not explain the environment's limitations again. They are in this file; the reader knows.
- Do not list audit false positives. Tune the audit instead: a label inside its own button, a
  badge behind its own urgency copy, and a tile caption over its own photograph are all expected
  overlaps and must be exempted in the check, not narrated afterwards.
- Do not report budget usage unless the budget was exceeded.
- Do not describe what you decided not to do unless it was in the brief.
- Never end with a paragraph of caveats.

## Budget

Advisory but reported against. Per campaign run:

- **≤ 12 `use_figma` calls**, batched by channel
- **≤ 6 screenshots**, `maxDimension` 500–700, one per archetype, never re-shoot an unchanged frame
- **≤ 2 correction passes**

Prefer a geometry audit over a screenshot for anything measurable. Return counts and exceptions
from scripts, never full data rows — an oversized return fails the call outright. If the budget
is exceeded, stop and report rather than continuing.

## Running in any subscribed file

Verified from a fresh empty file subscribed to the SAC library on 2026-09-29: components,
gallery imagery, the grain texture and the variable collections all resolve. Use
`references/keys.json`.

**The trap that will otherwise stop you.** Families that carry variants — `Promo/Message`,
`Offer/Lockup`, `Offer/Amount`, `Promo/CTA` — are COMPONENT SETS. `importComponentByKeyAsync`
on a set fails with *"Component with key ... not found"*, which reads exactly like the library
is not subscribed. It is not. Use `resolveFamily()` from helpers, which tries the component
first and then the set. This has already produced one false "blocked, cannot proceed" report.

**Variables are remote.** `getLocalVariableCollectionsAsync()` returns an empty list in a
subscribed file. Reach `SAC v1 · Tone` with `libraryCollection(/tone/i)` from helpers, then set
modes as usual.

**Harvesting words works too**, and the master defaults already carry campaign copy: "Ends
Today", "Extra", "20", "%", "Off", "Select Fall Gear", "Use Code:", "CHILLY20", "October 2-5",
"Shop Extra 20% Off". Import the `Promo/Message` set, instance a variant, detach and harvest.
Note the masters are title case where published boards are caps, and `textCase` cannot be
changed without the font.

**So a blank subscribed file is a valid target.** Create the campaign page in it as normal.

## Known gaps to state in every report

- Subject boxes are not derived, so crops are unguided and subjects may sit behind type.
- Urgency strings other than those already typeset cannot be produced.
- `EXTRA` and `OFF` exist only in Bold against ExtraBold numerals, so the offer line is not one weight.
