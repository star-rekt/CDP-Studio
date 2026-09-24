# SAC bump design system · review v0.1

The full first-pass library is built in the designated Figma test file and ready for a combined design review.

- [Start Here: principles, semantic relations and extension rules](https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=188-2)
- [Remaining families: visual review board](https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-13622)
- [Graphics library](https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1472)

Verified inventory: **47 component sets / 221 variants, 47 variables, 11 text styles**. This includes the existing Offer Amount and 27 graphics families, plus 19 remaining families / 112 variants.

Remaining families cover promo copy, coupon, urgency, CTA, lockup, message, SAC logo, dividers, imagery and masks, tiles, badges, complete repeated grids, three composition directions, site, email, social, five email sends, affiliate text and social copy.

The Start Here page records 21 design principles, 12 semantic relationships, reference lineage and a policy for adding new references and useful variations. Graphics retain their purpose: emphasis targets the offer, pointers target actions, masks preserve subject visibility.

Validation checked visible direct-child bounds for the 19 remaining families, all nine grid item counts, and the five email sequences against their required module order and headings. Relevant review/composition screenshots were inspected. Full evidence is in `verification.json`; exact variant and property IDs are in `node-ledger.json`.

Approved logos, merchandising cutouts and Bluecore/SKU art remain explicit content slots. CPLP sizing is provisional. Library specimens are not final campaign output; campaign-level composition and export QA remain part of generation.

Source: `components/remaining-system.js`, also saved in the BC project design-system folder. Quiet Sans must be available in Figma desktop to run the authoring helper. The helper resumes existing sets safely.

Next: review the system together, then map its component contracts through Code Connect and implement Wrike-driven iteration. Code Connect publication and campaign automation are not completed by this library pass. Nothing has been committed or pushed.
