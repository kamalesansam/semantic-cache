/** What one limit gave at every line, in the order of `ReplayResults.lines`. */
export interface Kept {
  /** Answers kept at once, or how many further questions an answer is kept for. Null is no limit. */
  limit: number | null;
  /** Questions answered from the cache. */
  hits: number[];
  /** Of those, the ones that got the answer to a different need. */
  wrong: number[];
}

/** results/replay.json, written by scripts/replay.ts. */
export interface ReplayResults {
  measuredOn: string;
  /** Questions that arrive, one for each tick of the clock, and the needs behind them. */
  arrivals: number;
  needs: number;
  /** The seed that shuffled them, and how many arrivals one block counts. */
  seed: number;
  block: number;
  lines: number[];
  /** The cache with a limit on its size, the smallest first and no limit last, with the answers given in each block at each line. */
  sizes: (Kept & { blocks: number[][] })[];
  /** The cache with a limit on age and none on size. */
  ages: Kept[];
  /** More detail at the line the page starts at. */
  start: {
    line: number;
    /** Wrong answers in each block, one row for each size. */
    wrongBlocks: number[][];
    /** Hits for each size when the oldest answer makes room, in place of the least recently used one. */
    oldestFirst: number[];
    /** How many orders of arrival were tried, the first seed included, and each size's lowest, middle and highest count of hits. */
    orders: number;
    spread: { low: number; median: number; high: number }[];
  };
}
