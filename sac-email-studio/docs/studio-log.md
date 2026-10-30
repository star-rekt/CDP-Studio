# SAC Studio app — change log

The app (`/`, `src/studio/`): start or open a campaign, then Plan (each asset type, how many,
how many confirmed), Build (each asset customised and confirmed one by one), Export. It began
as a wireframe beside the old editor (`review.html`) and replaced it. Branch `email-sections` (the email sections have their own log,
`docs/email-sections-log.md`).

| Change | What | Files |
|---|---|---|
| Wireframe | Start page (new campaign from a brief, recent and all campaigns, import), the plan, the review window (copy with fit, the asset, its editing panel, confirm / confirm again), Image and Logo galleries in Local / Figma tabs, upload captions. | `review.html`, `src/review/*`, `src/edit/GalleryTabs.tsx`, `Picture.tsx`, `Media.tsx`, `styles.css` |
| Export | Every asset confirmed: an Export card on the plan -- **Export to Figma** (the plugin file, as the editor's) and **Download PNGs** (every asset rendered with its edits, one zip; new `GET /api/png/:session`). | `src/review/Review.tsx`, `src/session/store.ts` (`downloadPngs`), `server/export.ts` (`pngZip`), `server/index.ts`, `review.css` |
| Zoom | − / % / + / Fit all over the asset in the review window: steps of 25%, the % resets to the fit (an email by width), Fit all shows the whole asset. | `src/review/Review.tsx`, `review.css` |
| Review with AI | A floating button in the review window: Claude reviews the asset on screen (the studio's judge, `server/rules.md`, one call, ~20s) and shows the verdict and its issues, with layer ids read as names. No conversation; Look again asks again. | `src/review/AiReview.tsx`, `review.css` |
| The app | The wireframe becomes the app at `/` (`review.html` and `src/review/` → `src/studio/`; Review → Studio, its asset window → Build; classes `rv-` → `st-`), with Plan · Build · Export steps and the Figma-token prompt (asked once at start). The old editor is deleted (`src/App.tsx`), with the files only it used (`ai/Panel.tsx`, `ai/apply.ts`, `ai/reconcile.ts`, `edit/Marquee.tsx`), its exports (the Copy tab, the Open/New dialogs, `sheetHash`, `exportForFigma`) and 32 classes of its CSS. Its edit operations live on in `edit/useEditApi.ts`. Kept for the new editor's feature list (unused until then): `fontCheck` (missing fonts), `GroupRow` (alignment), `propose` (AI fixes). | `src/main.tsx`, `src/studio/*`, `src/edit/useEditApi.ts`, `src/edit/fieldFit.ts` (was `CopyFit.tsx`), `src/styles.css`, `scripts/check-three-boards.tsx` |

## Rollback
`git revert <sha>` (see `git log --oneline email-sections -- src/review`).
- Wireframe: `bc28755`
- Export, zoom, Review with AI: `841f70d`
