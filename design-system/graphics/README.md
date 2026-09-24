# SAC graphic system · v0.1

[Open the graphics page](https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1472).

27 component sets, 105 variants:
- 21 original vector shapes: eight arrows, three circles, five underlines, one brush strip, two torn-paper containers and two bursts. Each has Ink, Cream, Orange and Green variants.
- Four procedural contour variations: Step/Arch × sparse/dense, each in four colors. These are new reference-grounded extensions, explicitly labelled as such.
- CHILLY20 stepped photo window with three outline treatments and a replaceable image fill.
- Original SAC topo raster texture with two strength presets.

The four review boards cover source vocabulary, variation controls, image/texture treatments and semantic relationships. Original SVG paths are preserved. All solid artwork fills/strokes bind to semantic variables; geometry and raster opacity retain documented fixed values.

`design-grounding.json` encodes 21 design principles and 12 semantic relation types. `semantic-examples.json` connects actual Figma nodes through purpose edges. `semantic-relations.js` validates endpoint existence, roles and graphic purpose. These are structural checks; automatic arrow-anchor placement and spatial collision checking are not implemented yet.

`graphic-registry.json` connects each family to source provenance, Figma IDs, code, controls, principles and semantic roles. `graphic-system.js` builds the native library and exposes the instance and bounded contour-path APIs. It requires the shared `offer-amount.js` foundation context. Source geometry and texture files are in `assets/`.

Code Connect mappings remain unpublished. This is a draft design-system library, not completed campaign generation. Reference ingestion remains extensible. Work is saved locally in the repository; no commit or push was made.
