# FORGE 1.7.0 · release gates

Hold production. A candidate commit does not grant deployment approval.

| Gate | State | Evidence |
|---|---|---|
| Balance | Passed | E1, 20 profiles × 208 weeks. See FINAL_BALANCE_REPORT.md |
| Synthetic migration | Passed | E2 exercised legacy schema 1 with no progression facts, current schema 1, two restores and identical-record merge |
| Malformed data | Passed | Invalid cloud records rejected before writes, failed storage suppresses success notice |
| Owner backup | Blocked | Production signaled download initiation. No independently readable file was returned. Confirm a private, recent file outside the browser on each device with unique data |
| Live rules and cloud | Blocked | Existing 1.6 Synced status observed. Verify owner-only access and progressionFacts, unauthorized denial, authenticated round trip and reconnect in an authorized test environment. Never publish the placeholder UID |
| Installed browser | Blocked | Candidate unavailable to the browser. Confirm upgrade, offline cold start and durable workout on a test copy |
| Physical iPhone | Not executed | Check portrait and landscape, safe-area keyboard input, timer through backgrounding, results dismissal and installed relaunch |
| Production | Not executed | Wait for explicit approval of the tested commit after release gates pass |

## Migration evidence
E2 used two workouts and one each of program, custom exercise, favorite exercise, favorite food, custom food, meal, food log, sleep, cardio, body, goal and illustration, plus settings. All source arrays matched after the new activation fact was excluded. The image test uses a mock JPEG data URI. Derived totals were 345 competitive and lifetime XP, STR 96 AP, END 98, AGI 4, zero other AP, two personal records and five achievements. No earlier objectives, discipline or penalties appeared. Restoring twice and comparing an identical remote snapshot produced no duplicate credit, uploads or conflict copies. This fixture uses the application validators, IndexedDB doubles and merge logic. It does not certify the owner's file or a live database.

Display preferences are device-local. Exercise images and active sessions are in JSON backups and stay outside Firestore. Progression replays from source records and facts. Presentation acknowledgements are transient, with no boot backlog.

## E3 · automated candidate checks
Node 24.24.0, `node --test *test.*` · 125 passed, zero failed, skipped or cancelled. The worker tests use real shell files with mocked CacheStorage and network events. Failed downloads and mismatched version markers reject installation. The existing worker retains its cache until activation. Core routes and manifest icons resolve offline in the harness. Settings, HTML, shell and sync import agree on 1.7.0. No forced activation. The version guard samples the index and app entry point and does not authenticate every asset.

### Performance and free-tier headroom
Run `node development/release-bench.cjs` from the root. The 32 cached URLs total 421,145 raw bytes including duplicate paths. A single 208-week Balanced fixture contained 2,913 flattened sync rows and 1,577,875 JSON bytes before Firestore overhead. Five CPU-only full projections took 173, 240, 258, 280 and 345 ms sorted, median 258 ms. These are server-side Node measurements, excluding DOM, painting, device storage and network. Real notes, daily briefs, tombstones and extra sets can increase sizes. Test typing and saving on phone with long histories.

Each completed collection pull can read the entire history. At this fixture size 17 pulls consume 49,521 item reads before metadata, transactions and other devices. See [Firestore quotas](https://firebase.google.com/docs/firestore/quotas). Check actual usage before enabling ongoing sync. If exhausted, keep local data and pending edits, export a private backup and retry after reset. Do not enable billing. Local-only updates now avoid the sync comparison copy. Signed-in offline edits still queue. Cloud record limits use encoded UTF-8 bytes.

## E4 · release decision on 12 December 2026
**HOLD**. E3 runtime 0fa7965daf712ce537f216c6bcaad27879b04828. E4 contains release records only. No known failing automated checks. The following evidence remains outstanding.

| Priority | Required evidence or residual limitation |
|---|---|
| Critical gate | Validate readable private JSON from every device with unique data. Check schema, counts and recent records in an isolated offline restore. Preserve originals. |
| High gate | In an authorized isolated environment, verify owner-only rules with two authenticated clients, including denied access for others. Create a test activity offline, reconnect, resolve a concurrent edit and verify facts, totals, medals, pending queue and restart on both clients. Save previous rules privately. Live changes require separate permission. |
| High gate | Serve the stable and candidate builds successively under one isolated scope with Firebase disabled. Keep a session open through update, close all windows, reopen online and verify 1.7.0. Disconnect, cold launch, log and reload. Check no missing or repeated records. Local Chromium was unavailable and the remote browser could not reach the isolated server. |
| High gate | On a physical iPhone test Safari and Home Screen modes, keyboard and safe areas, orientation, background timer recovery, long-history responsiveness, focus return, reduced motion and skip. Record iOS version, frame stalls and any clipped controls. |
| Medium | Full pulls and long replays scale with history. Review actual Spark usage and device latency before rollout. |
| Low | Haptics depend on browser support. An interrupted celebration can be missed while the ledger retains credit. |

After evidence is recorded, compare the proposed release tree against E3, retest affected behavior for any runtime change, and obtain explicit authorization naming the production commit. Follow [recovery instructions](ROLLBACK.md) for a failed rollout. No tag, merge, production publication or rules update is authorized by this checklist.
