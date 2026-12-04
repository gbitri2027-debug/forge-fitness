export async function readFoodPhoto(blob, signal) {
  const worker = new Worker(new URL('./nutrition-recognition.mjs',import.meta.url),{type:'module'});
  try {
    return await new Promise((resolve,reject) => {
      const abort = () => reject(signal.reason);
      signal.addEventListener('abort',abort,{once:true});
      if (signal.aborted) abort();
      worker.onerror = () => reject(new Error('Food recognition could not start.'));
      worker.onmessage = ({data}) => data.error ? reject(new Error(data.error)) : resolve(data.results);
      worker.postMessage(blob);
    });
  } finally {
    worker.terminate();
  }
}

export async function readBarcode(url) {
  if ('BarcodeDetector' in globalThis) {
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const readings = await new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']}).detect(image);
      if (readings.length) return readings[0].rawValue;
    } catch { /* Continue with the browser-independent decoder. */ }
  }
  const {BrowserMultiFormatReader, BarcodeFormat, DecodeHintType} =
    await import('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/+esm');
  const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS,
    [BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.ITF]]]);
  const reader = new BrowserMultiFormatReader(hints);
  try {
    return (await reader.decodeFromImageUrl(url)).getText();
  } finally {
    reader.reset();
  }
}

export async function readNutritionLabel(url, signal) {
  const {default:{createWorker}} = await import('https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.esm.min.js');
  signal.throwIfAborted();
  const worker = await createWorker('eng+ita');
  let rejectAbort;
  const abort = () => rejectAbort(signal.reason);
  try {
    const cancellation = new Promise((_,reject) => { rejectAbort = reject; });
    signal.addEventListener('abort',abort,{once:true});
    signal.throwIfAborted();
    const {data} = await Promise.race([worker.recognize(url),cancellation]);
    return data.text;
  } finally {
    signal.removeEventListener('abort',abort);
    await worker.terminate();
  }
}
