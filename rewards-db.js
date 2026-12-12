/* V1 catalogue. Stable slug | category | name | metric | threshold | requirement.
   * means concealed. The slug, not the display name or array index, identifies an unlock. */
(function(root){
'use strict';
const version=1,rarities=['Common','Rare','Epic','Legendary','Mythic'];
const difficulty=['Easy','Normal','Hard','Extreme'];
const rewards={achievement:[10,25,50,100,250],daily:[5,10,20],weekly:[25,50,100,150],monthly:[100,200,300,500]};
const groups=[`
spark|Training|First Spark|sessions|1|Finish a qualifying workout or cardio session.
blueprint|Training|Blueprint|full|1|Meet every target in a completed scheduled week.
ten|Training|Double Digits|sessions|10|Complete ten credited sessions.
toolbox|Training|Toolbox|moves|5|Earn AP with five different workout exercises.
foundry|Strength|The Foundry|resistance|1|Log a resistance exercise that earns AP.
margin|Strength|By a Margin|liftBest|1|Improve a previous resistance best.
leverage|Strength|Leverage|bodyweight|3|Earn bodyweight AP on three dates.
pulse|Endurance|Find Your Pace|cardio|1|Log at least ten minutes of cardio in one session.
route|Endurance|On the Map|km|10|Accumulate ten recorded cardio kilometres.
stride|Endurance|First Stride|running|1|Finish a qualifying run.
ignition|Power|Ignition|power|1|Earn AP with a classified power exercise.
hinge|Mobility|Open Hinge|mobility|1|Log a credited mobility drill.
sequence|Mobility|A Little More Room|mobMoves|3|Use three different mobility exercises.
rhythm|Agility|Find the Rhythm|agility|1|Earn AP from a coordination drill.
cadence|Discipline|Cadence|good|2|Finish two scheduled weeks at 80% or better.
punctual|Discipline|On Cue|scheduled|3|Train on three scheduled days.
fuel|Nutrition|Fuel Log|nutrition|3|Log food on three separate dates.
*pairing|Nutrition|Table for Two|meals|1|Record two different meal slots in one day.
rest|Recovery|Space to Grow|recovery|1|Confirm a planned day off after a training day.
night|Recovery|Night Shift|sleep|3|Record sleep on three dates.
cross|Hybrid|Cross Training|models|3|Earn AP in three movement models.
*bookends|Hybrid|Bookends|liftMob|1|Log resistance and mobility on the same day.
apprentice|Competitive|Out of the Gate|rank|1|Reach Apprentice.
return|Comeback|Back in Motion|returnDays|1|Train again after at least a week between training dates.
*gentle|Comeback|Take It Easy|gentle|1|Include mobility on a return after at least seven days.
`,`
fifty|Training|Fifty Strong|sessions|50|Complete fifty credited sessions.
calendar|Training|Calendar Maker|months|3|Train in three different calendar months.
lifter|Strength|Solid Footing|STR|20|Earn the Lifter title.
steel|Strength|Steel Thread|resWeeks|8|Log resistance work in eight different weeks.
technical|Strength|Technical Edge|liftMoves|6|Earn resistance AP from six different lifts.
*mirror|Strength|Two Sides|bodyLift|4|Combine loaded and bodyweight work on four dates.
longer|Endurance|Further Afield|longer|3|Improve your previous distance in the same cardio mode on three dates.
wheels|Endurance|Two Wheels|cycleKm|100|Accumulate 100 km of cycling.
five|Endurance|Five on Foot|runMax|5|Record a single run of at least five kilometres.
pacer|Endurance|Pacer's Mark|END|20|Reach Pacer.
spring|Power|Loaded Spring|powerMoves|2|Earn AP from two different explosive drills.
striker|Power|Striker's Mark|PWR|20|Reach Striker.
practice|Mobility|Daily Range|mobWeeks|6|Log mobility in six different weeks.
mover|Mobility|Free Movement|MOB|20|Reach Mover.
footwork|Agility|Fast Feet|agiMoves|3|Try three distinct coordination exercises.
scout|Agility|Scout's Trail|AGI|20|Reach Scout.
firstBoost|Discipline|Momentum|consistency|4|Unlock the 1.05× training multiplier.
committed|Discipline|Word Kept|DIS|20|Reach Committed.
precision|Discipline|Precision|full|6|Meet the full weekly target six times.
routine|Nutrition|Kitchen Rhythm|foodWeeks|4|Log food on at least four days in each of four weeks.
*double|Nutrition|Both Ledgers|foodSleep|15|Log both meals and sleep on fifteen dates.
reset|Recovery|Reset Button|restWeeks|4|Confirm scheduled recovery in four separate weeks.
pillow|Recovery|Lights Out|sleepWeeks|6|Log sleep on at least four days in each of six weeks.
spectrum|Hybrid|Full Spectrum|physical|5|Reach ten points in each physical attribute.
*relay|Hybrid|Relay|varied|3|Use four movement models within a week on three occasions.
warrior|Competitive|Battle Tested|rank|2|Reach Warrior.
vanguard|Competitive|Lead the Line|rank|3|Reach Vanguard.
restart|Comeback|The Second Week|restart|2|Train in two consecutive weeks starting with a return after a 14-day gap.
softLanding|Comeback|Soft Landing|afterPause|1|Resume training after a protected break of at least three days.
repair|Comeback|Rebuild|rebuilt|1|Meet a scheduled weekly target after returning from a 14-day gap.
`,`
century|Training|A Century In|sessions|100|Complete 100 credited sessions.
portfolio|Training|Field Notes|moves|20|Earn AP with twenty different workout movements.
advanced|Strength|Load Bearing|STR|60|Reach Pro Lifter.
forge|Strength|Forged in Practice|liftBestMoves|5|Improve previous performance on five different resistance exercises.
gravity|Strength|Own Your Weight|bodyWeeks|26|Earn bodyweight AP in 26 distinct weeks.
engine|Endurance|Engine of Steel|END|60|Reach Pro Endurance Athlete.
distance|Endurance|The Long Road|cardioMinutes|3000|Accumulate 50 hours of qualifying cardio.
road|Endurance|Road Atlas|runKm|250|Accumulate 250 running kilometres.
*transfer|Endurance|Change of Gear|dualModes|6|Log both running and cycling in six separate weeks.
burst|Power|Stored Energy|PWR|60|Reach Pro Striker.
release|Power|Clean Release|powerWeeks|24|Practice explosive movements in 24 weeks.
range|Mobility|Quiet Progress|MOB|60|Reach Mobility Specialist.
habit|Mobility|Room to Move|mobPairs|20|Log mobility on two dates per week in twenty weeks.
phantom|Agility|Ghost Steps|AGI|60|Reach Phantom.
*weave|Agility|Interwoven|coordination|20|Combine power and agility practice in twenty different weeks.
twelve|Discipline|Iron Discipline|consistency|26|Reach the 1.25× multiplier.
relentless|Discipline|Relentless|DIS|60|Reach the fourth Discipline division.
steadyFuel|Nutrition|Well Supplied|mealWeeks|16|Record multiple meal slots on three dates per week in sixteen weeks.
rhythmRest|Recovery|Balance Sheet|sleepRest|12|Log sleep on twelve confirmed recovery days.
initiate|Hybrid|All Six|hybrid|40|Earn Hybrid Initiate.
athlete|Hybrid|Built Different|hybrid|60|Earn Hybrid Athlete.
elite|Competitive|Upper Tier|rank|4|Reach Elite.
champion|Competitive|The Standard|rank|5|Reach Champion.
*titan|Competitive|Heavy Crown|rank|6|Reach Titan.
rally|Comeback|Second Wind|rally|4|Achieve four 80% weeks in the first eight eligible weeks after a 14-day break.
`,`
quarter|Training|Quarter Thousand|sessions|250|Complete 250 credited sessions.
master|Strength|Master of Iron|STR|95|Reach Iron Master.
marathon|Endurance|Marathoner|runMax|42.195|Record at least 42.195 km in one running session.
cruise|Endurance|Cruise Control|END|95|Reach Endurance Master.
thunder|Power|Thunderhead|PWR|95|Reach Thunderbolt.
flow|Mobility|Unbroken Flow|MOB|95|Reach Mobility Master.
velocity|Agility|Velocity|AGI|95|Reach Velocity Master.
year|Discipline|Unbreakable|consistency|52|Reach the 1.50× multiplier.
anchor|Discipline|The Anchor|full|65|Meet your entire schedule in 65 weeks.
pantry|Nutrition|Long Table|foodWeeks|52|Record nutrition on four or more days in 52 different weeks.
renew|Recovery|Rest Assured|sleepWeeks|52|Log sleep on four or more days in 52 weeks.
eliteHybrid|Hybrid|In Equilibrium|hybrid|80|Earn Elite Hybrid.
legend|Competitive|Legend in the Making|rank|7|Reach Legend.
immortal|Competitive|Enduring Legacy|rank|8|Reach Immortal.
*against|Comeback|Against the Odds|restored|1|Regain a lost competitive rank of Elite or higher after an inactivity deduction.
`,`
fiveHundred|Training|Five Hundred Fires|sessions|500|Complete 500 credited sessions.
will|Discipline|Iron Will|DIS|95|Reach the highest Discipline division.
apex|Hybrid|The Complete Athlete|hybrid|95|Earn Apex Hybrid.
form|Hybrid|The Final Form|hybrid|100|Reach 100 in all six attributes at once.
ascend|Competitive|Ascension|rank|9|Reach Ascendant.
`];
const definitions=groups.flatMap((group,i)=>group.trim().split('\n').map(line=>{
  const [slug,category,name,metric,target,description]=line.split('|');
  const id=slug.replace(/^\*/,'');
  return {version,id,category,name,description,metric,target:Number(target),secret:slug.startsWith('*'),
    rarity:rarities[i],tier:i,reward:rewards.achievement[i],icon:'forge/achievement/'+id};
}));
const api={version,definitions,rewards,difficulty,rarities};
if(typeof module!=='undefined')module.exports=api;else root.RewardDB=api;
})(globalThis);
