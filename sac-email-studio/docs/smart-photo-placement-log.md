# Smart photo placement — change log

Branch: `smart-photo-placement` (off `studio-restored-oct12-phased`). One commit per step;
`git revert <sha>` undoes exactly that step. Newest last. Not shipped to the SAC-Studio
mirror until reviewed on the web dev servers.

## Step 1 — on-device photo analysis + cache (`327e56f`)
- **What:** each photo is analysed once in the studio (MediaPipe EfficientDet-Lite0 +
  BlazeFace, saliency fallback). No AI calls. Results are cached by src hash on the server.
  Uploaded photos are analysed in the background as soon as they're added. Nothing reads
  the analysis yet, so on-screen behaviour is unchanged.
- **Files:** `src/model/analysePhoto.ts` (new), `server/photoAnalysis.ts` (new),
  `server/index.ts` (`GET /api/photo-analysis`, `PUT /api/photo-analysis/:hash`),
  `src/App.tsx` (upload hook), `public/models/*.tflite` (new, 7.5 MB),
  `package.json` / `package-lock.json` (`@mediapipe/tasks-vision@1.1.1`, exact).
- **Runtime data:** `data/photo-analysis.json` (dev) or `~/Documents/SAC_Studio/photo-analysis.json`
  (desktop). Safe to delete at any time; photos are re-analysed on demand.
- **Revert:** `git revert 327e56f`, then `npm install` to drop the package.
