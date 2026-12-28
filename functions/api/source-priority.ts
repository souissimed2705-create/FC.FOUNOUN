export const DARDIR_WORK = "الشرح الصغير للدردير على أقرب المسالك";
export const MINAH_WORK = "منح الجليل شرح مختصر خليل";

export interface ReviewedLibraryMatch {
  passage: {
    source: { work: string };
    reviewStatus: string;
    scholarlyReviewStatus: string;
  };
}

/**
 * Apply the source policy after retrieval:
 * - only passages with both textual and scholarly approval are eligible;
 * - Dardir is primary;
 * - Minah is used only as a fallback when Dardir has no eligible match,
 *   or as a supplement when the caller explicitly identifies a need for detail.
 * This helper does not decide semantic relevance or whether a ruling is covered.
 */
export function selectTieredMatches<T extends ReviewedLibraryMatch>(
  dardirMatches: T[],
  minahMatches: T[],
  needsMinahSupplement = false,
): T[] {
  const approvedDardir = dardirMatches.filter(isApproved);
  const approvedMinah = minahMatches.filter(isApproved);

  if (approvedDardir.length === 0) return approvedMinah;
  return needsMinahSupplement
    ? [...approvedDardir, ...approvedMinah]
    : approvedDardir;
}

function isApproved(match: ReviewedLibraryMatch): boolean {
  return (
    match.passage.source.work === DARDIR_WORK ||
    match.passage.source.work === MINAH_WORK
  ) &&
    match.passage.reviewStatus === "verified" &&
    match.passage.scholarlyReviewStatus === "verified";
}
