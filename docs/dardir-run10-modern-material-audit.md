# Run 10 — Additional Modern-Material Contamination Check

Date: 2026-12-29

## Finding: PDF page 605

A full-text scan of the separated `dardir-main-text.jsonl` identified PDF page **605** as a false-positive Dardir page. Its OCR field contains 1,115 characters. Although it opens with a zakat heading, the body shifts into a coherent modern discussion of the political system of the Islamic state, taxation, and the scope of fiqh literature. The content is not safely attributable to al-Dardir.

The adjacent separated page 610 returns to recognizable Maliki fiqh text on zakat. Pages 606–609 are in the unclassified file, so the OCR artifact does not establish a continuous Dardir passage across this interval. The page-605 heading alone must not be used to classify its modern body as Dardir.

## Cross-checks

- Page 1051: already held out in the manifest after its modern constitutional/legal commentary was identified.
- Page 1578: modern comparative legal commentary, but already excluded by the manifest's page range 1574–1580.
- Page 610: retained as a neighbouring fiqh-text comparison sample; this is a textual observation only, not visual verification.

## Action taken

Page 605 has been added to `holdForOCRReview` in `docs/dardir-run10-exclusion-manifest.json`. The candidate builder already respects this list and will hold the page out of the derived candidate corpus without modifying raw OCR.

## Limits

This is a text-level authorship-risk audit. The original PDF page images were not available for visual inspection, and the bibliographic identity of the modern material has not been established. The remaining separated pages have not thereby been certified. No candidate corpus is approved for fiqh answers.
