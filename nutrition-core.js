'use strict';

const NUTRIENTS = {kcal:'Calories', protein:'Protein', carbs:'Carbohydrates', fat:'Fat'};
const MEAL_PORTIONS = {small:[.5,.75], medium:[1,1], large:[1.25,1.75]};

// Reference recipes use the existing FORGE library. Ingredient amounts are
// plausible bounds for one medium portion, including preparation differences.
const FOOD_RECIPES = {
  fried_rice:[['rice',120,230],['olive',4,18],['egg',0,60]],
  french_toast:[['bread',50,110],['egg',30,75],['butter',2,14],['honey',0,32]],
  omelette:[['egg',95,170],['olive',2,14],['cheese',0,55],['spinach',0,50]],
  french_fries:[['potato',90,190],['olive',8,30]],
  steak:[['beef',110,240],['olive',0,12]],
  filet_mignon:[['beef',110,220],['butter',0,15]],
  sashimi:[['salmon',60,160]],
  spaghetti_bolognese:[['pasta',120,250],['beef',40,100],['tomato',35,110],['olive',0,16]],
  chicken_breast:[['chicken',85,200],['olive',0,14]],
  grilled_salmon:[['salmon',90,195],['olive',0,12]],
  apple:[['apple',130,210]],
  chicken_rice_and_broccoli:[['chicken',90,185],['rice',85,200],['broccoli',45,140],['olive',0,15]],
  pasta_with_tomato:[['pasta',120,245],['tomato',65,155],['olive',0,18]],
  greek_yogurt_and_fruit:[['yogurt',115,225],['strawberry',45,115],['honey',0,25]],
  banana:[['banana',90,155]]
};
const RECIPE_LABELS = {sashimi:'Salmon sashimi', french_fries:'French fries', steak:'Lean steak'};

function recipeRange(recipe, portion, findFood) {
  const scale = MEAL_PORTIONS[portion];
  if (!scale || !recipe) return null;
  return Object.fromEntries(Object.keys(NUTRIENTS).map(key => {
    const low = recipe.reduce((sum,[id,min]) => sum + findFood('f-'+id)[key]*min/100,0);
    const high = recipe.reduce((sum,[id,,max]) => sum + findFood('f-'+id)[key]*max/100,0);
    return [key,[Math.floor(low*scale[0]),Math.ceil(high*scale[1])]];
  }));
}

function entryRange(entry, macros) {
  return Object.fromEntries(Object.keys(NUTRIENTS).map(key => {
    const bounds = entry.smart?.range?.[key];
    return [key, Array.isArray(bounds) && bounds.length === 2 &&
      bounds.every(value => Number.isFinite(value) && value >= 0) && bounds[0] <= bounds[1]
      ? bounds : [macros[key],macros[key]]];
  }));
}

function totalRange(entries, getMacros) {
  const totals = Object.fromEntries(Object.keys(NUTRIENTS).map(key => [key,[0,0]]));
  for (const entry of entries) {
    const ranges = entryRange(entry,getMacros(entry));
    for (const key of Object.keys(totals)) {
      totals[key][0] += ranges[key][0];
      totals[key][1] += ranges[key][1];
    }
  }
  return totals;
}

function barcodeValid(code) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  const sum = Array.from(code.slice(0,-1)).reverse().reduce((total, digit, index) =>
    total + Number(digit)*(index%2 ? 1 : 3), 0);
  return (10-sum%10)%10 === Number(code.at(-1));
}

function productNutrition(product) {
  const sets = product?.nutrition?.input_sets || [];
  const candidates = sets.filter(set => set.preparation === 'as_sold' &&
    ['serving','100g','100ml'].includes(set.per) && ['manufacturer','packaging'].includes(set.source))
    .map(set => {
      const n = set.nutrients || {};
      const value = (key,unit) => n[key]?.unit === unit && !n[key]?.modifier &&
        Number.isFinite(n[key].value) && n[key].value >= 0 ? n[key].value : undefined;
      const kj = value('energy-kj','kJ') ?? value('energy','kJ');
      const values = {kcal:value('energy-kcal','kcal') ?? (kj == null ? undefined : Math.round(kj/4.184)),
        protein:value('proteins','g'), carbs:value('carbohydrates','g'), fat:value('fat','g')};
      return {name:product.product_name || '', values, basis:set.per,
        serving:set.per === 'serving' && set.per_quantity > 0 && ['g','ml'].includes(set.per_unit)
          ? set.per_quantity+' '+set.per_unit : ''};
    });
  const completeness = row => Object.values(row.values).filter(Number.isFinite).length;
  return candidates.filter(completeness).sort((a,b) => completeness(b)-completeness(a) ||
    Number(b.basis==='serving' && !!b.serving)-Number(a.basis==='serving' && !!a.serving))[0] || null;
}

function labelValues(text) {
  const rules = {
    kcal:/^(?:calories|energy|energia|énergie|energiewert|valeur énergétique)\b/i,
    protein:/^(?:protein|proteins|proteine|protéines|eiweiß)\b/i,
    carbs:/^(?:total carbohydrate|carbohydrates?|carboidrati|glucides|kohlenhydrate)\b/i,
    fat:/^(?:total fat|fat|grassi|lipides|matières grasses|fett)\b/i
  };
  return Object.fromEntries(Object.entries(rules).flatMap(([key,rule]) => {
    const lines = text.split('\n').map(line => line.trim()).filter(line => rule.test(line));
    if (lines.length !== 1) return [];
    const line = lines[0].replace(rule,'');
    if (/\d\s*%|[<>≤≥]|\d[.,]\d{3}\b/.test(line)) return [];
    const tokens = [...line.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(kcal|kj|g)?\b/gi)];
    const usable = tokens.filter(token => key === 'kcal' ? token[2]?.toLowerCase() !== 'kj' : token[2]?.toLowerCase() === 'g');
    if (usable.length !== 1 || (key !== 'kcal' && tokens.length !== 1)) return [];
    return [[key,Number(usable[0][1].replace(',','.'))]];
  }));
}
