/** Two halves of the needs: one to choose on, the other to report on. */
export interface Split {
  tuning: ReadonlySet<number>;
  report: ReadonlySet<number>;
}

/** Mulberry32: a small seeded generator, so that a split is the same on every machine. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** A copy in a random order (Fisher-Yates). */
export function shuffled(items: readonly number[], random: () => number): number[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Splits by need, not by question: two wordings of one need are too alike to sit on both sides.
 * The needs the cache holds and those it does not are halved separately, so that both sides ask for
 * something new about as often. An odd one goes to the tuning side.
 */
export function splitNeeds(needs: number, inStore: (need: number) => boolean, seed: number): Split {
  const random = seeded(seed);
  const all = Array.from({ length: needs }, (_, need) => need);
  const tuning = new Set<number>();
  const report = new Set<number>();
  for (const group of [all.filter(inStore), all.filter((need) => !inStore(need))]) {
    const half = Math.ceil(group.length / 2);
    for (const [i, need] of shuffled(group, random).entries())
      (i < half ? tuning : report).add(need);
  }
  return { tuning, report };
}
