# SAC Campaign Builder

The active plugin is **design-system/automation/plugin**. After building, import its `manifest.json` into Figma desktop. Runtime use requires no Claude, MCP, local server or model API key.

- Inputs: Wrike API token + project permalink, or independent pasted brief.
- Output: three deterministic SAC Bump campaign alternatives, reusable components with editable campaign slots, and a campaign checklist/copy handoff.
- Current target: Figma_Automation_tests, using its existing SAC component library and installed original reference fonts (Quiet Sans, Sofia Pro, Flama; optional PestoFresco).
- Missing product cutouts, brand logos, SKUs, destinations and unrecognized brief sections stay unresolved; placeholders are not completed assets.

Read **design-system/automation/plugin/README.md** for installation, development and supported scope. Read **RELEASE-CHECKS.md** in the same folder for verified checks and remaining native limitations. Current release: **1.0.0-rc.13**. Reference-led, controlled-recombination and high-exploration selection now drive the production plugin. Native GT/CB and paper/stepped-image geometry samples were verified; full-campaign desktop visual acceptance remains pending.

## Build from a fresh checkout

Use Node.js 24 LTS. From `design-system/automation/plugin`:

```sh
npm ci
npm run check
npm run package
```

`check` builds the plugin, checks TypeScript and runs the tests. The build regenerates `dist/`, embedded image data and brand-artwork JSON from the committed source assets. These generated files are ignored. `package` creates a local importable ZIP under `release/`, also ignored. Import the built `manifest.json` in Figma desktop.

The plugin currently targets the existing SAC library in Figma_Automation_tests. First-time shell installation also needs the supplied reference page in that file. This is not yet a portable plugin for arbitrary Figma files. See the plugin README for fonts and library dependencies.

## Repository layout

- `design-system/automation/plugin`: one standalone plugin source; build the local distribution before importing.
- `design-system/automation/code-connect`: retained component mapping templates; optional for maintenance and not used at runtime.
- `design-system/automation/runtime`: compatibility exports preserving existing Code Connect source paths.
- `design-system`: reusable foundation tokens, graphics, component architecture, registry and library-authoring source.
- `SAC Style Guide 2`: original brand reference assets.

The duplicate original generator, model integrations, MCP server, raw-scene recovery, experimental generation routes and old automation audit packages have been archived outside this repository. Existing Figma artwork and component masters were not deleted. Nothing has been committed or pushed by this packaging step.
