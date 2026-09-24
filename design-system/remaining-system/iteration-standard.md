# SAC design system: composition and iteration standard

This is an extensible Bump library, not a fixed set of campaign mockups. Existing references establish the brand language; new reviewed references can add useful vocabulary later.

## Source lineage

- SAC Style Guide 2: original SAC logo, orange/cream/green palette, Sofia Pro and Quiet Sans.
- Wk35–36 Bump: offer hierarchy, stepped photography, contour rhythm and collage balance.
- Wk33 Bump: photo-led hierarchy and urgency treatment.
- Secret Sale: photo/copy contrast and supporting brand-module structure.
- SAC Image Gallery: pursuit photography, arrows, circles, brush marks, torn paper, bursts and topographic texture.
- CHILLY20 brief: required content slots and channel coverage. Copy and timing remain editable.

## Component relationships

| Relationship | Implementation | Iteration rule |
| --- | --- | --- |
| Qualifier qualifies offer | Lockup → Qualifier | Keep close to amount; preserve legibility at output size. |
| Coupon redeems offer | Message → Coupon | Prefix and code remain one group. |
| Urgency applies to offer | Message → Urgency | Change phase wording independently; do not change the underlying offer. |
| CTA acts on offer/category | Message or Grid → CTA | Action, label and destination must describe the same intent. |
| Mask contains photo | Image/Window → Image Fill or source stepped vector | Change crop independently of mask. Preserve a meaningful focal region. |
| Contour frames photo | Window graphic treatment | Keep an inset/offset; prevent accidental tangencies. |
| Graphic emphasizes target | Composition → Emphasis | Bind to a particular offer/coupon/urgency target; never place a mark only to fill space. |
| Pointer directs attention | Composition → Pointer | Aim at an explicit target; maintain clear endpoint space. |
| Grid groups peers | Grid → Item 1…N | Keep the complete content array when changing columns. |
| Sequence orders messages | Email Sequence → Hero / Module A / Module B | Vary send intent while retaining shared visual identity. |

The detailed design-principle and semantic-graph specification is in `../graphics/design-grounding.json` in this repository.

## Meaningful alternates

Change at least two of: hierarchy, relative scale, asymmetry, image crop, mask, placement of graphics, rhythm, negative space, density or palette roles. This is an exploration heuristic, not a quota. A color swap alone is not a new design direction.

Maintain logo geometry, typography roles, semantic color bindings, complete required content, image provenance and component editability. Small placements use compact composition rules instead of shrinking an entire hero.

## Asset slots

Brand and product cards intentionally contain clearly identified asset slots. Populate them with approved logos and merchandising/Bluecore imagery when supplied. Slot labels are component documentation, not customer-facing artwork; generation must replace them before export. Photography specimens come from the existing test file's approved gallery assets.

## Extension record

For every proposed new component or reference, record: source URL/node, unmet design need, principles served, semantic roles/edges, editable parameters, safe bounds, intended channels, extracted versus exploratory status and a visual comparison. Keep experimental additions distinguishable until reviewed.

## Review and completion

A library build is complete only when its component/variant inventory exists in Figma, text and nested controls work, visual output is checked, and required brief slots map to components. Code Connect publication and campaign generation are separate subsequent stages after review.
