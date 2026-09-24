# SAC Campaign Builder · rc.7

Standalone, deterministic Figma plugin. Use either a pasted full brief or a Wrike API token + project link. No Claude, model API, MCP bridge or local server is required.

## Use

Import `manifest.json` in Figma desktop → Plugins → Development. Run **SAC Campaign Builder** inside **Figma_Automation_tests** (`ioB3sP8LwBiTUPQN7jlF81`), which contains the existing SAC library. Install/enable Quiet Sans Regular/Bold/ExtraBold and the fonts used by library instances. The first shell installation also loads the reference fonts: Quiet Sans SemiBold and Flama Basic/Bold/Semibold; resulting shell typography is adapted to Quiet Sans. The header should show **1.0.0-rc.7**.

Read the brief; extracted fields are editable. Review the photo, optional focal point, artwork inputs and output checklist. A seed reproduces each set; Shuffle styles changes the composition/graphic choices without changing requirements or copy. Build creates a new page and preserves previous artwork.

## Board navigation and variation

The new board opens at **START HERE**. Its links and the plugin’s **Jump to a section** buttons take you to: mobile screen previews; a dedicated Global Text (GT) section with both phases/viewports; desktop site exports; mobile site exports; desktop email; mobile email; social; and the checklist/copy handoff. Within each section, the same output is aligned across three direction columns. Sections use the tallest actual result in each row to prevent overlap.

Mobile GT/CB now change composition: left-aligned editorial copy with a system underline; a centered offer band with separate redemption copy; or side-by-side offer and coupon groups. CPLP uses an editorial label with arrow, a pursuit photo band, or a graphic poster. Badges use editorial, centered-band or framed-coupon treatments. Differences do not depend on selecting different colors. Logos, footer/navigation shells and the badge treatment shared between PLP/PDP within one direction remain intentionally reused and labeled as such.

## Reusable reference shells (rc.7)

On first build the plugin installs **SAC Library / Campaign shells v1** in the same test file. Home, CPLP, PLP, PDP and Email are reusable template families (Email has 375/1200px masters). Native reference product-card structure, PDP controls, SAC email logo/header/footer, textured top banner and phone chrome are copied once from the user-supplied Planogram output page `269:55760`. No Planogram plugin or code is required at runtime.

Fixed interface parts remain component instances. Generated outer shells and editable product modules detach from their masters to allow named slots to grow with real campaign copy; they do **not** receive later master-layout edits automatically. Future generations reuse the masters. Slot names distinguish campaign GT/CB/hero/badges, category navigation, merchandise and email modules. Old reference promotion copy is removed from the adapted product templates.

Phone contexts use a **375px viewport inside a 411px device frame**. PLP/PDP start at the badge area; the content is scrollable in prototype view and editable inside the clipped viewport. Home/CPLP include GT and CB when requested. Preview wrappers have no export preset. Actual site exports remain separate.

Original source node identities and fonts are checked before first installation. Once installed, generation uses the local shell masters and does not need the original Planogram output. Missing/ambiguous masters or slots produce a diagnostic rather than silently substituting generic layouts. An interrupted installation is retained and labeled incomplete.

Email uses separate top-banner, hero and module slots, preserving all parsed sends and section repetitions. FPO product photos replace empty image boxes while staying unresolved in the handoff. Wrike and pasted brief paths, output coverage and three seeded design directions remain unchanged.

## Existing campaign coverage

