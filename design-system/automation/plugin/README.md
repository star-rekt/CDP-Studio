# SAC Campaign Builder · rc.13

Standalone deterministic Figma plugin. Use a pasted full brief or a Wrike API token + project link. No Claude, model API, MCP bridge or local server is required.

## Run

Import `manifest.json` in Figma desktop → Plugins → Development. Run **SAC Campaign Builder** in **Figma_Automation_tests** (`ioB3sP8LwBiTUPQN7jlF81`). The header should show **1.0.0-rc.13**. Keep the existing SAC library, the reference shell page and **Blake- Examples** (`279:2`) for first installation. Enable the original fonts: Quiet Sans (including italic styles), Sofia Pro, the Flama reference fonts. PestoFresco is optional: when unavailable, brush-photo cards use the matching paired category layout with a visible warning. Preflight checks the actual source fonts and slots before creating artwork.

Read the brief, review the editable fields and output checklist, then build. Each run creates a new campaign page and preserves earlier artwork. Three exploration levels now drive the actual renderer: **Reference-led**, **Controlled recombination**, and **High exploration**. The first chooses among existing collage/display/ticket compositions. The second combines photography, paper enclosures and coupon underlines in responsive band/split/overlap arrangements. The third uses display offer components, stepped photographs, circle emphasis, paper coupon groups and a wider SAC palette. Category modules change from reference rows to cutout grids and a featured-first grid. GT/CB adapt to the selected campaign surface. Shuffle changes the seed, arrangement, graphic variants, palette and merchandise layout while preserving brief copy and output coverage. The same seed and release replay the same selection.

Close and reopen the development plugin after an update. Confirm **1.0.0-rc.13** and the three level names in its review panel before building. Earlier campaign pages remain unchanged; generate a new page to compare. The separate Figma exploration demonstration was a visual prototype, not output from rc.12. This release connects exploration selection to the plugin.

**Keep finished-reference photography** is enabled by default. Uncheck it to use the selected pursuit gallery photo and focal point in hero photography. Category cards use matching reference cutouts or pursuit photography; uploaded category artwork takes precedence. Unknown categories do not borrow unrelated merchandise.

## Finished reference integration

First build installs **SAC Library / Finished compositions v1**. Future builds reuse its local masters. Native offer lockups, ticket geometry, textures, photography, category cards, brand cards, GT/CB and desktop/mobile homepage shells are extracted from the supplied finished board. The full source/slot map lives in `src/library/finished-contract.ts`; no Planogram plugin is invoked.

Text targets are named semantic slots, and text component properties are exposed on the masters. New campaign copy replaces reference offers, coupon codes and dates. Generated outer compositions detach to permit resizing and text reflow; they retain master provenance but do not receive later master edits automatically. Future generations use the edited masters. Original reference frames are preserved. Missing or ambiguous masters/slots fail with a diagnostic; an interrupted installation is retained and labeled incomplete.

Reference-led category output uses compact/paired reference cards and optional brush-photo cards. Levels 2 and 3 reuse the same matched cutout paints in new responsive cards; uploaded artwork takes precedence. A Photo bands override retains the photographic reference treatment. Brand modules use photo or split cards. Historical secondary discounts are hidden. Reference merchandise remains illustrative until approved. Homepage mockups preserve native navigation, merchandise and footer context outside the campaign slots; other storefront promotions may be baked into reference images and are FPO.

## Coverage and board navigation

The first section contains **desktop and mobile homepage contexts**, plus mobile CPLP, PLP and PDP device views. GT has its own section. Desktop/mobile site exports, email, social and checklist/copy handoff follow. Rows compare the same output across three directions; section spacing uses actual rendered heights.

- Site: Launch/Ends Today Hero, GT and CB; PLP/PDP badging; category-specific CPLP tiles at 1440×480 and 375×160 when requested or derived from CPLP text links.
- Email: every parsed send and repeated section, banner, hero/support/CTA, category/brand/product modules, header and footer; desktop and mobile variants.
- Social: selected Square, Portrait and Story formats, with editable campaign copy.
- Handoff: affiliate copy, operations, destinations and unresolved inputs. Unmapped requirements block generation instead of silently dropping outputs.

CHILLY20 fixture: **47 exports + 7 context previews per direction** (141 exports + 21 previews total); five email sends and all 14 email modules. AUTUMN20: **43 exports + 7 contexts per direction** (129 exports + 21 previews); three email sends. These are planning counts, not visual approval.

Phone contexts use a 375px viewport inside a 411px device frame. PLP/PDP focus on the badge region and remain scrollable/editable. Preview wrappers have no export preset; exports remain separate. Existing **SAC Library / Campaign shells v1** masters continue to supply email, PLP/PDP and phone structure.

## Inputs and limits

Upload PNG/JPEG category cutouts, brand artwork and product/SKU images as needed. Product names, brands and prices are editable. Missing feed data remains labeled FPO; cards are not approved recommendations. Support, subject and preheader copy are deterministic editable templates. Destinations, footer/legal copy and email-platform wiring remain handoff work.

Wrike supports project/folder description permalinks. Task/attachment briefs can be pasted. Tokens remain in Figma clientStorage and are sent only to the chosen allowed Wrike host. The original brief, fingerprint, edited copy and output manifest are retained in chunked shared page metadata; token and uploaded image bytes are excluded.

The plugin currently depends on this test file's local libraries. It is not portable to arbitrary Figma files. No authenticated Wrike request was made for this release. See `RELEASE-CHECKS.md` for the native verification boundary.

## Develop

Use Node 24: `npm ci`, `npm run check`, then `npm run package`. Build embeds gallery photos and brand vectors; no runtime image URL fetch is required. Generated `dist`, embedded JSON, dependencies and release archives stay ignored in Git. See `docs/brand-artwork-sources.md` for logo provenance.

- `src/campaign`: parsing, coverage, seeded exploration selection, responsive composition regions and board grouping.
- `src/main/exploration-render.ts`: native component-based construction for exploration levels 2 and 3.
- `src/library/finished-contract.ts`, `finished.ts`: verified source identities, slot paths, master installation and copy binding.
- `src/main/finished-render.ts`: finished heroes, category/brand modules, GT/CB and homepage contexts.
- `src/main/shells.ts`: existing reusable email/device/product shells.
- `src/main/render.ts`, `board.ts`: preflight, full campaign construction and navigation.

Existing design-system components, brand grounding and Code Connect sources remain reusable. There is no AI runtime dependency.

Image dimensions are an optional crop enhancement. If Figma cannot provide them, the existing reference paint uses native aspect-preserving FILL, retains its photo/filters and records a crop-review note. A missing dimension no longer stops the campaign. Partial-build reports separate completed outputs from retained incomplete frames and link to both.

Campaign support is checked before presenting Bump fields. Spend & Save, dollar/cart promotions and explicitly declared other sale types are not yet supported; the plugin retains the brief and explains the limitation. Filling Bump fields does not convert another promotion type. The supplied Spend & Save fixture is a rejection/retention regression, not a supported generation fixture.

Legacy Bump briefs support Global Text Banner / Campaign Banner aliases with (x2), x2 or (×2), attached phase lists, a standalone Hero, and inline CPLP text-link lists. Coupon codes are also extracted from “use code …” or “Coupon required — …” prose. Email requested without a send/section outline produces one explicitly unresolved starter email (desktop/mobile hero + CTA + standard shell), not an invented sequence. Its scope remains in the handoff; malformed explicit email sections still block. The supplied CAMPFIRE20 brief plans 29 exports + 3 contexts per direction.
