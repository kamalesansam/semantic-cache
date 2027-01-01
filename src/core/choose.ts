import type { Tally } from "./outcomes.ts";

/** Wrong answers as a share of the answers given: what somebody who gets a cached answer faces. */
export const wrongShare = ({ hits, wrong }: Tally): number => (hits === 0 ? 0 : wrong / hits);

/** Wrong answers as a share of every question asked: what the vCache paper holds to its target. */
export const wrongOfAll = ({ asked, wrong }: Tally): number => wrong / asked;

/**
 * The lowest line whose wrong share is within the target, so the most answers the target allows.
 * Undefined when no line that answers anything holds it.
 */
export function chooseLine(
  tallies: readonly Tally[],
  target: number,
  share: (tally: Tally) => number = wrongShare,
): Tally | undefined {
  return tallies
    .filter((t) => t.hits > 0 && share(t) <= target)
    .reduce<Tally | undefined>(
      (low, t) => (!low || t.threshold < low.threshold ? t : low),
      undefined,
    );
}

/** One halving: the line the tuning side chose, and what the report side made of it. */
export interface Draw {
  line: number;
  wrong: number;
}

/** What many halvings say about a target: how often the chosen line kept it on the side that had no say. */
export function summarise(
  draws: readonly Draw[],
  target: number,
): { held: number; exactOnly: number; median: number; high: number } {
  const wrong = draws.map((d) => d.wrong).sort((a, b) => a - b);
  const at = (share: number): number => wrong[Math.floor(share * wrong.length)]!;
  return {
    held: wrong.filter((w) => w <= target).length,
    exactOnly: draws.filter((d) => d.line === 1).length,
    median: at(0.5),
    high: at(0.95),
  };
}

/** The most questions any one line answers with no more wrong answers than this. */
export const mostWithin = (tallies: readonly Tally[], wrong: number): number =>
  Math.max(0, ...tallies.filter((t) => t.wrong <= wrong).map((t) => t.hits));
