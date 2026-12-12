# Checkpoints
1. Verified tagged base and created development branch. Added five development documents. All 35 baseline tests passed. No live test environment assumed. Next implement pure replay, then integrate and simulate.

2. Added progression.js, progression.test.cjs, development/{fixtures.cjs,simulate.cjs,BALANCE.md}, updated decisions and logs. 43 tests passed including replay, caps, closed weeks, protection and peak retention. 18 simulation runs. Pending browser, database and sync integration. Next wire immutable facts to update and restore.

3. app.js, sw.js, index.html, sync-core.mjs, sync-client.mjs, firestore.rules, smoke-test.cjs, reliability.test.cjs and progression.test.cjs integrate persisted inputs, new custom kinds, versioning and offline cache. Verified synthetic merge, abort, schedule, migration, restoration. Next build progression interface and verify browser behavior. Firebase rule template changed only in development.

4. Integrated dashboard, Rank page, history pagination and recovery forms in progression-ui.js, app.js, forge-ui.css, index.html and sw.js. Loaded UI in smoke-test.cjs and reliability.test.cjs and exercised protection. No live browser verification. Next review calendar, duplicate and warning edge cases and verify final branch.

5. Stage A implementation complete. Updated README.md, progression.js, progression-ui.js, progression.test.cjs, pwa.test.cjs and development records plus simulate.cjs and BALANCE.md. Resolved duplicate conflict credit, offset-free timestamps, rest eligibility, warning accuracy and event hooks. Verified 51 Node tests in three zones and 157-week simulations. See TEST_RESULTS.md for unverified environments. Next action is branch review only. No Stage B or release authorization.

B1. Link all 49 existing exercises, eight new movements and seven cardio modes to versioned profiles. Files include athlete-db.js, athlete.test.cjs, app.js, sw.js, index.html, smoke-test.cjs, reliability.test.cjs, development/DEVELOPMENT_PLAN.md and development logs. 53 Node tests passed including all 51 prior checks. No browser or cloud verification. Next · Implement AP scoring, ranks, maintenance and simulations.

B2. Implement six-attribute AP replay, titles, maintenance and simulations. Files include athlete.js, athlete.test.cjs, progression.js and development/athlete-*.cjs, ATHLETE.md, ATHLETE_BALANCE.md and development logs. 67 Node tests passed and Stage A simulation output matched byte for byte. AP views and persistence integration pending. Next · Wire activation and immutable custom profiles into local saves, restoration and the exercise editor.

B3. Persist activation and custom scoring snapshots with backup and offline support. Files include app.js, athlete-ui.js, progression.js, index.html, sw.js, forge-ui.css, reliability.test.cjs, athlete.test.cjs and smoke-test.cjs and development logs. 71 Node tests passed, including upgrade, aborted writes, metadata edits and two-device convergence. Both simulation reports reproduced exactly. Browser and live Firebase unverified. Next · Build dashboard and athlete profile, detailed histories, exercise and completion feedback.
