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
