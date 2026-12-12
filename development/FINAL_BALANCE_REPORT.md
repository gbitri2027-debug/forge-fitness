# ASCENSION · final balance

Run `node development/final-sim.cjs` to reproduce [all first crossings, weekly distributions, AP milestones and completion frequencies](FINAL_SIMULATION.md). Twenty synthetic profiles, 208 Monday weeks each. These are software fixtures, not individual forecasts. The profile scripts use fixed schedules without invented adherence before activation.

## Decision
Four days reach Ascendant in week 112. With no optional logging, the same activity reaches it in week 134. Automatic training objectives still count. MostMissions reaches week 108, five training days week 99. A varied profile reaches Ascendant in week 125 and Hybrid I–V in weeks 18, 41, 84, 150 and 202. Both dumbbells and bodyweight reach Ascendant in week 160. The varied profile reaches all six 100s together. A twelve-week gap costs 14,961 competitive XP and one rank versus zero loss when protected. Maintain remains at the 106,400 ceiling. Weekly percentiles include weeks after the ceiling, when additional competitive credit can be zero.

The single balance change is a mobility circuit. Previously all mobility workouts received 30 base XP. Direct training accounted for 36% of competitive gains for the mobility specialist, with 74,029 XP after 208 weeks. At least two working sets each of three distinct mobility movements in a mobility-led workout now earn 60 instead of 30. The same profile earns 101,984 XP, 52% directly from training. The other 19 profiles are unchanged. The daily slot stays single and the AP formula stays unchanged. Applies to eligible earlier sessions on replay. Existing short workouts still earn 30. No change to thresholds.

## Competitive rules
Rank | Level | XP | Maintenance
---|---:|---:|---:
Novice | 1 | 0 | 0%
Apprentice | 10 | 3,750 | 40%
Warrior | 20 | 9,000 | 50%
Vanguard | 30 | 15,750 | 55%
Elite | 40 | 24,000 | 60%
Champion | 50 | 33,750 | 65%
Titan | 60 | 45,000 | 70%
Legend | 70 | 57,750 | 75%
Immortal | 80 | 72,000 | 80%
Ascendant | 100 | 105,000 | 85%

Interpolate linearly between floors with integer rounding. Strength or calisthenics 100, mobility 30 or 60, power or agility 60, ten-minute cardio 60. One daily slot per group, leading category per workout. Two prior-day exercise improvements at most, 20 each. Add rounded base × (multiplier − 1) to training and records only. At 0/4/8/12/20/26/39/52 consistency weeks use 1/1.05/1.10/1.15/1.20/1.25/1.35/1.50. Closed-week adherence at 0, above zero, 40, 60 and 80% changes the counter by −8, −4, −2, 0 and +1 respectively, floored at zero. No schedule or protected week freezes it.

Daily food 10, sleep 5 and eligible confirmed rest 15. Achievement tiers pay 10/25/50/100/250 once, 5,000 available. Daily 5/10/20, weekly 25/50/100/150 and monthly 100/200/300/500. Highest daily and weekly tiers reserved. Personal quests pay zero. Positive competitive credit is bounded by the remaining 1,400 weekly limit and 106,400 maximum. Lifetime counts all positive amounts. Unprotected idle deductions rounded up start on day 21 at 1%, day 28 at 2%, days 35–56 weekly at 3%, then 5% weekly. One maintenance loss of 1% requires 28 deficient rolling evaluations, at least two misses and recent training, excluding windows with protection or idle penalties. No expense to lifetime or peak from decay.

## Attribute rules and assumptions
[Per-model equations and limits](ATHLETE.md) apply unchanged to all 57 movements and seven cardio modes. Split by movement weights using largest remainders. Cap before taper at 85 per exercise or 120 per cardio mode daily, 360 per session, 460 per day and 125 per physical attribute daily or 310 weekly. Score floor = round(2.5 × score²). Taper 100/90/70/43/20% at 0/40/60/80/95. Physical loss at each seventh neglected day from 21 onward is 0.5%, 1% from day 35 and 2% from day 63. Discipline uses closed schedule adherence and a 1% loss starting at the third successive eligible week below 40%. Individual ranks begin at 0/20/40/60/80/95. Hybrid uses the simultaneous minimum at 40/60/80/95/100.

Casual, Consistent, Dedicated and MaxBoost lift on 2/3/4/5 days with three movements at 15 kg, three sets starting at eight reps, adding one every eight weeks up to 18. Dedicated and MaxBoost log daily meals and sleep plus Sunday rest. MostMissions confirms every eligible off day. TrainingOnly skips optional logs. Maintain reduces food and sleep to training days after week 120. Inconsistent skips two weeks in five. Remaining cases use the movement and volume fixtures in ATHLETE.md, with food and sleep on training days. Stacking deliberately repeats recovered workouts and sleep rows and attempts daily multi-category training. Its week 76 result is bounded by the weekly cap. An offline personal diary cannot establish honest timestamps, actual effort or distinguish a deliberately relabeled new session from a legitimate one. Clock corrections rebuild the dated ledger. Prior reports cover earlier stages separately.
