# Verification
Baseline v1.6.0 · Node 24.24.0 · node --test *test.* · 35 passed, zero skipped or failed.
Checkpoint 2 · 43/43 Node tests. Corrected a test that expected a level at negative XP. Simulation outputs in BALANCE.md.
Checkpoint 3 · 47/47 Node tests including two-device pure merge and IndexedDB doubles. Updated Settings version assertion and corrected inclusive day-28 fixture. No live cloud writes.
Checkpoint 4 · UI harness confirmed source display, protection form, persistence and early end. Real Chrome launch aborted, localhost binding denied and local file preview blocked. No mobile or visual pass claimed.

## Stage A final
Run from the root with Node 24.24.0. No dependency installation.
- node --test *test.* returned 51 passed, zero failed, zero skipped independently with TZ=Europe/Rome, America/Los_Angeles and Asia/Tokyo. The smoke script is counted as a single suite entry.
- node development/simulate.cjs produced identical BALANCE.md output across all three zones. Nine profiles, each with and without hypothetical future rewards, 157 full weeks. A 12-week interruption caused one demotion and 15,552 XP loss. The protected equivalent lost zero XP. Both recovered secure status.
- git diff --check clean. PWA cache checks use a worker double. Node VM tests exercise form submission, rank display, backup validation, simulated storage aborts and sync. No actual user records used.
- Not verified in real Safari, installed iPhone PWA, desktop browser, authenticated Firestore or live rules simulator. Before release, use the isolated release procedure with synthetic fixtures and a test-only owner. Check mobile overflow, break controls, cached reload, restoring old JSON, cross-device convergence and permission rejection. Do not point a development build at production. No deployments.

B1 · 53 Node tests passed including all 51 prior checks. No browser or cloud verification.

B2 · 67 Node tests passed and Stage A simulation output matched byte for byte. AP views and persistence integration pending.

B3 · 71 Node tests passed, including upgrade, aborted writes, metadata edits and two-device convergence. Both simulation reports reproduced exactly. Browser and live Firebase unverified.

B4 · 74 Node tests passed. Static synthetic preview generated and 12 internal links verified. Visual browser, real iPhone and live authenticated sync gates remain.

## Stage B final verification
- Node 24, node --test *test.* · 78 passed, zero skipped or failed in each of Europe/Rome, America/Los_Angeles and Asia/Tokyo. Includes smoke as a single suite entry. Node syntax checks and git diff --check clean.
- Both simulation scripts reproduced their checked-in Markdown exactly under all three timezones. Stage A baseline unchanged. Stage B covers 13 profiles for 157 weeks and a 312-week Balanced replay. No production data.
- Synthetic Node replay of a 157-week Balanced ledger (3,297 transactions) took about 25–40 ms per run here, including XP. This does not predict mobile performance.
- HTML preview uses a synthetic 52-week fixture and the real view functions. Verified 12 internal links against seven section targets. Static snapshot only. No successful live browser, real iPhone PWA, authenticated Firestore or live rules checks. Before any release, run the isolated Stage A device and cloud gates plus paired-unit entry, custom edit, offline replay, recovery and responsive profile navigation.

B5 · 78 Node tests passed in all three zones. Both simulations matched expected output. Profile snapshot verified structurally. Browser rendering, live cloud access and physical-device verification remain open for Stage E.

C1 · 83 Node tests passed including all 78 prior checks. App integration and live validation pending.

C2 · 89 Node tests passed and 13 profiles completed 157 weeks. Application wiring, previews and device checks pending.

C3 · 95 Node tests passed including all ten automatic quest types, manual isolation, merge convergence, atomic aborts and event suppression. Real device and cloud tests remain open. No live writes.

C4 · 99 Node tests passed. All 100 achievements unlocked across synthetic histories. Four preview panels generated. No live browser, real device or cloud tests.

C5 · 101 tests passed with zero skips in Europe/Rome, America/Los_Angeles and Asia/Tokyo. All three simulation reports reproduced exactly in each zone. Syntax checks passed and all 16 preview anchors resolve across four tabs. Browser rendering, real device and authenticated cloud validation remain unverified before release.

D1 · 105 Node tests passed. Rendered the full SVG sheet with Sharp and refined small secondary marks and edge clearance. Browser, device and cloud validation remain open.

D2 · 109 Node tests passed and both older preview generators ran successfully. Browser, device and cloud validation remain open.

D3 · 114 Node tests passed including delayed transactions, receipt arithmetic, duplicate and migration rejection and simulated promotion templates. Browser, device and cloud validation remain open.

D4 · 116 tests passed without skips in Rome, Los Angeles and Tokyo. All A–C simulation reports reproduced in all three zones. Reviewed SVG sheets, checked 253 SVG instances and all 15 navigation anchors. CPU timings recorded in MOTION_SYSTEM.md. Browser layout, device performance, audio, haptics, installed PWA and authenticated cloud validation remain open.

E1 · 117 tests passed. 4,160 profile-weeks replayed before and after the adjustment. Dedicated reaches Ascendant in week 112.. Candidate browser, owner backup validation, device and live rules checks remain open.

E2 · 70 affected suite tests passed, including five new migration, persistence, medal and cloud checks. Candidate browser, owner backup validation, device and live rules checks remain open.

E3 · 125 tests passed on Node 24, including worker upgrade, UTF-8 sizing and offline tracking. Median long-history replay 258 ms, details in RELEASE_CHECKLIST.md. Candidate browser, owner backup validation, device and live rules checks remain open.

E4 · Documentation only. Local release links checked. E3 passed all 125 automated tests, E1 covered 4,160 profile-weeks. Owner backup, installed upgrade, physical iPhone and authenticated live sync remain unverified. Production and Firestore rules unchanged.
