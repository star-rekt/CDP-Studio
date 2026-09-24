# Step 3 · Micro-component structure

First implemented family: [Offer Amount in Figma](https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1423).

- `component-architecture.md`: decomposition, build order and AI extension rules.
- `component-registry.json`: machine-readable contract and exact Figma/component/code identities. Future families are explicitly planned.
- `components/offer-amount.js`: working native Figma authoring and instance API used to build this component and the review specimens.
- `figma-state.json`: complete IDs, property references, variant and instance evidence.
- `offer-amount-validation.json`: 13 passing structural/property checks and visual review.

The component supports Value, Unit, Show unit, Size and Tone. Four variants use the linked Quiet Sans styles and SAC semantic variables. The specimens include decimal values, alternative suffix text and a hidden unit.

## Code interface

In the native Figma plugin, load the module, then:

```js
const ctx = await offerAmountContext(figma);
const set = await figma.getNodeByIdAsync('163:1422');
const instance = await createOfferAmountInstance(ctx, set, {
  value: '20', unit: '%', showUnit: true, size: 'XL', tone: 'Ink'
});
parent.appendChild(instance);
```

The context currently resolves the foundations in the designated test file and requires locally available Quiet Sans. Generalized cross-file library importing is a later integration step. The local authoring helper creates the master set only if absent; subsequent runs preserve existing masters. Changes to an existing master require an explicit update, rather than silently overwriting a designer's edits.

Status: implemented draft, visual and property checks passed, pending design review. Code Connect is installed but this component has no published mapping yet. The baseline plugin, Wrike input flow and existing campaign boards were not modified. No git commit or push was made.

Next bounded increment: complete the remaining offer parts and coupon contract, then assemble an Offer Lockup from nested instances. CTA, urgency, image/mask and vector families follow before channel modules or campaign mockups.
