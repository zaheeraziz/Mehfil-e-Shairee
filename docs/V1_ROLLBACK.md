# V1 end-to-end rollback

The immutable Urdu-only recovery point is Git tag `v1.0.0`, commit
`7532ea34e44c8cb1a144c2756f2e509378ea5fd9`.

## Before every production change

1. Export the live observability workbook and its six operational sheets.
2. Store the export encrypted outside this public repository.
3. Record the backup timestamp and secure location in a private release record.
4. Run the release verifier against the intended code/content manifest.

```bash
npm run verify:release -- releases/v1.0.0.json
```

## Code and content rollback

Do not reset or force-push `main`. Create a recovery branch from the tag:

```bash
git switch -c recovery/v1.0.0 v1.0.0
npm run build:readings
npm run build:delivery-plan
npx -y @google/clasp push --force
```

The Apps Script project currently uses a HEAD deployment, so pushing the tagged
`gmail-delivery` source is the exact deployment recovery mechanism.

## Production-state rollback

1. Disable the `sendDailyReading` trigger before restoring anything.
2. Take a fresh emergency export of the current workbook.
3. Restore `Reading Queue`, `Delivery Plan`, and `Content Pipeline` only when
   their schema or content must return to V1.
4. Preserve `Delivery Log`, `Recipient Status`, and `Unsubscribed` by default.
   Replacing these with older copies can resend poems or re-enable unsubscribed
   recipients.
5. Reconcile sent reading IDs from the current Delivery Log against the restored
   67-reading library.
6. Send an owner-only preview and status report.
7. Confirm the next unread poem and active-recipient count.
8. Re-enable the daily trigger only after every check passes.

## Returning main to V1 behavior

After production is stable, revert the Farsi feature merge through a pull
request. Keep the recovery branch for the incident record, then delete it after
the revert is merged and verified.

## Live backup status

The public manifest deliberately contains no subscriber data or observability
spreadsheet ID. The verified V1 live-state backup is stored under the
Git-ignored `backups/live-state/v1.0.0/2026-08-10/` directory. Its checksum and
required sheet list are recorded in `releases/v1.0.0.json`.