- Nine category-specific CPLP tiles at 1440×480 desktop and 375×160 mobile. CPLP text-link lists also generate this tile family when the literal CPLP Tile heading is absent; that derivation is listed in the handoff.
- Desktop and 375px mobile site/email output; separate Home, CPLP, PDP and PLP phone previews in the first named section, above the export sections. PLP uses a two-column product grid with individual coupon badges; PDP puts the badge in the purchase details. Preview frames have no export preset.
- Email header/navigation, hero, requested merchandise modules, actual reference brand logos, CTA and footer shell. Subject/preheader templates are placed in the handoff.
- Photo-band category tiles with arrows and offer ribbons; uploaded cutouts switch the requested modules to product-cutout grids. Brand tiles and product recommendation cards have distinct layouts.
- PNG/JPEG inputs for cutouts, logos and product images, plus editable product names/brands/price display copy.
- Collage, stepped-window and graphic-poster arrangements; seeded mirroring, proportions, spacing and system graphics. Editorial uses cream; photo-band uses white; graphic-poster uses approved orange/green with a white message panel. Mobile photo ordering also differs by layout family.
- Focal-point crop transforms replace blind centered fills. The user can adjust the point on the source-image preview.
- Requested social defaults to the three reference formats. Unmapped requested outputs block generation instead of silently producing a partial campaign.
- Explicit offer wording is extracted. Editable deterministic support templates fill missing copy; production labels no longer become module headlines.

For the full CHILLY20 fixture: **47 export frames + 5 context previews per direction**; three directions give **141 exports + 15 previews**, plus the navigation index and handoff. These counts represent planned construction, not visual approval.

For the supplied AUTUMN20 fixture: **43 exports + 5 previews per direction**, with three complete email layouts per viewport, both phases of Hero/GT/CB, separate PLP/PDP badging, all nine CPLP categories and three social formats.

The parser accepts `E1: Launch`, `Emails`, `Hero x2`, `Global Text x2`, `Campaign Banner x2` and `PLP & PDP Badging`. It retains comma-separated brand lists, unbulleted Bluecore headlines and duplicated section numbers. Brand sections marked “no %” use non-offer headlines. The original brief, source fingerprint, edited copy and planned output manifest are retained on the new page in chunked `sacCampaign` shared metadata. Tokens and uploaded image bytes are excluded; source metadata is readable by plugins with file access.

## Inputs that still matter

Product/SKU imagery and actual recommendations are not provided by this brief. Upload them to populate the four reusable product slots. Until then the email cards and phone contexts reuse clearly labeled FPO merchandise from the supplied reference. They are not approved campaign recommendations. Phone price labels say “Price from feed” unless uploaded copy is supplied. FPO controls, ratings and thumbnails remain context only. Requested cutouts use a photo treatment until supplied, with that substitution listed in the handoff. Unknown brands need uploaded artwork. Built-in TNF, Patagonia, Rab and Mountain Hardwear logos come from the supplied manual board; see `docs/brand-artwork-sources.md`.

Support copy and subject/preheader text are editable templates, not AI writing. Email footer/navigation text is a reusable design shell; destinations and email-platform integration remain handoff work. Phone previews are campaign-placement contexts, not a functional commerce site. New dimensions beyond the configured placements remain review items.

This version still depends on the local SAC library. Wrike supports project/folder description permalinks; task/attachment briefs can be pasted. Tokens stay in Figma clientStorage and are sent only to the chosen allowed Wrike host.

## Code organization

- `src/campaign/`: source parsing, coverage, deterministic styles and board grouping.
- `src/main/canvas.ts`: native drawing primitives and image/color caches.
- `src/main/assets.ts`: image crops, uploads and brand artwork adapters.
- `src/main/placements.ts`: shared GT/CB, category-tile and badge renderers.
- `src/main/board.ts`: section assembly and navigation.
- `src/main/shells.ts`: reference adaptation, persistent shell masters and named-slot composition.
- `src/library/shell-contract.ts`: verified reference identities and shell slot contracts.
- `src/main/render.ts`: preflight, email/hero composition and the build transaction.
- `src/shared/version.ts`: one version source for UI, metadata and handoff.

The unused monolithic message renderer and its disconnected recipe test were removed. Existing component factories, catalogue, brand grounding and Code Connect sources remain reusable. Release staging is rebuilt from its explicit file list so retired artifacts cannot leak into the ZIP.

## Development and verification

`npm ci`, then `npm run check`; `npm run package` creates the importable ZIP. Bundled gallery photos and reference vectors are embedded at build time. The plugin does not fetch image URLs.

The existing parser, component catalog, variant/property application, font loader, image-paint resolver and Wrike transport are reused. New module composition and crop helpers are shared across desktop/mobile outputs. See `RELEASE-CHECKS.md` for the exact verification boundary.
