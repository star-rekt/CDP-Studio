# Copy fit — change log

Branch: `copy-fit` (off `smart-photo-placement`). One commit per step; `git revert <sha>`
undoes exactly that step. Newest last.

## Step 1 — fields carry their text contract (`6a12d83`)
- `fitText` (`src/model/textContracts.ts`) and Flash's own `fitText`
  (`src/render/templates/flash/textContracts.ts`) now also return a `contract`: key, width
  budget, designed size, minimum size and glyph factor. `measuredContract()` does the same for
  `measureAndFit`. `fitAttr()` puts a contract on a plain element.
- `<Editable fit={…}>` writes it as `data-fit`, plus the template's own text as
  `data-default`.
- 60 call sites in 23 template files pass their contract to the element they size. This was
  migrated by a Sonnet agent and reviewed. Sizes are unchanged.
  - Bump's "EXTRA / 20% OFF" field is sized by the smaller of two fits, so it carries that one's
    contract.
- **Files:** `src/model/textContracts.ts`, `src/render/templates/flash/textContracts.ts`,
  `src/edit/Editable.tsx`, and 23 files under `src/render/`.
- **Revert:** `git revert 6a12d83`.

## Step 2 — copy-fit maths (`61fde25`)
- `src/model/copyFit.ts`: green / yellow / red per field.
  - **Contracted:** green at the designed size, yellow while shrinking ≤ 10%, red past that.
    Multi-line fields are judged by their worst line.
  - **Fixed single line:** red past its room, with 1% / 2 px slack.
  - **Fixed multi-line:** red past the template's own line count.
- `scripts/check-copyfit.ts` (in `npm run check`): exact boundaries agree with `fitText`.
- **Revert:** `git revert 61fde25`.

## Step 3 — Copy panel tab (`7ea35d6`)
- `src/edit/CopyFit.tsx`: a **Copy** tab in the editor panel.
  - Every asset's text fields, with editable text, `chars / ideal · max`, a status colour and a
    note. "Warnings only" filter. Clicking a field shows it on the canvas.
  - Measured on a hidden stage that renders every asset with a read-only edit API, mounted
    only while the tab is open.
- A **new** session opens on the Copy tab.
- **Checked headless on the Alpine20 session:** 31 assets measured. One real red: the launch
  hero's urgency "OCTOBER 24–26" would shrink to 80%.
- **Files:** `src/edit/CopyFit.tsx`, `src/App.tsx`, `src/styles.css`.
- **Revert:** `git revert 7ea35d6`.

## Step 4 — the Copy tab follows the active format tab (`<cf-4 sha>`)
- **Why:** listing every asset in the session (~300 fields) was too long to review.
- **What:** the Copy panel shows only the assets of the format tab that's open (e.g.
  email-hero: 5 assets, 25 fields; hero-desktop: 2 assets, 12 fields), and its total names the
  tab. The hidden measuring stage renders only those assets too, so it's faster.
- **Files:** `src/App.tsx`, `src/edit/CopyFit.tsx`.
- **Revert:** `git revert <cf-4 sha>`.
