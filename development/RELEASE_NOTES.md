# FORGE 1.7.0 ASCENSION · release candidate

Prepared 12 December 2026 on forge-v1.7. Runtime frozen at [0fa7965](https://github.com/gbitri2027-debug/forge-fitness/commit/0fa7965daf712ce537f216c6bcaad27879b04828). E4 adds documentation only. Production remains v1.6.0. [Release gates](RELEASE_CHECKLIST.md) · [Rollback](ROLLBACK.md)

## What changes
- **My rank** tracks competitive and lifetime XP, 100 levels, ten ranks, consistency, protection and inactivity. Sustained mobility circuits now earn 60 base XP for two working sets each across at least three different mobility movements in a mobility-led session. Short sessions retain 30.
- **Progress → Athlete** derives six indicators, 36 individual divisions and five Hybrid ranks from training and schedule evidence. It covers 57 movements and seven cardio modes.
- **Rewards** includes 100 achievements, secrets, daily missions, weekly and monthly challenges, earned medals and personal quests. The monthly collection now uses the title and difficulty key for artwork.
- **Session results** show earned points after storage confirms a save. Celebrations group related rewards. Reduce motion in Settings. Sound and vibration are optional and off by default.
- **Data integrity** adds checks for malformed incoming records, inconsistent IDs, oversized multilingual cloud payloads and stale shell entry points. Export messages indicate initiation. Always verify that the file exists.

## Existing users
Keep a private verified export before upgrading. Existing records rebuild eligible history on first use. Scheduled discipline, missed sessions and active-period objectives depend on recorded facts. No historical celebration queue plays. IndexedDB and JSON remain schema 1. Backups preserve local illustrations and active sessions. Device feedback preferences stay local. Current Firestore rules must accept progressionFacts before live sync can be certified. No new dependency, paid API, plan or billing change.

## Evidence
- [XP rules, tuning and thresholds](FINAL_BALANCE_REPORT.md) and [20 profiles over four years](FINAL_SIMULATION.md). Four scheduled days with daily logging reached Ascendant in week 112. Training without optional logging reached it in week 134. These fixtures illustrate the progression model.
- [Attribute equations](ATHLETE.md) · [Reward replay](REWARDS.md) · [Design](DESIGN_SYSTEM.md) · [Artwork](ASSET_REGISTRY.md) · [Motion](MOTION_SYSTEM.md)
- [Test record](TEST_RESULTS.md) · [Decisions](DECISIONS.md) · [Checkpoint history](PROGRESS.md)
