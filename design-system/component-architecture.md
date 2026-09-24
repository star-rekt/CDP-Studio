# SAC component architecture · v0.1

Build order: foundations → reusable parts → compositions → channel modules → layout families → brief-driven generation.

This is a growing design system. Only Offer Amount is implemented in this increment. The remaining entries are component contracts to refine against references as each family is built. They are not claims of a completed library.

## What “micro level” means

Every meaningful content field, visual choice and slot must be addressable. Use a text property for editable copy, a boolean for visibility, a variant for a meaningful structural or visual difference, and a nested instance for a reusable part. A number and a percent sign are separately editable text layers within Offer Amount; they do not need a master component per character. Typography comes from shared styles, not repeated text components that add no behavior.

Use a new component when a part repeats, has its own layout behavior, can be swapped independently, or has independent variants. Keep layout constraints, crop/focal point, stacking order and export behavior in the contract too. Figma does not expose every control as a component property: image fills, crop transforms and vector paths require explicit authoring API operations.

## Level 1 · Reusable parts

| Component | Editable fields / slots | Visual and layout controls | Source / purpose |
|---|---|---|---|
| Offer Amount | Value, Unit, Show unit | Size L / XL; Tone Ink / Cream; horizontal baseline; hug contents | CHILLY20 bold numeric offer; first implementation |
| Offer Prefix | Text, visibility in parent | Eyebrow / display emphasis; alignment; approved tone | Extra, Up to; typography role rather than fixed wording |
| Offer Suffix | Text, visibility in parent | Inline / stacked attachment; type hierarchy | Off and related offer language |
| Offer Qualifier | Text, visibility in parent | Width and reflow; site / email type role | Select Fall Gear and editable qualifiers |
| Coupon | Prefix, Code, show prefix | Inline / stacked; emphasis; safe minimum spacing | Baseline code-line and reference promo lockups |
| Urgency Label | Text | Plain / ribbon treatment; wrapping; tone | Launch, Ends Tomorrow, Ends Today, Final Hours |
| Date Line | Text, visibility in parent | Type role, alignment, width | Editable campaign dates |
| CTA | Label, optional icon instance, show icon | Ink / Orange / Cream; padding; label reflow; alignment | SAC reference artwork CTA; no invented UI hover states |
| Image Asset | Image fill and source ID | Crop transform, focal point, image fit | SAC gallery; source/pursuit/season metadata retained |
| Image Window | Nested image asset, optional outline | Rectangle / rounded / reference-derived mask; aspect ratio | Reusable mask geometry independent of the photograph |
| Product Cutout | Image asset | Contain fit; transparent margins; optical scale | Product-category imagery; does not fabricate merchandise |
| Brand Mark | Approved source vector | Proportional scale; allowed color; clear space | Original SAC and partner marks; no AI-redrawn logos |
| Graphic Motif | Swappable vector asset | Palette role; scale; rotation; stroke parameters where appropriate | Gallery arrows, circles, lines; preserve editable paths |
| Texture Layer | Approved texture asset | Crop, opacity, clipping, layer order | Cream/grunge and dark reference textures |
| Divider / Outline | Path or geometry | Token stroke color; width; inset; supported shape | Reference-derived graphic detail |

**Asset slots:** image replacement is a fill operation, not a fictitious IMAGE component property. INSTANCE_SWAP selects an asset component when a curated asset library exists. Arbitrary image inputs remain an explicitly validated code operation.

## Level 2 · Compositions

| Component | Nested parts / content | Independent choices |
|---|---|---|
| Offer Lockup | Prefix + Amount + Suffix + Qualifier | Hierarchy, alignment, inline/stacked arrangement; each part remains editable |
| Promo Details | Coupon + Date Line + Urgency | Ordering, visibility and compact/expanded arrangement |
| Promo Message | Offer Lockup + support copy + Promo Details + CTA | Alignment, measure, spacing and optional fields |
| Photo Treatment | Image Window + Texture + Outline + Motif | Crop, mask, layer order; swap decorations without replacing imagery |
| Category Tile | Image/Cutout + label + optional CTA | Image-led/cutout; label/ribbon; width and ratio |
| Brand Tile | Brand Mark + background treatment | Mark clear space, treatment and contrast |
| Product Tile | Cutout + editable product fields + optional badge | Image/text visibility and layout; supports real product input |
| Badging | Offer Amount or text + optional Coupon | PLP/PDP context rules; size and legibility |

## Level 3 · Modules and layouts (later)

Repeated tile grids accept arrays, with explicit count, order, columns, gap and overflow behavior. Site categories and email categories are separate brief fields; never force both into the baseline's five fixed slots. Bluecore modules describe recommendation placements; actual dynamic SKU data remains an external input.

| Module family | Composition contract |
|---|---|
| Site Hero / GT / CB | Placement dimensions + Promo Message + optional Photo Treatment; urgency state independent from layout |
| CPLP Tile | Category Tile with channel-specific ratio and label behavior |
| PLP/PDP Badge | Badging component with reference-context sizing rules |
| Email Hero | Promo Message + Photo Treatment + brand mark slots |
| Email Category / Brand / Product Grid | Typed tile arrays; explicit heading and CTA slots |
| Email Sequence | Ordered module arrays per send; launch, sustain, ends tomorrow, ends today, final hours |
| Paid Social | Format-specific composition constraints for square, portrait and story |
| Affiliate / Social Copy | Structured editable copy output accompanying artwork |

Collage-led, photo-led and graphic-led are initial layout vocabularies, not three permanently fixed templates. Future references can add composition rules, mask families, motifs and new components without replacing these contracts.

## Code Connect and the AI extension path

Figma components are the editable visual library. Repository modules contain the actual Figma authoring and instance APIs. Code Connect will associate the component properties with those APIs once components are reviewed and publishing is configured. It is a mapping layer; it does not itself generate or govern new components.

The AI-facing registry must record: stable ID, version, maturity, source references, exact Figma IDs, implementation export, property types/defaults, allowed values, dependencies, token/style bindings, resize behavior, permitted overrides and verification evidence. Unbuilt entries remain `planned`; they must never be offered to generation as implemented tools.

For future creation: reuse an existing instance if its contract fits; compose existing parts for a new arrangement; propose a new component only for an uncovered design need. A candidate records its source and design rationale, uses existing tokens, exposes meaningful properties, and is checked with different content lengths, aspect ratios and required brief outputs. Promote it after design review. Keep experimental components separate from reviewed versions so exploration can grow the system without silently changing existing campaigns.

New vector graphics must retain editable paths and a documented motif family. New layouts must preserve required content slots while varying hierarchy, crop, rhythm and placement. Required-output coverage belongs to the brief-to-module layer, not to copy fact checking.

## This increment's acceptance criteria

1. Offer Amount has four variants: L/XL × Ink/Cream.
2. Value, Unit and Show unit are wired to their actual layers.
3. Quiet Sans display styles and semantic color variables are linked.
4. Frames hug content and keep the unit attached when content changes.
5. Examples exercise decimal values, alternate unit text and hidden units.
6. Native implementation, instance API, registry and Figma IDs are saved together.
7. Code Connect publication is explicitly pending; no generation claims until mappings and the later orchestration layer are verified.

Grounding: approved Step 1 audit, SAC Style Guide 2, SAC Sale Generator baseline, Wk35–36 CHILLY20, Wk33 Bump, Secret Sale, SAC Image Gallery. Exact per-component source nodes are added to the registry as each component is inspected and built.
