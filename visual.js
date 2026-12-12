/* FORGE · hand-drawn paths on a 100 unit grid. No IDs, external paints or stored markup. */
(function(root){
'use strict';
const node=typeof module!=='undefined',A=node?require('./progression.js'):root.Ascension,
 B=node?require('./athlete.js'):root.Athlete,C=node?require('./rewards-db.js'):root.RewardDB;
const steel='#b4c6d6',gold='#ffd480',ice='#89dbff',red='#ff6764',violet='#ba98ff',ink='#10151f',white='#fff9e9';
const colors={STR:red,END:'#65e3ae',PWR:'#ffaf43',MOB:'#64baff',AGI:violet,DIS:gold,HYB:'#8ee6e3'};
const metals=[steel,'#8dc6a4','#ed9d60','#e0edf7',gold,ice,violet,'#ff9348','#ff455b','#ffe1a0'];
const rarity=[steel,'#67baff',violet,gold,'#ff5068'];
const path=(d,c,w=0)=>'<path d="'+d+'" '+(w?'stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linejoin="round" stroke-linecap="round"':'fill="'+c+'"')+'/>';
const turn=(n,s)=>'<g transform="rotate('+n+' 50 50)">'+s+'</g>';
const mirror=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>';
const repeat=(n,s)=>Array.from({length:n},(_,i)=>turn(i*360/n,s)).join('');
const plate=(d,c)=>path(d,ink,4)+path(d,c);
const gem=(c,y=50,r=17)=>'<g transform="translate(50 '+y+') scale('+r/20+')">'+path('M0 -25L19 0 0 25 -19 0Z',ink,4)+path('M0 -25L19 0 0 25 -19 0Z',c)+path('M0 -25V0H-19Z',white)+path('M0 25V0H19Z','#00000077')+'</g>';
const blades=[
 'M11 33L50 54V76L11 51Z','M14 48L50 65V83L16 63Z','M6 22L39 37 44 61 19 48Z',
 'M6 14L39 32 41 55 18 42Z','M4 23L40 40 39 62 12 44Z','M3 32L32 35 43 57 16 54Z',
 'M8 16L35 25 41 42 17 56 5 41 21 37Z','M4 12L37 34 32 56 11 41 21 42Z',
 'M16 4L42 34 33 67 6 46 21 48 10 31 26 40Z','M3 22L32 33 41 62 15 50 28 51Z'];
function rank(i,c){
 const d=blades[i],wing=plate(d,c)+path(d,'#00000035')+path(d,white,1);
 const lower=path('M17 53L40 66 50 91 23 67Z',c);
 const crown=plate('M29 36L24 15 41 26 50 5 59 26 76 15 71 36Z',c);
 const ring=repeat(8,path('M45 10L50 4 55 10 50 16Z',c));
 const base=mirror(wing+(i>2?lower:'')+(i>4?path('M9 49L28 60 35 72 16 62Z',white):''));
 return [
 base+path('M12 34L50 55 88 34',white,3),
 base+mirror(plate('M21 21L50 37V55L21 39Z',steel))+gem(c,39,9),
 base+plate('M50 10L70 32 61 68 50 88 39 68 30 32Z',c)+path('M50 10V87L39 68 30 32Z','#0000004a')+path('M38 38L50 46 62 38 55 55 50 72 45 55Z',ink),
 base+plate('M50 9L72 45 50 86 28 45Z',c)+gem(ink,46,16)+gem(c,46,9),
 base+crown+plate('M27 39H73L65 67 50 85 35 67Z',c)+path('M34 45H66L58 64 50 74 42 64Z',ink)+gem(c,55,10),
 base+repeat(4,plate('M50 4L61 33 50 50 39 33Z',c))+repeat(4,turn(45,path('M50 11L57 34 50 40 43 34Z',white)))+gem(c,50,21),
 base+plate('M50 4L72 26 65 67 50 91 35 67 28 26Z',c)+path('M50 15L65 32 58 47 50 76 42 47 35 32Z',ink)+mirror(path('M26 30L50 40V55L37 47Z',white))+gem(c,46,8),
 ring+base+plate('M50 6L58 35 80 20 68 50 50 94 32 50 20 20 42 35Z',c)+mirror(path('M50 15L44 43 24 28 43 59 50 83Z','#00000068'))+gem(white,51,13),
 base+mirror(plate('M50 6L31 29 44 54 28 44 38 72 50 94Z',ink)+path('M50 6L31 29 44 54 28 44 38 72 50 94',c,3))+gem(c,50,18)+gem(ink,50,9),
 ring+base+plate('M50 4L76 46 50 96 24 46Z',c)+path('M50 9L70 46 50 87 30 46Z',ink)+mirror(path('M50 17L33 47 45 41Z',white)+path('M50 80L33 50 45 56Z',c))+gem(c,48,13)+repeat(4,path('M48 1H52L50 13Z',white))
 ][i];
}
const glyphs={
 STR:'M31 50H69M34 39V61M27 44V56M66 39V61M73 44V56',
 END:'M26 51H39L45 35 54 66 60 47 65 51H74',
 PWR:'M55 29L34 54H48L44 71 66 44H52Z',
 MOB:'M32 54Q50 22 68 54M32 43Q50 78 68 43M47 48L50 45 53 48 50 51Z',
 AGI:'M30 35L46 50 30 65M48 35L64 50 48 65M68 43L75 50 68 57',
 DIS:'M50 30L68 38 64 58 50 71 36 58 32 38ZM42 49L49 56 59 44',
 flame:'M50 71Q24 62 39 41L44 49Q52 42 48 28Q78 52 60 66L54 69 55 57 48 63Z',
 plan:'M35 32H65V68H35ZM43 42H55M43 50H58M43 58H51',
 bar:'M31 66H69M36 58V50M49 58V41M62 58V31',
 aim:'M50 33A17 17 0 1 1 33 50A17 17 0 0 1 50 33M50 50L69 31M60 31H69V40',
 track:'M30 65C77 65 74 53 49 51S28 36 65 36M58 30L66 36 58 42',
 foot:'M32 50Q26 29 40 30Q51 32 43 51ZM35 59H42V65H35ZM55 56Q51 39 63 39Q75 40 67 57ZM56 65H63V70H56Z',
 dial:'M31 60A21 21 0 1 1 69 60M50 54L61 42M44 64H56',
 meal:'M28 49H72Q50 85 28 49ZM39 41L42 34M49 41L52 32M59 41L62 34',
 moon:'M48 30A20 20 0 1 0 70 53Q45 57 48 30ZM63 31V43M57 37H69',
 cross:'M30 40L40 30 70 60 60 70ZM30 60L41 49M51 40L60 30 70 40 59 51M49 60L40 70 30 60',
 flag:'M35 70V33L51 37 66 32V52L51 57 35 53',
 back:'M32 46A18 18 0 1 1 36 62M30 32L31 47 45 44',
 cycle:'M27 56A8 8 0 1 1 43 56A8 8 0 1 1 27 56M57 56A8 8 0 1 1 73 56A8 8 0 1 1 57 56M35 56L45 40 51 56 60 40 65 56M40 39H47M54 33H59L60 40',
 spring:'M34 66H66M39 59L61 52 39 45 61 38M34 31H66',
 peak:'M27 64L43 38 52 52 61 33 74 64ZM43 39L45 49 49 47',
 check:'M30 50L45 65 70 35M30 37L43 50 58 32',
 bed:'M29 36V65M29 57H71V65M36 50V43H46V50ZM54 50V41Q70 39 70 50',
 helm:'M31 47L35 36 50 30 65 36 69 47 61 66 55 70V51L65 45 50 48 35 45 45 51V70L39 66Z',
 wing:'M30 35L70 50 50 55 40 68 38 55 28 52 48 49Z',
 crown:'M30 37L42 47 50 32 58 47 70 37 65 61H35ZM38 68H62',
 infinity:'M50 50C20 11 20 89 50 50S80 89 50 50',
 lock:'M35 46H65V68H35ZM41 46V39A9 9 0 0 1 59 39V46M50 55V60',
 hidden:'M38 41Q40 30 52 32C68 33 68 47 55 50L50 54V57M50 66V67',
 hex:'M50 30L67 40V60L50 70 33 60V40ZM33 40L50 50 67 40M50 50V70',
 star:'M50 28L56 44 72 50 56 56 50 72 44 56 28 50 44 44Z',
 calendar:'M32 37H68V68H32ZM32 46H68M41 32V40M59 32V40M42 56L48 62 58 52'
};
const mark=(k,c=white,w=4)=>path(glyphs[k],c,w);
const edges={STR:'M21 22H79V78H21Z',END:'M50 16A34 34 0 1 1 49.99 16Z',PWR:'M57 11L86 43 69 76 43 89 14 57 31 24Z',MOB:'M15 50Q50 -17 85 50Q50 117 15 50Z',AGI:'M32 22H71L84 50 68 78H16L26 50 16 22Z',DIS:'M50 15L80 27 76 66 50 86 24 66 20 27Z'};
function division(k,i,c){
 const edge=edges[k];
 return (i>=3?mirror(plate(i===3?'M7 32L24 42V68L12 58Z':i===4?'M3 19L23 38V70L8 49 18 54Z':'M3 13L27 27V73L8 58 18 60 4 38 17 43Z',c)):'')+
 (i>=4?mirror(path('M18 69L50 86V96L29 84Z',c)):'')+
 (i===5?repeat(4,gem(c,12,7)):'')+plate(edge,i===0?steel:c)+
 '<g transform="translate(50 50) scale('+(i<2?.92:.82)+') translate(-50 -50)">'+path(edge,ink)+'</g>'+
 (i>=2?mirror(path('M19 54L34 74 50 82 32 81Z',white)):'')+
 (i>=1?gem(i>3?white:c,20,i===1?5:8):'')+mark(k,i<2?c:white);
}
function hybrid(i,c){
 const hex='M50 16L79 33V67L50 84 21 67V33Z';
 return (i>=3?repeat(6,plate(i===3?'M50 5L59 29H41Z':'M50 4L64 24 50 34 36 24Z',c)+path('M50 3V24H39Z',white)):'')+
 (i===5?repeat(6,turn(30,gem(gold,10,5))):'')+
 plate(hex,ink)+path(hex,c,i===1?3:6)+repeat(6,path('M50 50L50 20 74 35Z',c+'46')+path('M50 50V18',ink,3))+
 (i>=2?repeat(6,path('M50 19L62 28 50 44 38 28Z',c)+path('M50 19V44L38 28Z','#00000066')):'')+
 (i>=4?repeat(6,turn(30,path('M50 14L55 29 50 39 45 29Z',i===5?gold:white))):'')+
 gem(i===5?gold:white,50,i===1?7:i===5?16:11);
}
const motifs={
 spark:'flame',blueprint:'plan',ten:'bar',toolbox:'hex',foundry:'STR',margin:'aim',leverage:'peak',pulse:'END',route:'track',stride:'foot',ignition:'PWR',hinge:'MOB',sequence:'infinity',rhythm:'AGI',cadence:'dial',punctual:'calendar',fuel:'meal',pairing:'meal cross',rest:'bed',night:'moon',cross:'cross',bookends:'STR MOB',apprentice:'flag',return:'back',gentle:'back MOB',
 fifty:'flame',calendar:'calendar',lifter:'STR',steel:'STR calendar',technical:'hex',mirror:'cross',longer:'dial',wheels:'cycle',five:'foot',pacer:'END',spring:'spring',striker:'PWR',practice:'MOB calendar',mover:'MOB',footwork:'foot AGI',scout:'AGI',firstBoost:'bar',committed:'DIS',precision:'aim',routine:'meal',double:'moon meal',reset:'back',pillow:'bed',spectrum:'star',relay:'track',warrior:'helm',vanguard:'flag',restart:'calendar back',softLanding:'wing',repair:'peak',
 century:'flame',portfolio:'plan',advanced:'STR',forge:'STR flame',gravity:'peak',engine:'END',distance:'dial',road:'track',transfer:'cycle foot',burst:'PWR',release:'spring',range:'MOB',habit:'infinity',phantom:'wing',weave:'AGI',twelve:'calendar',relentless:'DIS',steadyFuel:'meal',rhythmRest:'moon',initiate:'hex',athlete:'hex star',elite:'star',champion:'flag',titan:'crown',rally:'back',
 quarter:'flame',master:'STR',marathon:'foot',cruise:'END',thunder:'PWR',flow:'MOB',velocity:'AGI',year:'calendar',anchor:'DIS',pantry:'meal',renew:'moon',eliteHybrid:'hex',legend:'crown',immortal:'infinity',against:'back',
 fiveHundred:'flame',will:'DIS',apex:'hex',form:'hex star',ascend:'crown'
};
const frames=['M50 12L83 31V69L50 88 17 69V31Z','M28 15H72L85 28V72L72 85H28L15 72V28Z','M50 6L90 50 50 94 10 50Z','M50 12A38 38 0 1 1 49.99 12Z','M50 8L86 29 81 67 50 92 19 67 14 29Z'];
function badge(t,m,c,locked=false){
 const [main,minor]=m.split(' '),edge=frames[t];
 return (t===1?mirror(path('M8 32L18 21V79L8 68Z',c)):t===2?repeat(4,path('M18 18L41 23 23 41Z',c)):t===3?mirror(plate('M3 26L26 40 33 76 9 58 22 58 6 45 18 46Z',c)):t===4?repeat(6,plate('M50 2L66 32 50 24 34 32Z',c)):'')+
 plate(edge,ink)+path(edge,c,t===0?3:5)+(t>=2?'<g transform="translate(6 6) scale(.88)">'+path(edge,c,1.4)+'</g>':'')+
 (t>=3?gem(white,14,7)+gem(c,86,7):'')+
 mark(main,locked?steel:white,4.4)+(minor?'<g transform="translate(46 45) scale(.45)">'+'<circle cx="50" cy="50" r="34" fill="#10151f"/>'+mark(minor,c,7)+'</g>':'')+
 (locked?'<g transform="translate(31 56) scale(.38)">'+'<circle cx="50" cy="50" r="38" fill="#10151f"/>'+mark('lock',white,6)+'</g>':'');
}
const templates={'Stay the Course':'flag','Unbroken Rhythm':'END',Foundation:'peak','The Comeback':'back','Keep a Record':'plan'};
function medal(title,tier,c){
 const ribbon=mirror(plate('M16 4H38L60 42 39 52Z',c)+path('M21 5H30L49 39 42 41Z',ink));
 return ribbon+'<g transform="translate(6 17) scale(.88)">'+plate(frames[3],c)+path(frames[3],white,2)+
 '<circle cx="50" cy="50" r="32" fill="'+ink+'"/>'+mark(templates[title])+Array.from({length:tier+1},(_,i)=>turn((i-tier/2)*15,gem(white,85,3))).join('')+'</g>';
}
const registry=new Map();
function add(category,key,label,color,draw){
 const id='forge/'+category+'/'+key;
 if(registry.has(id))throw Error(id);
 registry.set(id,{id,category,key,label,color,draw,version:1});
}
A.config.ranks.forEach(([name],i)=>add('rank',i,name,metals[i],c=>rank(i,c)));
for(const [k,names] of Object.entries(B.names))names.forEach((name,i)=>{
 if(k==='HYB'){if(i)add('hybrid',i,name,i===5?gold:colors.HYB,c=>hybrid(i,c))}
 else add('attribute',k+'/'+i,k+' · '+name,colors[k],c=>division(k,i,c));
});
for(const a of C.definitions)add('achievement',a.id,a.name,rarity[a.tier],(c,l)=>badge(a.tier,motifs[a.id],c,l));
for(const title of Object.keys(templates))C.difficulty.forEach((d,i)=>add('medal',title+'/'+i,title+' · '+d,[steel,ice,gold,violet][i],c=>medal(title,i,c)));
add('system','hidden','Secret achievement',steel,c=>badge(0,'hidden',c));
add('system','default','FORGE',steel,c=>mark('star',c));
function svg(key,size=48,locked=false){
 const a=registry.get('forge/'+key)||registry.get('forge/system/default');
 const n=Number(size)||48;
 return '<svg xmlns="http://www.w3.org/2000/svg" class="fg-art" width="'+n+'" height="'+n+'" viewBox="0 0 100 100" role="img" aria-label="'+(locked?'Locked · ':'')+a.label+'">'+a.draw(locked?'#778595':a.color,locked)+'</svg>';
}
function award(a,n){return a.secret&&!a.unlocked?svg('system/hidden',n):svg('achievement/'+a.id,n,!a.unlocked)}
function medalArt(o,n){return svg('medal/'+o.title+'/'+Math.max(0,C.difficulty.indexOf(o.difficulty)),n)}
const api={svg,award,medalArt,registry,colors};
if(node)module.exports=api;else root.ForgeArt=api;
})(globalThis);
