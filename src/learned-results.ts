/** Why a stored answer counted as wrong. */
export type Cause = "labels" | "detail" | "direction" | "need";

/** results/causes.json, sorted by hand. */
export interface Causes {
  line: number;
  sortedBy: string;
  causes: Record<Cause, string>;
  pairs: { asked: string; stored: string; cause: Cause }[];
}

/** One method over every halving. Shares are of all questions asked. */
export interface Method {
  /** Halvings in which wrong answers stayed within the target. */
  held: number;
  /** The middle halving's share answered from the cache, and its share answered wrong. */
  hits: number;
  wrong: number;
  /** The share answered wrong that one halving in twenty reaches. */
  high: number;
  /** The first halving, in questions. */
  first: { hits: number; wrong: number };
}

export interface LearnedMethod extends Method {
  /** The middle share that the best single line answers with no more wrong answers than this method gave, picked after the fact. */
  rival: number;
  /** Halvings in which this method answered more than that line. */
  ahead: number;
  /** Model answers compared with a stored one, as a share of all questions, in the middle halving. */
  compared: number;
  /** Answers held at the end of the first halving. */
  kept: number;
}

/** One way to read the labels. */
export interface Reading {
  targets: {
    target: number;
    /** The line the first half chose. */
    line: number;
    single: Method;
    /** A single line chosen for half of the target. Added after the other figures were seen. */
    stricter: Method;
    /** A line learned for each stored question, decided by the paper's bound, and by the average. */
    bound: LearnedMethod;
    mean: LearnedMethod;
  }[];
  /** What every single line gives in the second half of the first halving. */
  lines: { threshold: number; hits: number; wrong: number }[];
}

/** results/learned.json, written by scripts/learn.ts. */
export interface LearnedResults {
  measuredOn: string;
  halvings: number;
  seed: number;
  /** Questions in the second half of the first halving. */
  asked: number;
  /** Labels as they are, and with the pairs of labels that turned out to hold the same question counted as one. */
  strict: Reading;
  loose: Reading;
  /** The pairs of labels that the loose reading counts as one. */
  overlapping: [string, string][];
}
