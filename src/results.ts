import type { Tally } from "./core/outcomes.ts";

/** One question that arrived and the stored question nearest to it, with the label of each. */
export interface Pair {
  asked: string;
  askedNeed: string;
  stored: string;
  storedNeed: string;
  similarity: number;
}

/** One half of the needs: the tally of its questions at every line. */
export interface Half {
  needs: number;
  asked: number;
  lines: Tally[];
}

/** The line chosen for one target, and how the same rule did over many halvings. */
export interface Pick {
  /** The share of the answers given that may be wrong. */
  target: number;
  line: number;
  /** Halvings in which the report half stayed within the target. */
  held: number;
  /** Halvings in which the rule fell back to 1.00, where only the same words are answered. */
  exactOnly: number;
  /** The report half's wrong share in the middle halving, and the share that one halving in twenty reaches. */
  median: number;
  high: number;
}

/** results/results.json, written by scripts/eval.ts. Every number on the page and in the README comes from it. */
export interface Results {
  measuredOn: string;
  data: { name: string; commit: string; licence: string };
  model: { name: string; revision: string; dims: number };
  /** Questions the cache holds, and how many needs they cover. */
  stored: number;
  storedNeeds: number;
  needs: number;
  /** Questions that arrive, and how many of them ask for something the cache holds an answer to. */
  asked: number;
  answerable: number;
  /** Questions that arrive in the exact words of a stored one. */
  exact: { hits: number; wrong: number };
  /** The line the page starts at: a round number, not a tuned one. */
  startLine: number;
  /** Wrong answers at the starting line that went to questions whose need the cache has never answered. */
  wrongOnNew: number;
  /** The tally at every line from 0.50 to 1.00, in hundredths. */
  lines: Tally[];
  /** Questions per hundredth of likeness, from 0.99 down to 0.35. */
  profile: { from: number; right: number; wrong: number }[];
  /** The same measurement with what a browser uses: 8-bit weights for the question, one byte per value for the stored vectors. */
  browser: {
    lines: Tally[];
    /** Questions that end on the other side of the starting line than they do at full precision. */
    otherSide: number;
  };
  /** A line chosen on half of the needs and checked on the other half. */
  choice: {
    seed: number;
    tuning: Half;
    report: Half;
    /** How many ways the needs were halved, this seed included, to see how often a target holds. */
    draws: number;
    picks: Pick[];
  };
  /** The eight rows of the day-book, the most alike first. */
  dayBook: Pair[];
  /** The question the page has already looked up when it opens, with its three nearest stored questions. */
  example: {
    asked: string;
    need: string;
    nearest: { stored: string; need: string; similarity: number }[];
  };
}
