# Review flow — change log

The review page (`review.html`): start or open a campaign, its plan (each asset type, how many,
how many confirmed), each asset reviewed and confirmed one by one, then export or the full
editor. Branch `email-sections` (the email sections have their own log,
`docs/email-sections-log.md`).

| Change | What | Files |
|---|---|---|
| Wireframe | Start page (new campaign from a brief, recent and all campaigns, import), the plan, the review window (copy with fit, the asset, its editing panel, confirm / confirm again), Image and Logo galleries in Local / Figma tabs, upload captions. | `review.html`, `src/review/*`, `src/edit/GalleryTabs.tsx`, `Picture.tsx`, `Media.tsx`, `styles.css` |
| Export | Every asset confirmed: an Export card on the plan -- **Export to Figma** (the plugin file, as the editor's) and **Download PNGs** (every asset rendered with its edits, one zip; new `GET /api/png/:session`). | `src/review/Review.tsx`, `src/session/store.ts` (`downloadPngs`), `server/export.ts` (`pngZip`), `server/index.ts`, `review.css` |
| Zoom | − / % / + / Fit all over the asset in the review window: steps of 25%, the % resets to the fit (an email by width), Fit all shows the whole asset. | `src/review/Review.tsx`, `review.css` |
| Review with AI | A floating button in the review window: Claude reviews the asset on screen (the studio's judge, `server/rules.md`, one call, ~20s) and shows the verdict and its issues, with layer ids read as names. No conversation; Look again asks again. | `src/review/AiReview.tsx`, `review.css` |

## Rollback
`git revert <sha>` (see `git log --oneline email-sections -- src/review`).
- Wireframe: `bc28755`
- Export, zoom, Review with AI: `841f70d`
