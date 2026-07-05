# Poetry-App Context

Last updated: 2026-07-05

## Project

Path: `/Users/iremsalam/Documents/AI-Projects/Poetry-App`

GitHub remote:

```text
origin https://github.com/zaheeraziz/Mehfil-e-Shairee.git
```

This is the Iqbal / Mehfil-e-Shairee daily poem delivery project. Do not confuse it with Deal-Finder or the old accidental `/Users/iremsalam/Documents/Urdu Poetry` folder.

## Current State

- The app delivers one complete annotated Iqbal poem per day through Google Apps Script and Gmail.
- The live Apps Script project is `Roz-e-Iqbal Delivery`.
- The local repo is linked to Apps Script through `.clasp.json`.
- `gmail-delivery/Code.gs`, `gmail-delivery/Readings.gs`, and `gmail-delivery/appsscript.json` were pushed successfully with `clasp`.
- Current approved delivery queue: 34 readings.
- Full Bal-e-Jibril import: 179 entries.
- Remaining after current queue: 145 entries.

## Recent Commits

- `d559ac8 Add next ordered Bal-e-Jibril delivery batch`
- `809d3d1 Add Apps Script deployment link and queue auto-sync`

## Important Delivery Detail

The Google Sheet `Reading Queue` is the live source when present. `Code.gs` now calls `ensureReadingQueueSheetCurrent_()` before daily sends and status reports, so when `Readings.gs` grows, the live sheet queue is automatically extended from the generated library.

This was added so the user does not need to manually paste code or manually run `setupReadingQueueSheet` after new batches.

`clasp run` currently cannot execute functions because the script is not configured as an API executable:

```text
Script function not found. Please make sure script is deployed as API executable.
```

This does not block the daily trigger. It only blocks terminal-triggered function runs.

## Content Pipeline

Primary files:

- `content/approved-readings.json`
- `content/delivery-plan.json`
- `content/drafts/`
- `content/imports/bal-e-jibril-academy-full.json`
- `data.js`
- `gmail-delivery/Readings.gs`
- `gmail-delivery/Code.gs`

Useful scripts:

```bash
npm run draft:check -- <reading-id>
npm run draft -- <reading-id>
npm run draft:batch -- --import <import-file-stem>
npm run promote:range -- --start <n> --count <n> --name <file-stem>
npm run repair:imports -- content/imports/<file>.json
npm run build:readings
npm run build:delivery-plan
npm run tokens
```

## Latest Batch

The latest batch added sequences 18-34 from Bal-e-Jibril part 02.

Source sequence was preserved. The user explicitly wants poems delivered in book order because the order reflects topic/time/context of Iqbal's writing.

Two import repairs were needed:

- part02-01: moved Persian epigraph out of poem lines, removed footnote/separator artifacts, restored final line.
- part02-13: removed duplicated title line and restored final line from the official Iqbal Academy page.

Validator improvements:

- Allows Urdu/Arabic orthographic variants for difficult-word presence checks:
  - `ں` -> `ن`
  - `ة/ۃ` -> `ہ`
  - `ے` -> `ی`
  - connective `و` phrases are accepted only when all components occur in the couplet.

## Current Queue Boundary

Sequence 17:

```text
یارب! یہ جہان گزراں خوب ہے لیکن
```

Sequence 18:

```text
ا علےحضرت شہید امیرالمومنین نادر شاہ غازی رحمتہ اللہ علیہ کے لطف و کرم سے نومبر1933ء میں مصنف کو حکیم سنائی غزنوی رحمتہاللہ علیہ کے مزار مقدس کی زیارت نصیب ہوئی ...
```

Sequence 19:

```text
یہ کون غزل خواں ہے پرسوز و نشاط انگیز
```

## Remaining Book Count

Remaining entries after the 34-reading queue: 145.

Breakdown:

- `part02`: 43
- `part03`: 1
- `part04`: 39
- `part05`: 1
- `part06`: 59
- `part07`: 1
- `part08`: 1

Next remaining entry after the current queue:

```text
یہ دیر کہن کیا ہے، انبار خس و خاشاک
```

## Operational Notes

Actual delivered status is in the Apps Script observability spreadsheet, not local JSON.

Relevant Google Sheets created/used by Apps Script:

- `Reading Queue`
- `Delivery Log`
- `Delivery Plan`
- `Content Pipeline`
- `Recipient Status`
- `Unsubscribed`

To answer “what delivered today?” check the latest row of `Delivery Log` or the `Content Pipeline` tab. Local files only know planned order.

## Auth / Deployment

Clasp auth is set up for:

```text
zaheer.aziz@gmail.com
```

Apps Script API had to be enabled at:

```text
https://script.google.com/home/usersettings
```

Deploy command:

```bash
npx -y @google/clasp push --force
```

Last deployment succeeded:

```text
Pushed 3 files:
gmail-delivery/appsscript.json
gmail-delivery/Code.gs
gmail-delivery/Readings.gs
```

