/** What a set of readings comes to, in milliseconds. */
export interface Summary {
  mean: number;
  p50: number;
  p99: number;
}

/** The middle round, with the lowest and the highest beside it. */
export interface Spread {
  median: number;
  low: number;
  high: number;
}

/** The smallest reading that at least `share` of all readings do not pass (nearest rank). */
export function percentile(sorted: ArrayLike<number>, share: number): number {
  if (sorted.length === 0) throw new RangeError("no readings");
  if (!(share > 0 && share <= 1)) throw new RangeError(`share must be over 0 and at most 1`);
  return sorted[Math.ceil(share * sorted.length) - 1]!;
}

export function summarise(readings: readonly number[]): Summary {
  const sorted = Float64Array.from(readings).sort();
  return {
    p50: percentile(sorted, 0.5),
    p99: percentile(sorted, 0.99),
    mean: sorted.reduce((sum, ms) => sum + ms, 0) / sorted.length,
  };
}

const rounded = (ms: number): number => Number(ms.toFixed(3));

/** Each figure over the rounds. With an odd number of rounds the median is one that was measured. */
export function overRounds(rounds: readonly Summary[]): Record<keyof Summary, Spread> {
  const spread = (read: (round: Summary) => number): Spread => {
    const sorted = rounds.map(read).sort((a, b) => a - b);
    return {
      median: rounded(percentile(sorted, 0.5)),
      low: rounded(sorted[0]!),
      high: rounded(sorted.at(-1)!),
    };
  };
  return { mean: spread((r) => r.mean), p50: spread((r) => r.p50), p99: spread((r) => r.p99) };
}
