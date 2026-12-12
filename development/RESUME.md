# Resume ASCENSION · E2
Use forge-v1.7. Read PROGRESS.md, DECISIONS.md and TEST_RESULTS.md. Production is v1.6.0. No merge, rules change or deployment without approval.
Validate incoming records and confirm saved results only after local commit. 70 affected suite tests passed, including five new migration, persistence, medal and cloud checks. Candidate browser, owner backup validation, device and live rules checks remain open.
Next · Version the final candidate and verify upgrade behavior, payloads, and rollback. Reproduce with node --test *test.* on Node 24, using synthetic data only.
