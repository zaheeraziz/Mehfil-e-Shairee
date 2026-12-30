# Iqbal Academy import queue

Files in this directory are source transcriptions imported from Iqbal Academy.
The first seven *Bal-e-Jibril* poems were visually compared with printed pages
21-27 (PDF pages 22-28) of the local scan on 2026-06-19. The file records the
exact PDF pages checked for each poem.

Run `npm run import:iqbal-academy` to rebuild the first seven *Bal-e-Jibril*
imports. The script normalizes Unicode encoding variants only; it does not ask
Gemini or OpenAI to rewrite or correct Iqbal's verse. Verified imports are
accepted by the Gemini draft validator but are not automatically published.

## Whole-book imports

`npm run import:book -- bang-e-dra` rebuilds `bang-e-dra-academy-full.json` for
review. `npm run check:import -- content/imports/bang-e-dra-academy-full.json`
checks it offline for missing, repeated, extra or non-verse lines. Add
`--report content/reviews/bang-e-dra-import-review.md` to refresh the review sheet.
The file stays `reviewRequired: true`, so the draft generator ignores it.
