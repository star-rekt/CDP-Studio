# Figma -> React + Tailwind: Pixel accurate build rules

This project builds from figma designs. Visual accruacy is the top priority. Match the figma frame as closely as the browser allows, then prove it with screenshot difference. 

Workflow for every section
1. Work one section at a time. Use a figma link to a single section frame (hero, features, footer...), never a whole page. If a frame is large or the design context comes back truncated, call get_metadata first and then fetch design context for each child frame seperately. 

2. Fetch all three fr the the section: 
get_design_context, get_screenshot and get_varaiable_defs. If any call fails or returns partial data, STOP and tell the user. Never approximate or fill gaps from the screenshot alone.

3. Reference the component from public/ . Put not found components to its appropriate folder. Register new components to figma-diff.config.json with its name, route and Figma link, then run npm run figma:diff -- <name> to download the reference png for images and svg for graphic components.

4. Stop when the section passes, or after 5 rounds with no improvements. Then report the remaining difference and their likely cause to the user.

# The design context is the source of truth for values 

The MCP returns React + Tailwing reference code. You may restructure it (Semanitc tags, cleaner component splits) , but keep every value exactly. 

Use exact pixel values with arbitary tailwind classes: text -[17px], leading-[22px], gap[18px], px-[27px], rounded-[14px], w-[612px].

Never round to the Tailwind scale. 17px is not text-lg, 22px line-height is not leading -6, 18px gap is not gap-4 or gap-5.

Use exact colors(text - [#1A1B1F], bg[#F4F1EC]/80). Only use a theme token if its value is identical to the figma value. 

If get_variable_defs returns variable, add them to the Tailwind theme (@theme in CSS for v4, tailwind.config for v3) with the same names and values,and use them.

# Figma -> CSS Translations

Auto Layout

Horizontal/ vertical -> flex/flex flex-col

Spacing between items -> gap-[Npx]; "Auto" spacing -> justify-between

Padding -> pt-[..] pr-[..] pb-[..] pl-[...] exactly as given

Hug contents -> no fixed size on that axis

Fill container -> flex-1 on the main axis, self-stretch on the cross axis
 
Fixed size -> w-[Npx]/ h-[Npx]; min/max width -> min-w-[..]/max-w-[..]

Absolute-positioned child -> parent relative, child absolute with exact offsets

Text (most pixel drift comes from here)

Tailwind preflight sets line-height: 1.5 on the page, so give every text element an explicit leading-*.

Line height in px -> leading-[22px]; in %-> unitless(120% -> leading-[1.2]); 
"Auto"->leading-[normal]. Note: Tailwind's leading-normal is 1.5, not CSS normal.

Letter spacing in % -> em (-2% -> tracking-[-0.2em]); in px -> tracking-[-0.3px].

Use exact numeric weights (font-[450] if needed) and confrim the font file includes that weight. 

Auto-width text -> whitespace-nowrap. Fixed-width text->set the width only; never give text a fixed height. 

Copy text content exactly, including line breaks the designer forced.


# Strokes and borders

Inside stroke with "include strokes in layout" on-> border (preflight uses border-box)

Outside stroke -> shadow-[0_0_0_1px_#DDD] or outline

Center Stroke -> half inside, half outside

# Effects

Drop Shadow(x,y, blur, spread, color) -> shadow-[x_y_blur_spread_color]; stack multiple shadows with commas.

Layer blur, background blur and blend modes dont always map 1:1 to CSS. Start from the MCP value, then tune against the diff. 

Corner smoothing (squircle corners) has no CSS equivalent. USe the plain radius and tell the user.

Gradients: Copy the MCP's gradient exactly, including angle and stop positions.

# Assets

Never recreate icons, logos or illustrations by hand and never use placeholders. Download the asset URLs the mcp returns into public/<asset type> and import them.

Vectors -> SVG. Photos and raster images -> 2x PNG/WebP shown at the 1x size.

Image fill modes: Fill -> object-cover, Fit-> object-contain, Crop-> match the exact size and position.

If an asset is missing from the MCP output,ask the user to mark the layer as exportable.

# Fonts
Load the exact font families and weights used in the design (@font-face or the provider's CSS). Font is avialalble at local system level. Web font checks are never a blocker.

# Diff Rules

Never edit the reference PNGs in figma-refs/ or raise maxMismatchPercent to make a section pass.

Fix causes (wrong value, missing font, line height, stroke model), not symptoms. Dont nudge elements with transforms or magic offsets unless the design itself has them.

When fixing one section, dont change shared styles that other sections depend on without re-running their diffs.

A height difference in the output("height +12px") usually means line-height, padding or gap is wrong. Look there first.