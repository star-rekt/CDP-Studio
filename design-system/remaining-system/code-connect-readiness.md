# Code Connect readiness

Figma authoring is complete for the first review pass. `node-ledger.json` contains stable component-set keys, variant node IDs and real editable-property definitions for all 19 remaining families. `verification.json` also inventories the previously built graphics and Offer Amount.

Code Connect mapping/publication is pending the combined library review. Authoring plugin code is not itself a published Code Connect mapping or a production component renderer.

Map in dependency order: foundations and graphics → offer/promo atoms → lockup/message/image/tile/grid → composition → site/email/social/sequence/text-link families. Preserve nested instance edits and semantic constraints. Connect to actual reusable implementation snippets; do not publish placeholder application components simply to register mappings.

The Email Sequence Send variant controls required modules: Launch has hero/categories; Sustain has hero/products/brands; EndsTomorrow has hero/categories/brands; EndsToday has hero/products/categories; FinalHours has hero/top picks/best sellers. Module B visibility is variant-driven so a shared boolean default cannot silently hide it.
