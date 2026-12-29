#!/usr/bin/env python3
"""Build a provisional Dardir-only candidate corpus from the run-10 OCR artifact.

The source artifact and raw OCR files are never modified. This script applies
only the documented page exclusions and the page-3133 author/completer split.
It does not certify OCR accuracy or scholarly correctness.
"""
from __future__ import annotations

import argparse
import csv
import json
import zipfile
from pathlib import Path


def in_ranges(page: int, ranges: list[dict]) -> dict | None:
    for item in ranges:
        if "pages" in item and page in item["pages"]:
            return item
        if "range" in item and item["range"][0] <= page <= item["range"][1]:
            return item
    return None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-zip", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--output-dir", required=True, type=Path)
    args = parser.parse_args()

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    with zipfile.ZipFile(args.input_zip) as archive:
        raw_rows = [
            json.loads(line)
            for line in archive.read("dardir-main-text.jsonl").decode("utf-8").splitlines()
            if line.strip()
        ]

    excluded = manifest["excludePages"]
    hold_pages = set()
    for item in manifest.get("holdForOCRReview", []):
        hold_pages.update(item.get("pages", []))
    short_pages = set(manifest.get("shortButPotentiallyValidPages", []))
    split_rules = {item["page"]: item for item in manifest.get("splitPages", [])}

    candidate_rows = []
    excluded_rows = []
    for row in sorted(raw_rows, key=lambda item: int(item["pdfPage"])):
        page = int(row["pdfPage"])
        text = row.get("text", "").strip()
        exclusion = in_ranges(page, excluded)
        if exclusion:
            excluded_rows.append({
                "pdfPage": page,
                "action": exclusion["action"],
                "reason": exclusion["reason"],
                "originalChars": len(text),
            })
            continue

        if page in hold_pages:
            excluded_rows.append({
                "pdfPage": page,
                "action": "hold_out_pending_re-OCR_or_visual_check",
                "reason": "Explicitly listed in holdForOCRReview.",
                "originalChars": len(text),
            })
            continue

        flags = []
        if page in short_pages:
            flags.append("short_page_keep_pending_visual_review")
        if len(text) < 100:
            flags.append("under_100_characters_review_ocr")
        if not text:
            flags.append("empty_text_review")

        split = split_rules.get(page)
        if split:
            marker = split["splitBeforeExactPhrase"]
            if marker not in text:
                excluded_rows.append({
                    "pdfPage": page,
                    "action": "hold_out_split_marker_not_found",
                    "reason": "Required page-3133 boundary phrase was not found; do not ingest unsplit text.",
                    "originalChars": len(text),
                })
                continue
            text = text.split(marker, 1)[0].rstrip()
            flags.append("page_3133_split_before_later_completer")

        candidate_rows.append({
            "pdfPage": page,
            "text": text,
            "reviewStatus": "provisional_ocr_not_scholarly_verified",
            "flags": flags,
        })

    args.output_dir.mkdir(parents=True, exist_ok=True)
    candidate_path = args.output_dir / "dardir-run10-candidate.jsonl"
    excluded_path = args.output_dir / "dardir-run10-excluded-and-held.jsonl"
    with candidate_path.open("w", encoding="utf-8") as out:
        for row in candidate_rows:
            out.write(json.dumps(row, ensure_ascii=False) + "\n")
    with excluded_path.open("w", encoding="utf-8") as out:
        for row in excluded_rows:
            out.write(json.dumps(row, ensure_ascii=False) + "\n")

    summary = {
        "inputArtifact": manifest["source"]["artifactId"],
        "rawSeparatedPages": len(raw_rows),
        "candidatePages": len(candidate_rows),
        "excludedOrHeldPages": len(excluded_rows),
        "page3133SplitApplied": any(
            "page_3133_split_before_later_completer" in row["flags"]
            for row in candidate_rows
        ),
        "candidateStatus": "provisional_only_not_for_answering",
        "rawSourceModified": False,
        "visualAndScholarlyReviewRequired": True,
    }
    (args.output_dir / "summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    with (args.output_dir / "page-audit.csv").open("w", newline="", encoding="utf-8-sig") as out:
        writer = csv.writer(out)
        writer.writerow(["pdf_page", "result", "characters", "flags_or_reason"])
        for row in candidate_rows:
            writer.writerow([row["pdfPage"], "candidate", len(row["text"]), ";".join(row["flags"])])
        for row in excluded_rows:
            writer.writerow([row["pdfPage"], row["action"], row["originalChars"], row["reason"]])

    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
