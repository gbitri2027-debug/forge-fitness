'use strict';

const MEAL_NAMES = ['Breakfast','Lunch','Dinner','Snack'];
const LABEL_BASES = [['','Choose the column you reviewed'],['serving','Per serving'],['100g','Per 100 g'],['100ml','Per 100 mL']];
const RECIPE_PORTIONS = [['small','Small'],['medium','Medium (default)'],['large','Large']];
const SCAN_SOURCES = {photo:'Food photo', barcode:'Open Food Facts', label:'Nutrition label'};
let scanController;

function stopNutritionScan() {
  scanController?.abort();
  scanController = null;
}

function nutritionFileControls(kind) {
  return `<div class="row wrap nutrition-files">
    <label class="btn small"><input type="file" accept="image/*" capture="environment" data-nutrition-scan="${kind}" aria-label="Take photo">Take photo</label>
    <label class="btn small"><input type="file" accept="image/*" data-nutrition-scan="${kind}" aria-label="Upload image">Upload image</label>
  </div>`;
}

function smartNutritionDialog() {
  showModal(`<h2>Smart Nutrition</h2>
  <div class="card soft nutrition-method"><h3>Food photo</h3><p class="micro">Suggests a single dish. First use may download over 60 MB. Photos are processed on this device.</p>${nutritionFileControls('photo')}
    ${action('nutrition-reference','Choose a reference food','btn small ghost')}</div>
  <div class="card soft nutrition-method"><h3>Barcode</h3><p class="micro">Photograph a UPC or EAN barcode or enter its digits. Product lookup uses Open Food Facts and needs internet.</p>${nutritionFileControls('barcode')}
  <form class="row wrap" data-form="nutrition-barcode" style="margin-top:10px">
    ${field('barcode','Barcode digits','','text','inputmode="numeric" maxlength="14" required')}
    <button class="btn small" type="submit">Look up</button>
  </form></div>
  <div class="card soft nutrition-method"><h3>Nutrition label</h3><p class="micro">Photograph one clear column of an English or Italian label. Review the numbers and select the serving basis before saving.</p>${nutritionFileControls('label')}
    ${action('nutrition-label-manual','Enter label values','btn small ghost')}</div>
  <div class="modal-actions">${action('close-modal','Close','btn ghost')}${action('nutrition-add','Log manually','btn')}</div>`);
}

function nutritionScanStatus(message) {
  showModal(`<h2>Smart Nutrition</h2><p role="status">${e(message)}</p>
    <div class="modal-actions">${action('nutrition-smart','Back to scanners','btn')}${action('nutrition-add','Log manually','btn')}</div>`);
}

function smartMealFields(entry) {
  return field('date','Log date',entry?.date || view.nutritionDate || day(),'date','required') +
    selectField('meal','Meal',MEAL_NAMES,entry?.meal || 'Breakfast');
}

function boundsText(bounds, digits=1) {
  const low = f(bounds[0],digits), high = f(bounds[1],digits);
  return low === high ? low : `${low}–${high}`;
}

function nutritionEstimateText(range) {
  return Object.entries(NUTRIENTS).map(([key,title]) =>
    `${title} ${boundsText(range[key])} ${key==='kcal'?'kcal':'g'}`).join(' · ');
}

function photoReview(results=[], entry) {
  const guesses = results.filter(result => typeof result.label === 'string').map(result => ({
    ...result,key:result.label.toLowerCase().trim().replaceAll(/\W+/g,'_')
  }));
  const top = guesses[0];
  const suggested = top?.score >= .55 && top.score-(guesses[1]?.score || 0) >= .15 &&
    Object.hasOwn(FOOD_RECIPES,top.key) ? top.key : '';
  const key = entry?.smart.recipe || suggested;
  const recipe = Object.entries(FOOD_RECIPES).map(([id]) => [id,RECIPE_LABELS[id] || id.replaceAll('_',' ')])
    .sort((a,b) => a[1].localeCompare(b[1]));
  const portion = entry?.smart.portion || 'medium';
  const range = recipeRange(FOOD_RECIPES[key],portion,food);
  const guessesText = guesses.length ? guesses.map(({label}) => label.replaceAll('_',' ')).join(', ') : '';
  dialog(entry?'Edit food estimate':'Review food photo',
    guessesText ? `Model suggestions: ${guessesText}. Choose a matching reference below.` : 'Choose a matching reference below.',
    `<input type="hidden" name="id" value="${e(entry?.id || '')}"><div class="form-grid">${smartMealFields(entry)}
    ${selectField('recipe','Reference food',[['','Choose a matching food'],...recipe],key)}
    ${selectField('portion','Portion size',RECIPE_PORTIONS,portion)}</div>
    <p class="info-box" id="nutrition-estimate" role="status">${range ? e(nutritionEstimateText(range)) : 'Choose a reference food to see a range.'}</p>
    <p class="micro">The range uses reference ingredients and a typical portion. The photo cannot measure weight, sauces or hidden ingredients. For another dish, use manual logging.</p>
    ${action('nutrition-add','Log manually','btn small')}`,
    'nutrition-photo-save','Save estimate');
}

