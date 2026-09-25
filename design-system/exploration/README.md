# SAC exploration foundation

Status: **reviewable catalogue and policy specification**. The installed campaign plugin remains rc.12; it does not consume these files yet. No campaign was generated or Figma artwork modified in this task.

Open `review.html` for the searchable catalogue and exploration matrix.

## Inventory and evidence

A read-only Figma audit on September 25, 2026 found all 55 registered v1 component families, 28 installed finished-reference masters and 21 reusable shell/helper masters. The catalogue contains 105 entries: those 104 native items plus the absent optional BrushPhoto source definition. A present component is not necessarily approved for unrestricted composition.

Native IDs, property controls, slots, source links and source hashes are retained in `evidence/`. The 29 finished source definitions include an empty Background/Collage carrier, excluded from image selection; four separate photos supply its imagery. PestoFresco-dependent BrushPhoto is absent and excluded. Its explicit paired-card fallback affects candidate identity and novelty.

The semantic vocabulary and 21 principles come from the existing design-system grounding. The catalogue resolves one conflict: underlines may **emphasize** an offer, coupon, urgency or category; they cannot **frame** an image under the current role vocabulary. The original registry is retained as evidence, not silently rewritten.

## Three exploration levels

All three are full campaigns driven by the same brief coverage and locked copy. They are degrees of freedom, not fixed visual families.

1. **Reference-led:** preserve a selected reference’s spatial structure and hierarchy, while selecting from a wider pool of compatible components. No new topology or parameter-generated graphics.
2. **Controlled exploration:** favor compatible recombinations of layouts, color roles, graphics and image treatments. Proposed candidate-mode weights: 35% reference substitutions, 60% recombinations, 5% parameter extensions when available.
3. **High exploration:** explore stronger topology/hierarchy differences and expressive geometry. Proposed weights: 10% substitutions, 55% recombinations, 35% eligible parameter extensions.

These weights describe sampling, not success probabilities. Parameter extensions have zero eligibility until reviewed bounds, source lineage, anchors and native checks exist; remaining weights are then renormalized. Missing capability must not silently turn a high-exploration result into a reference copy.

Scale, spacing, rotation, novelty bands and candidate budgets are **proposed calibration settings**, not established safe ranges. Source geometry and measured properties are kept distinct from those proposals.

## How components work together

Every catalogue entry includes intended semantic roles, editable native controls, child slots, placement scope, source provenance, intended visual weight and eligibility conditions. Visual weight is a design annotation, not a measured salience score. Role lists describe possible roles; the candidate must select the role appropriate to its actual variant and content.

Every recipe includes its anatomy, responsive adaptation, component choices, semantic graph, variable decisions and invariants. Existing assemblies and proposed recombinations are labeled separately. Shell chrome remains stable across levels. GT/CB and badging have compact recipes; email keeps requested module order; category and SKU grids retain every item; social adapts each format independently.

Each generated campaign will first need one design specification: reference lineage, offer family, palette roles, type hierarchy and graphic language. Per-format/module layouts then derive from that shared identity. Random choices are conditional: a busy image requires a safe message region/backing; a ticket already carrying emphasis reduces additional graphic density; arrows require calibrated tips and explicit targets.

## Hard rules and design judgment

Coverage, business copy, supported promotion types, valid semantics, available dependencies, brand identity, legibility, subject protection, format dimensions, correct merchandise binding, fixed shells and user locks apply equally to every level. Full black campaign surfaces remain excluded. A legacy variant named Ink/Dark does not override that rule.

Balance, rhythm, negative space, expression and reference proximity are evaluated as preferences, with actual-size and thumbnail review. Geometry/contrast thresholds can catch failures; they cannot establish that a design is good. Motion/common-fate is retained as future-only grounding.

The supplied campaign specification is **hand-authored illustration**, not sampled output. It accounts for 103 CHILLY20 requirements and 54 outputs (47 exports + 7 contexts) for one level, with 14 requested email modules at each viewport. The other two levels must preserve the same requirement inventory. It demonstrates the future handoff between parsing and design selection without changing the current parser.

## Files

| File | Purpose |
|---|---|
| `component-catalogue.json` | 105 source-linked entries, controls, roles, constraints and readiness |
| `composition-catalogue.json` | 20 hero, compact, module, context and campaign assembly recipes |
| `exploration-policies.json` | Three degrees, sampling weights, bounds, locks and novelty method |
| `compatibility-rules.json` | Hard rules, conditional choices, design preferences and measurement boundaries |
| `semantic-vocabulary.json` | Exact role/predicate vocabulary and existing design principles |
| `image-catalogue.json` | Eight gallery assets with pursuit evidence and unreviewed crop metadata |
| `gaps.json` | Twelve gaps, evidence, closure criteria and current handling |
| `campaign-spec.example.json` | Full-campaign illustrative design specification |
| `validation.json` | Structural validation results and explicit verification limits |

## Next implementation boundary

1. Calibrate arrow tips, safe insets and representative responsive recipe bounds. Tag image-safe regions where needed; use dedicated copy regions elsewhere.
2. Implement the capability-filtered weighted selector, campaign identity, lock preservation and bounded candidate search. Version the catalogue, policies and capability snapshot with the seed.
3. Wire that specification to the existing renderer. Native measurement must follow construction; retain incomplete artwork and accurate output status.
4. Review a small representative set of complete campaigns and boundary cases before broad rollout. Save successful and rejected combinations as calibration evidence. Add references when genuinely needed for variety.

Existing coupon-Bump scope is separate from future Spend & Save, lifecycle, dual-CTA and unrelated subcampaign support. Exploration cannot compensate for unsupported brief requirements.

## Rebuild and verify

From this folder, run:

```sh
python3 scripts/build_catalogue.py
python3 scripts/build_policies.py
python3 scripts/build_review_data.py
node scripts/validate.mjs
python3 scripts/build_review.py
```

Rebuild scripts use the checked-in evidence, not a live Figma connection. `validate.mjs` checks IDs, source hashes, cross-file references, semantic compatibility, shared hard rules, normalized weights, example coverage and rejection cases. It does not enforce native geometry or prove aesthetic quality. Refresh evidence intentionally when the actual library changes; do not treat a saved audit as a continuous live status.
