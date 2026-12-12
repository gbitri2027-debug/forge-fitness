# FORGE 1.6.0 release checks

This candidate belongs on `forge-v1.6`. The current stable source is [1.5.0 at 43b85d2](https://github.com/gbitri2027-debug/forge-fitness/commit/43b85d25e9daa3dfd59444371169f2e6b9ccdcb4). Keep production on that revision until the checks below pass and the owner explicitly approves deployment.

## Before testing

1. On each device with real data, use the existing app's **Settings → Export complete JSON backup**. Save each file outside the browser. Confirm each file opens, has a nonempty data section where expected, and includes any saved exercise illustrations. Keep it private. Do not restore into production as a test.
2. Use a clean test profile, a separate local origin and synthetic records. In disposable copies of both revisions replace the contents of `firebase-config.js` with `window.FORGE_FIREBASE_CONFIG = null;` before opening them. Never commit those test configurations. Keep the same test origin, port and path for both revisions.
3. For desktop testing, run `python3 -m http.server 8080 --bind 127.0.0.1` from the test copy and open `http://localhost:8080/`. On an iPhone use an isolated trusted HTTPS test origin or a local server running directly on the phone at localhost. A plain HTTP LAN address cannot verify service worker behavior. Never use the production Pages URL for test records.

## Manual mobile and offline checks

- In the test copy of 1.5.0, install the app, add a workout, a food, a body record, settings and a small image. Export a test backup. Keep an unfinished workout.
- Serve the candidate at the same test origin. Reopen online, allow installation to finish, close all FORGE tabs and installed app windows, then reopen. Check Settings shows 1.6.0. Compare record IDs and values, preferences, the image and the unfinished workout. Check Safari and the installed app separately.
- Check every navigation destination, keyboard, dialogs, numeric entry, safe areas and tap targets in both orientations. Check for unwanted zoom and horizontal panning. Inspect Safari's console for errors.
- Complete and edit a set, use the rest timer, log a saved meal, body measurement, cardio and sleep. Check charts. In airplane mode reopen the installed app, edit locally, close and reopen. Check persistence. Test JSON restore only with synthetic data.
- For authenticated sync, use an isolated Spark test project with equivalent owner restrictions already in effect and a test owner account. Use only its public web configuration in a separate disposable copy. Sign in, review first sync, go offline, add one test record, reconnect and verify it appears once on a second test client. Confirm pending changes clear. Do not link this profile to production. If a safe project is unavailable, leave this gate open.

## Firebase owner check

In the production Firebase Console verify Spark, compare the owner's Authentication UID locally with the published Firestore owner restriction, and check for other overlapping grants. Use the Rules Playground against the published text with no draft edits. Substitute the UID privately. Do not publish rules or share IDs, tokens, backups or screenshots with personal details.

| Simulated request | Expected |
|---|---|
| Owner gets `users/OWNER/items/rc-check` or `users/OWNER/meta/activity` | Allow |
| Signed out or different UID gets either path | Deny |
| Different UID gets `users/OTHER/items/rc-check` with its own UID in the path | Deny |
| Owner gets `users/OTHER/items/rc-check` | Deny |
| Signed out or other UID tries to create an item for OWNER | Deny |
| Owner deletes an item directly | Deny |

Use a valid synthetic create payload for the negative write test so invalid fields do not mask an access problem. For example, use the fields below with the same simulated document and change only authentication. The owner should be allowed to create it in the simulator.

```json
{"kind":"bodyRecords","entityId":"rc-check","value":{"id":"rc-check","date":"2026-01-01","weight":80},"deleted":false,"rev":1,"editedBy":"test"}
```

The repository contains a placeholder rules template. It cannot establish deployed permissions. Stop if any result differs. Do not publish the template.

## Release and rollback

After tests, owner backup confirmation and explicit approval, merge the verified candidate into main, tag the merged commit v1.6.0, and verify Pages and the installed app. No database upgrade or Firestore rules deployment is part of this release.

If rollback is needed, stop editing, export a fresh backup on each device, and disconnect sync before reverting. Restore the stable source tree at the revision above in a new revert commit, preserving unrelated changes and history. Check that the stable service worker is served. Close all app windows, reopen online and verify 1.5.0, record counts, preferences and illustrations, then reopen offline. Do not clear site data, delete IndexedDB or automatically import an older backup. Keep sync disconnected until differences and pending edits have been reconciled. A code rollback cannot undo cloud writes.
