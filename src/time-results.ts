import type { Spread, Summary } from "./core/timing.ts";

type Timed = Record<keyof Summary, Spread>;

/** results/time.json, written by scripts/time.ts. Milliseconds. The figures belong to the machine that ran it. */
export interface TimeResults {
  measuredOn: string;
  machine: { cpu: string; cores: number; system: string; node: string };
  /** The workflow run that measured it, or null when it was run by hand. */
  run: string | null;
  /** Questions in the cache, questions looked up in each round, and rounds. */
  stored: number;
  asked: number;
  rounds: number;
  threshold: number;
  /** The whole lookup, for every question. */
  lookup: Timed;
  /** Turning the question into a vector. Questions in the exact words of a stored one skip it and are not in it. */
  embed: Timed;
  /** The rest of the lookup for the same questions: the exact words, then the comparison with every stored vector. */
  search: Timed;
}
