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

## Additional finding: PDF page 1065

A wider lexical scan found another high-risk separated page: **1065** (356 OCR characters). It discusses international treaties, political/economic/cultural systems, and explicitly contrasts the discussion with contemporary circumstances (“الظروف الآن”). Its adjacent pages 1066–1067 are unclassified and contain a longer comparative discussion of treaty-making across madhhabs and modern state practice. This is not safely attributable to al-Dardir's authored commentary.

Page 1065 has therefore also been added to `holdForOCRReview`. This is a conservative hold, not a claim that the complete identity of the inserted material has been established.

## Other lexical hits reviewed

Mentions of “بيت المال” across the corpus occur in ordinary zakat, jihad, waqf, inheritance, and related fiqh passages and are not contamination evidence by themselves. The phrase “القوانين الشرعية” on page 2514 occurs in a discussion of judicial qualifications and is not enough, on its own, to classify that page as modern inserted material. These were not automatically held.
