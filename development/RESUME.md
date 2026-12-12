# Resume ASCENSION · E3
Use forge-v1.7. Read PROGRESS.md, DECISIONS.md and TEST_RESULTS.md. Production is v1.6.0. No merge, rules change or deployment without approval.
Freeze the FORGE 1.7.0 shell and verify upgrade and offline safeguards. 125 tests passed on Node 24, including worker upgrade, UTF-8 sizing and offline tracking. Median long-history replay 258 ms, details in RELEASE_CHECKLIST.md. Candidate browser, owner backup validation, device and live rules checks remain open.
Next · Record the runtime commit, release notes, gates and recovery procedure. Reproduce with node --test *test.* on Node 24, using synthetic data only.
