import { askAnyway, Belief } from "./belief.ts";
import type { Neighbours } from "./replay.ts";

export interface LearnedOptions {
  /** The share of all questions that may get a wrong answer. */
  target: number;
  /** Which figure decides: the paper's cautious bound, or the average. */
  by: "bound" | "mean";
  /** The order of arrival, as positions in the stream. */
  order: ArrayLike<number>;
  /** One number from 0 to 1 for each arrival, which decides whether the model is asked anyway. */
  luck: ArrayLike<number>;
}

export interface Learned {
  hits: number;
  wrong: number;
  /** Model answers that were compared with a stored one, to learn whether that one was right. */
  compared: number;
  /** Answers held at the end. */
  held: number;
}

/**
 * A cache that learns a line for each stored question, after Algorithm 1 of the vCache paper. Every
 * answer the model gives is compared with the nearest stored one. If they agree, the new question is
 * not stored, and the stored one has learned something. A stored answer nothing is known about yet
 * is never given. A nearest question outside `neighbours` counts as none.
 */
export function replayLearned(
  { sameWords }: { sameWords: ArrayLike<number> },
  { start, ids, similarities }: Neighbours,
  sameAnswer: (stored: number, asked: number) => boolean,
  { target, by, order, luck }: LearnedOptions,
): Learned {
  const held = new Uint8Array(sameWords.length);
  const byWords = new Map<number, number>();
  const beliefs = new Map<number, Belief>();
  let [hits, wrong, compared] = [0, 0, 0];

  for (let now = 0; now < order.length; now++) {
    const question = order[now]!;
    const give = (stored: number): void => {
      hits++;
      if (!sameAnswer(stored, question)) wrong++;
    };
    const same = byWords.get(sameWords[question]!);
    if (same !== undefined) {
      give(same);
      continue;
    }
    let at = start[question]!;
    const end = start[question + 1]!;
    while (at < end && !held[ids[at]!]) at++;
    if (at < end) {
      const nearest = ids[at]!;
      const similarity = similarities[at]!;
      let belief = beliefs.get(nearest);
      if (belief && luck[now]! > askAnyway(belief[by](similarity), target)) {
        give(nearest);
        continue;
      }
      const agrees = sameAnswer(nearest, question);
      if (!belief) beliefs.set(nearest, (belief = new Belief()));
      belief.observe(similarity, agrees);
      compared++;
      if (agrees) continue;
    }
    held[question] = 1;
    byWords.set(sameWords[question]!, question);
  }
  return { hits, wrong, compared, held: byWords.size };
}
