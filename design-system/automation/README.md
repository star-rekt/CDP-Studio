# Standalone campaign automation

Use `plugin/manifest.json`. See `plugin/README.md` and `plugin/RELEASE-CHECKS.md`.

`code-connect/templates` retains published recipe mappings. `runtime/components.ts` and `runtime/parts.ts` re-export the canonical plugin source so those existing source paths remain valid. Code Connect is not required for deterministic plugin execution.

The previous Claude/MCP workflow, raw-scene engine, recovery commands and development bridge are retired from this repository. The system does not execute free-form instructions from a brief.
