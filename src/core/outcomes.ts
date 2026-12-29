/** What the eval knows about one question that arrived: its nearest stored question, and whether both need the same answer. */
export interface Match {
  /** Position of the nearest stored question. */
  stored: number;
  similarity: number;
  /** The two carry the same label, so the stored answer is right for the new question. */
  same: boolean;
}

export interface Tally {
  threshold: number;
  asked: number;
  /** Questions answered from the cache, right or wrong. */
  hits: number;
  /** Hits that gave the answer to a different question. */
  wrong: number;
  /** Questions sent to the model although the nearest stored answer was right. */
  missed: number;
}

export function tally(matches: readonly Match[], threshold: number): Tally {
  let hits = 0;
  let wrong = 0;
  let missed = 0;
  for (const { similarity, same } of matches) {
    if (similarity >= threshold) {
      hits++;
      if (!same) wrong++;
    } else if (same) missed++;
  }
  return { threshold, asked: matches.length, hits, wrong, missed };
}

/** Adds tallies of separate questions taken at one threshold. */
export function addTallies(parts: readonly Tally[], threshold: number): Tally {
  const sum: Tally = { threshold, asked: 0, hits: 0, wrong: 0, missed: 0 };
  for (const part of parts) {
    sum.asked += part.asked;
    sum.hits += part.hits;
    sum.wrong += part.wrong;
    sum.missed += part.missed;
  }
  return sum;
}

/** A similarity as the page and the results file keep it: four decimals, rounded down so that no rounding turns a miss into a hit. */
export function keep(similarity: number): number {
  return Math.min(1, Math.floor(similarity * 10_000 + 1e-6) / 10_000);
}