function labelReview(source, data, entry) {
  const basis = data.basis || '';
  const amount = entry?.smart.amount ?? 1;
  const title = entry ? 'Edit nutrition entry' : source === 'barcode' ? 'Review product data' : 'Review nutrition label';
  const intro = source === 'barcode' ? 'Check Open Food Facts values against your package. Fill blank values from the label.' :
    'Check each value against the same column on your package. Enter the food name and choose the label basis.';
  dialog(title,intro,`<input type="hidden" name="id" value="${e(entry?.id || '')}"><div class="form-grid">${smartMealFields(entry)}
    ${field('name','Food name',data.name || '','text','required maxlength="100"')}
    ${selectField('basis','Values apply to',LABEL_BASES,basis)}
    ${field('amount','How many of that serving or 100-unit portion?',amount,'number','required min="0.01" max="100" step="any"')}
    ${Object.entries(NUTRIENTS).map(([key,label]) =>
      field(key,label+(key==='kcal'?' (kcal)':' (g)'),data.values[key] ?? '','number',
        `required min="0" max="${key==='kcal'?10000:1000}" step="any"`)).join('')}
    </div>${data.serving ? `<p class="micro">Database serving: ${e(data.serving)}.</p>` : ''}
    ${data.raw ? `<details><summary>Text read from label</summary><pre class="nutrition-ocr">${e(data.raw)}</pre></details>` : ''}
    ${source==='barcode' && barcodeValid(data.code || '') ?
      `<p class="micro"><a href="https://world.openfoodfacts.org/product/${e(data.code)}" target="_blank" rel="noopener noreferrer">Open Food Facts product page</a></p>` : ''}
    <input type="hidden" name="source" value="${e(source)}"><input type="hidden" name="code" value="${e(data.code || '')}">
    <input type="hidden" name="serving" value="${e(data.serving || '')}">`,
    'nutrition-label-save','Save to meal');
}

async function lookupNutritionBarcode(code,signal) {
  if (!barcodeValid(code)) throw new Error('Enter a valid UPC, EAN or GTIN barcode.');
  const url = `https://world.openfoodfacts.org/api/v3.6/product/${code}.json?fields=product_name,nutrition`;
  const response = await fetch(url,{signal,credentials:'omit'});
  if (response.status === 404) throw new Error('Product missing from Open Food Facts. Try the nutrition label or log manually.');
  if (!response.ok) throw new Error('Open Food Facts is unavailable. Try again online or check the label.');
  const {product} = await response.json();
  const result = productNutrition(product);
  if (!result) throw new Error('No usable nutrition values were found. Try the nutrition label or log manually.');
  signal.throwIfAborted();
  labelReview('barcode',{...result,code});
}

async function prepareNutritionImage(file) {
  if (file.size > 25*1024*1024) throw new Error('Choose an image under 25 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height = Math.max(1,Math.round(img.naturalHeight*scale));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('Could not open this photo. Try a JPEG or PNG.')),'image/jpeg',.92));
  } finally { URL.revokeObjectURL(url); }
}

