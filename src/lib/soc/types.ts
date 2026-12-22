export interface SocCandidate {
  soc: string;
  title: string;
  /** 0–1. ≥0.85 preselects with a visible confirm gate. */
  confidence: number;
  /** One-line "why this matches" shown next to the candidate. */
  why: string;
  /** Set when the learned SocTitleMap cache matched this title. */
  fromLearnedCache?: boolean;
}

export interface SocSearchResult {
  candidates: SocCandidate[];
  /**
   * True when the top two candidates are close — the UI asks the
   * primary-duties question instead of preselecting (hybrid titles like
   * "Office Manager/Bookkeeper").
   */
  ambiguous: boolean;
  /** Which engine produced candidates: onet-live | offline-index. */
  engine: string;
}
