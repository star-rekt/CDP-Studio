# SAC Email Studio — Figma plugin

Builds a campaign as **native Figma frames**: text stays text, rectangles stay
rectangles, photographs keep the crop the studio gave them.

## Why a plugin and not the other two routes

Both earlier routes lost something that mattered.

**Dragging SVG in** is an import, not a build. Masks flatten — the punched hole
in the offer tag becomes a solid corner — and where a font is missing Figma
substitutes it and then squeezes the text to keep the original advance width,
which reads as type that has been skewed.

**Driving the Figma MCP** builds properly but runs server-side. Its font list
had 1,949 families and Quiet Sans was not among them, although it is installed
on the designer's machine. Every display line in this brand is Quiet Sans, so
every display line came out substituted — and no choice of Claude app changes
that, because the MCP is the same either way.

**A plugin runs inside Figma.** It has the app's own font list, so a face
installed on this machine is a face it can use. It reads the manifest and the
images from the studio on `localhost`, so nothing is uploaded anywhere and
nothing depends on a connector staying up.

## Running it

```bash
cd sac-email-studio && npm run dev     # the studio, with its server on :5179
cd plugin && npm install && npm run build
```

Then in Figma: **Plugins → Development → Import plugin from manifest…** and
pick `sac-email-studio/plugin/manifest.json`. Run it, choose a campaign, build.

Each build goes on its own new page named for the campaign and the time, so a
rebuild never lands on top of the last one.

## What it tells you

**Every font substitution, once each.** The manifest says what the studio drew
with; the plugin says what this machine had. A weight falls back within the
family before the family is given up, because the wrong weight of the right
face still looks like the brand. If `Quiet Sans 800 → Sofia Pro Black` appears,
install the face or upload it as an organisation font in Figma.

## What it still cannot do

Masks. The punched hole in the offer tag and the gradient scrims over
photographs are not in the manifest, so they are not built. The reference PNG
in an exported folder is what the asset should look like.