async function handleNutritionScan(kind,input) {
  const file = typeof input === 'string' ? null : input.files?.[0];
  if (!file && typeof input !== 'string') return;
  nutritionScanStatus(kind==='photo'?'Loading food recognition and analysing the photo…':'Reading nutrition information…');
  const controller = scanController = new AbortController();
  const signal = controller.signal;
  const timeout = setTimeout(() => {
    if (scanController !== controller) return;
    nutritionScanStatus('The scan took too long. Try again or log manually.');
  },120000);
  let url;
  try {
    if (!file) return await lookupNutritionBarcode(input.trim(),signal);
    const scanner = await import('./nutrition-scanners.mjs');
    const blob = await prepareNutritionImage(file);
    signal.throwIfAborted();
    if (kind === 'photo') {
      const results = await scanner.readFoodPhoto(blob,signal);
      signal.throwIfAborted();
      photoReview(results);
    } else {
      url = URL.createObjectURL(blob);
      if (kind === 'barcode') await lookupNutritionBarcode(await scanner.readBarcode(url),signal);
      else {
        const raw = await scanner.readNutritionLabel(url,signal);
        signal.throwIfAborted();
        labelReview('label',{raw:raw.slice(0,6000),values:labelValues(raw)});
      }
    }
  } catch (error) {
    if (signal.aborted) return;
    console.warn('Smart Nutrition scan:',error);
    const failure = kind==='photo' ? 'Food recognition could not run on this device or connection. Try again or choose a reference manually.'
      : file ? 'Could not complete the scan. Use a sharper photo, look up digits manually or enter the label by hand.'
      : 'Open Food Facts is unavailable. Try again online or enter the label by hand.';
    const message = !file && /^Enter a valid|^Product missing|^No usable/.test(error.message) ? error.message : failure;
    if (kind==='photo') {
      photoReview();
      toast(failure,'error');
    } else if (kind==='label') {
      labelReview('label',{values:{}});
      toast(failure,'error');
    } else nutritionScanStatus(message);
  } finally {
    clearTimeout(timeout);
    if (url) URL.revokeObjectURL(url);
    if (scanController === controller) scanController = null;
  }
}

function editSmartNutrition(entry) {
  const data = entry.smart;
  if (data.source==='photo') photoReview([],entry);
  else labelReview(data.source,{...data,name:entry.snapshot.name},entry);
}

function saveSmartNutrition(type,data,requiredNumber) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !MEAL_NAMES.includes(data.meal))
    throw new Error('Choose a log date and meal.');
  let name, smart;
  if (type==='nutrition-photo-save') {
    const recipe = Object.hasOwn(FOOD_RECIPES,data.recipe) ? FOOD_RECIPES[data.recipe] : null;
    const range = recipeRange(recipe,data.portion,food);
    if (!range) throw new Error('Choose a matching food and portion.');
    name = RECIPE_LABELS[data.recipe] || data.recipe.replaceAll('_',' ');
    smart = {source:'photo',range,recipe:data.recipe,portion:data.portion};
  } else {
    name = data.name.trim().slice(0,100);
    if (!name || !['barcode','label'].includes(data.source) || !LABEL_BASES.slice(1).some(([id])=>id===data.basis))
      throw new Error('Enter a food name and choose the label basis.');
    const amount = requiredNumber('amount',.01,100);
    const values = Object.fromEntries(Object.keys(NUTRIENTS).map(key =>
      [key,requiredNumber(key,0,key==='kcal'?10000:1000)]));
    const range = Object.fromEntries(Object.entries(values).map(([key,value]) => {
      const total = round(value*amount);
      return [key,[total,total]];
    }));
    smart = {source:data.source,code:data.code,basis:data.basis,amount,values,serving:data.serving,range};
  }

  // A v1 snapshot keeps existing readers and older backups compatible.
  const snapshot = {name,unit:'serving',serving:100,...Object.fromEntries(
    Object.entries(smart.range).map(([key,[low,high]]) => [key,round((low+high)/2)]))};
  const id = data.id || uid();
  const row = {id,date:data.date,meal:data.meal,foodId:'smart-'+id,
    amount:1,unit:'serving',snapshot,smart};
  update(s => {
    if (!data.id) s.foodLogs.push(row);
    else {
      const previous = byId(data.id,s.foodLogs);
      if (previous) Object.assign(previous,row,{foodId:previous.foodId});
    }
  },false);
  view.nutritionDate = data.date;
  closeModal();
  render();
  toast('Food added to meal log.');
}
