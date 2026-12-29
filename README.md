# 化学 360 · Chemistry 360

42 chemical reactions for children (EN / 中文 / both): 3D bench experiment, x-ray particle view, atom view
(bonds break and form), mix lab, theory + evidence + source per reaction, quiz, safety page. Built 29 Dec 2026.

- The installable app is at the repository root (`index.html` holds everything). Turn on GitHub Pages for `main`, root, to host it.
- `data/reactions.js`, `data/species.js` (molecule models), `data/sources.js` (outside page per reaction, 'eq' or 'obs').
- `src/`: `lab.js` (3D), `app.js` (pages), `index.html`, `style.css`.

Build: `npm i three@0.169.0 esbuild@0.24.0`, set `NODE_MODULES`, `python3 -I tools/build.py` (needs Pillow). It writes `app/`; copy those files to the root.
Check equations: `node tools/check.mjs`. Screen tests: `test/run.cjs`, `test/pages.cjs` (playwright + @sparticuz/chromium, paths inside).

Rules: no explosive/toxic/drug methods and no amounts for hazardous mixes; dangerous mixes only as "never mix".
Not checked: history/uses/evidence wording line by line; 12 reactions matched on observations only; 3D is illustrative;
not tried on a real phone.
