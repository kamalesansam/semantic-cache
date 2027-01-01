/**
 * What a cache knows about one stored answer: at which similarities it has turned out to be the
 * right one to give. Rebuilt from the paper on vCache (https://arxiv.org/abs/2502.03771). None of
 * its code is used.
 *
 * As in the paper, the chance that the answer is right for a question at similarity `s` is taken to
 * be 1 / (1 + exp(-steepness * (s - middle))), with both parameters unknown and every value of them
 * as likely as any other before the first observation. The paper fits the two and then steps back
 * to the edge of a confidence band. That fit has no solution while every observation agrees, which
 * is how each stored answer begins. So this keeps the weight of every pair of values on a grid.
 */
const MIDDLES = Array.from({ length: 51 }, (_, i) => i / 50);
const STEEPNESSES = Array.from({ length: 20 }, (_, i) => 5 * (i + 1));
const CELLS = MIDDLES.length * STEEPNESSES.length;
/** How finely `bound` tries values. */
const STEPS = 200;

const middleOf = Float64Array.from({ length: CELLS }, (_, i) => MIDDLES[i % MIDDLES.length]!);
const steepnessOf = Float64Array.from(
  { length: CELLS },
  (_, i) => STEEPNESSES[Math.floor(i / MIDDLES.length)]!,
);
const chance = (cell: number, similarity: number): number =>
  1 / (1 + Math.exp(-steepnessOf[cell]! * (similarity - middleOf[cell]!)));

export class Belief {
  /** The weight of each cell of the grid. They add up to 1. */
  private readonly weights = new Float64Array(CELLS).fill(1 / CELLS);
  private readonly above = new Float64Array(STEPS + 1);

  /** Learns that the answer was right, or wrong, for a question this similar. */
  observe(similarity: number, right: boolean): void {
    const { weights } = this;
    let sum = 0;
    for (let i = 0; i < CELLS; i++) {
      const p = chance(i, similarity);
      sum += weights[i]! *= right ? p : 1 - p;
    }
    for (let i = 0; i < CELLS; i++) weights[i]! /= sum;
  }

  /**
   * A cautious figure for the chance that the answer is right, in the manner of the paper's equation
   * 11: the best product of a chance and how sure it is that the real one is no lower. The paper
   * takes one pair of values from the edge of a band, and its experiments move only the middle. This
   * looks at the chance itself over every pair, rounded down. Never above `mean`.
   */
  bound(similarity: number): number {
    const { weights, above } = this;
    above.fill(0);
    for (let i = 0; i < CELLS; i++)
      above[Math.floor(chance(i, similarity) * STEPS)]! += weights[i]!;
    let sure = 0;
    let best = 0;
    for (let step = STEPS; step > 0; step--) {
      sure += above[step]!;
      best = Math.max(best, (sure * step) / STEPS);
    }
    return best;
  }

  /** The chance itself, averaged over what the two parameters may be. */
  mean(similarity: number): number {
    let sum = 0;
    for (let i = 0; i < CELLS; i++) sum += this.weights[i]! * chance(i, similarity);
    return sum;
  }
}

/**
 * How often to ask the model anyway, so that wrong answers stay within `target` of all questions
 * when a stored answer is right with this chance (the paper's equation 8).
 */
export const askAnyway = (chanceRight: number, target: number): number =>
  chanceRight >= 1 - target ? 0 : 1 - target / (1 - chanceRight);
