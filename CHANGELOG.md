# Changelog

## 1.7.0 — ASCENSION release candidate · 12 December 2026

- Add rank progression, athlete attributes, missions, achievements, medals and animated session results.
- Reward sustained mobility circuits, validate incoming records, wait for durable saves and check shell versions before activation.
- Preserve schema 1. Production remains at 1.6.0 pending [release gates](development/RELEASE_CHECKLIST.md). See [release notes](development/RELEASE_NOTES.md) and [rollback](development/ROLLBACK.md).

## 1.6.0 — Release candidate

- **Stage A — Reliability.** Start IndexedDB writes immediately, restore records and illustrations together, and pause sync after interrupted replacements. Validate nested backups and workout inputs. Preserve preference drafts and allow measurement clearing.
- **Stage B — Interface.** Add system light and dark styling, reorganize mobile navigation and the dashboard, streamline set logging and rest controls, and show dated trends and nutrition ranges.
- **Stage C — Release safeguards.** Use current local edits for conflict decisions and retry failed sync metadata writes. Preserve saved fractional loads on import. Precache a versioned app shell and wait for open sessions to close before switching versions.

The database and JSON backup schema remain at version 1. Illustrations and active sessions stay local and are included in JSON exports. No new dependencies or billing changes. See [release checks and rollback](RELEASE-1.6.0.md) before publishing.

## 1.5.0 — Smart Nutrition

- Capture or upload a food photo and review suggestions from a Food-101 classifier running on your device. The first run downloads the open model and runtime. Photos and recognized label text stay on the device.
- Choose a matching food reference and, optionally, a small or large portion. Calories, protein, carbs and fat display as ranges. These ranges depend on reference ingredients and portion assumptions. The classifier can confuse dishes and has no way to measure portions, identify hidden ingredients or reliably reject non-food photos. The estimate list covers a limited set of foods.
- Scan a barcode from a photo or type it to look up package data in Open Food Facts. The lookup sends the barcode and needs internet. Review the data against the package and fill in missing values.
- Read English or Italian nutrition labels with on-device OCR. Review the extracted values and choose the label column. Multiple columns, percent daily values or unclear units can require manual entry.
- View daily and meal nutrition ranges alongside manual entries. Goal bars and the seven-day calorie chart use estimate midpoints. Saved meals, CSV exports and v1 JSON backups preserve the new values.
- Update the Settings version and offline app cache. The existing IndexedDB schema, Firebase sync record types and exercise-illustration backup format are preserved.

Optional scanning dependencies download on first use and may need internet again when browser caches are cleared or unavailable. Manual logging, saved meals and reference estimates remain available offline.

Recognition uses the [Food-101 Swin ONNX model](https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX) with Transformers.js. Label OCR uses [Tesseract.js](https://github.com/naptha/tesseract.js). Barcode decoding falls back to [ZXing](https://github.com/zxing-js/library). Package data comes from [Open Food Facts](https://world.openfoodfacts.org/) under its [open data terms](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/#before-you-start).
