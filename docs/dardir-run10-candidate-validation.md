# Run 10 Candidate Corpus — Deterministic Validation

Date: 2026-12-29

Source workflow run: [52276874848](https://github.com/souissimed2705-create/FC.FOUNOUN/actions/runs/52276874848)  
Source artifact: `18109689491`  
Manifest: `docs/dardir-run10-exclusion-manifest.json`  
Builder: `scripts/build-dardir-run10-candidate.py`

## Validation performed

The run-10 artifact was downloaded again and inspected directly. The checks below validate record/page accounting and deterministic manifest application only. They do **not** establish OCR correctness, correct page segmentation against page images, or scholarly verification.

| Check | Result |
|---|---:|
| Raw Dardir-separated JSONL records | 2,874 |
| Unique PDF page numbers in raw JSONL | 2,874 |
| Duplicate raw page numbers | 0 |
| Page-audit CSV rows | 3,297 |
| Unique page numbers in page-audit CSV | 3,297 |
| Missing page numbers in page-audit CSV (1–3297) | 0 |
| Duplicate page numbers in page-audit CSV | 0 |
| Page-audit classifications: separated | 2,874 |
| Page-audit classifications: unclassified | 388 |
| Page-audit classifications: blank | 35 |
| Raw separated records excluded by manifest | 18 |
| Raw separated records held for review | 2 |
| Candidate records after manifest | 2,854 |
| Unique candidate page numbers | 2,854 |
| Candidate duplicates | 0 |
| Candidate overlap with excluded pages | 0 |
| Candidate overlap with held pages | 0 |

The 423 pages not present in the separated JSONL are accounted for by the page audit as 388 unclassified pages plus 35 blank pages.

## Page 3133 boundary

The exact boundary phrase `يقول ناقل تكميل الشرح` was found. The candidate keeps the text before that phrase and removes the later completer's note. The resulting retained text is 668 characters after trimming trailing whitespace. This is a successful mechanical split, not visual confirmation of the boundary.

## Remaining short-page review

After applying the manifest, 20 candidate records contain fewer than 100 characters. They remain in the candidate set and must not be auto-deleted based on length alone. The manifest's explicit short-page review list is preserved. Pages 1029 and 2280 remain held out.

## Status and restrictions

- Candidate corpus status remains `provisional_ocr_not_scholarly_verified`.
- The raw OCR artifact and original source files were not modified.
- This validation does not authorize use of the candidate corpus for answering fiqh questions.
- Visual comparison with the original PDF remains outstanding, especially for short pages, the page-3133 boundary, and the Dardir/Sawi separation.
- The source PDF is 85,044,540 bytes (81.10 MiB) in Dropbox. The available Dropbox preview only supplies a general preview surface; page-level images were not obtained in this validation.
