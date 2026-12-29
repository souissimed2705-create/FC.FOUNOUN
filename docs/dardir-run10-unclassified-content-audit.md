# Run 10 — Audit of Unclassified OCR Pages

Date: 2026-12-29

## Purpose and method

A second content-level pass was made over `unclassified-pages.jsonl` and `page-audit.csv` from artifact `18109689491`. This is a text-only audit. It does not use page images and does not certify the identity of the printed source.

## Main finding

The 388 unclassified pages are not all missing Dardir commentary. Many are front matter or indexes, and a number of pages in the middle of the book contain long, coherent modern explanatory prose that is plainly not the wording of al-Dardir's *al-Sharh al-Saghir*. These pages must not be automatically reassigned to the Dardir corpus merely because their OCR text is substantial or because a page header mentions a fiqh chapter.

Examples inspected:

- Page 607: heading fragment related to zakat, followed by modern explanatory prose about the state's role, public services, taxation, and public finance.
- Pages 608–609: continued modern discussion of zakat, taxation, and contemporary legal/economic systems.
- Pages 1049–1052 and 1066–1067: modern comparative discussion under jihad/siyar headings, including contemporary international-law concepts and explanatory prose.
- Pages 1575–1579: modern explanatory discussion of contract theory and contemporary legal systems under the sales section.
- Pages 2649–2651: modern comparative discussion of criminal procedure, personal liberty, and contemporary legal theory under the criminal offences section.

These examples demonstrate that chapter headings alone do not prove that the following text is Dardir's authored commentary. The material appears to be a separate modern explanatory layer or editorial material embedded in the scanned volume; its exact bibliographic identity must be established from the original PDF before assigning authorship.

## Distribution signal

Of 388 unclassified pages, 205 fall within the broad main-body page span 40–3137. The remaining pages are concentrated in front matter and the late index/appendix region. All 205 middle-span records were marked `NO_SEPARATOR` by the run-10 layout audit. Their existence is a reason to inspect the original page layout, not a reason to merge their OCR into the Dardir text.

## Required handling

1. Keep all unclassified pages outside the searchable Dardir corpus.
2. Do not infer authorship from chapter labels, page length, or neighboring page numbers.
3. Identify the bibliographic nature of the modern explanatory layer from the title page, preface, and source PDF.
4. Inspect the page images around representative clusters (including 606–609, 1049–1052, 1066–1067, 1575–1579, and 2649–2651) before changing the page-separation rules.
5. If these pages are from an editor's or another author's study, keep them as a separate source only if the project owner later approves that source. They are not silently admissible under the two-reference policy.

## Conclusion

The run-10 candidate count is a mechanical extraction count, not a count of verified Dardir pages. This audit strengthens the exclusion boundary: unclassified OCR must remain quarantined until the source layer and authorship are established. No API, answer corpus, or searchable production library was changed.
