# SAC reusable design system

The existing Figma library contains reusable parts, graphic components, compositions, channel modules and the eight-image starter library. The standalone Bump plugin reuses these components and native recipe/property application code.

- `tokens.json`, `tokens.css`, `typography.json`: foundation source.
- `component-architecture.md`, registries and Figma state: reusable component structure and identifiers.
- `graphics`: original graphic sources and semantic/design grounding.
- `components`, `authoring-helper`, `remaining-system`: library authoring/reference source; these are developer maintenance assets, not the campaign generation entry point.
- `automation/plugin`: the sole active campaign plugin.
- `automation/code-connect`: retained mapping templates; unnecessary at runtime.

Open the library in Figma_Automation_tests (`ioB3sP8LwBiTUPQN7jlF81`). The image-library page is `243:2`. Existing shared components are preserved. The plugin creates new campaign pages rather than rebuilding the library.

Install Quiet Sans and Sofia Pro for native desktop use. The cloud Figma runner does not expose Quiet Sans; automated checks do not constitute full-campaign visual approval. See the plugin release checks for current acceptance status.
