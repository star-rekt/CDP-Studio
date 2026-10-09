# SAC Email Studio — Figma plugin

Builds a campaign as **native Figma frames**: text stays text, blocks stay
shapes, and a photograph can be swapped without rebuilding the asset around it.

Built on the pattern in `meta_ads_template_image_v1/figma-plugin`, which had
already settled the important questions.

## Why a plugin, and why a file

Three routes were tried. The first two each lost something that mattered.

**Dragging SVG in** is an import, not a build. Masks flatten — the punched hole
in the offer tag becomes a solid corner — and where a font is missing Figma
substitutes it and then squeezes the text to keep the original advance width,
which reads as type that has been skewed rather than as the wrong typeface.

**Driving the Figma MCP** builds properly but runs server-side. Its font list
held 1,949 families and Quiet Sans was not among them, although it is installed
on the designer's machine. Every display line in this brand is Quiet Sans, so
every display line came out substituted — and no choice of Claude app changes
that, because the MCP is the same either way.

**A plugin runs inside the app**, so the fonts are the ones the designer has.

And it takes a **file**, not a fetch. `networkAccess` is `none`: everything
travels inside the `.figma.json` — layers, photographs as base64, vector marks
as SVG. Nothing has to be running, there is no port to agree on, and a campaign
can be mailed, archived, or opened next year.

## Running it

```bash
cd sac-email-studio && npm run dev        # studio, server on :5179
cd plugin && npm install && npm run build
```

Figma → **Plugins → Development → Import plugin from manifest…** → pick
`sac-email-studio/plugin/manifest.json`.

Get the campaign file from the studio's **Export for Figma**, or straight from
`http://localhost:5179/api/figma/<campaign>`. Choose it in the panel and build.

## A missing font stops the build

It does not substitute. Substituting is precisely how a campaign ends up
looking wrong without anyone being told — the last route announced it only by
the type coming out visibly squeezed. A designer missing Quiet Sans needs to
install Quiet Sans, not receive an approximation:

> Missing font: Quiet Sans 800. Install the licensed face on this machine, or
> ask an admin to upload it as an organisation font in Figma, then run this
> again. Nothing was built — substituting a face would change the design
> without saying so.

Alternative spellings of the *same* weight are tried first — `ExtraBold`,
`Extra Bold`, `Ultra Bold` — because those are the same design. Falling back to
a lighter weight is not.

## What it does that the other routes could not

- **All or nothing.** If any frame fails, every frame and the page are removed.
  A half-built page is worse than none, because it looks finished.
- **Photographs keep their crop.** The file gives the visible box and, apart
  from it, where the picture must be drawn to cover that box at its own aspect.
  Asking Figma to FILL the box instead is what skewed every photograph.
- **Photographs are replaceable.** Each is a clipping frame holding the picture
  as its own node, named *Replace this photograph* — select it, swap it, the
  asset holds.
- **Vector marks stay vectors.** An SVG arrives as editable paths through
  `createNodeFromSvg`, so a brand mark can be recoloured rather than replaced.
- **Identity in the file.** Each frame carries the campaign, the asset and the
  revision in plugin data, so a board can say where it came from and which
  version it is.
- **Groups.** Consecutive layers sharing a group name are grouped in place,
  never rearranging the stacking order.

## What it still cannot do

Masks. The punched hole in the offer tag and the gradient scrims over
photographs are not in the manifest, so they are not built. The reference PNG
in an exported folder is what the asset should look like.
