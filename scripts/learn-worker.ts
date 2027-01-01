/** Runs every cache of scripts/learn.ts on some of the halvings and posts the counts. */
import { parentPort, workerData } from "node:worker_threads";
import type { Learned } from "../src/core/learned-replay.ts";
import { replayLearned } from "../src/core/learned-replay.ts";
import type { Tally } from "../src/core/outcomes.ts";
import { replay, type Neighbours, type Stream } from "../src/core/replay.ts";
import { seeded, shuffled, splitNeeds } from "../src/core/split.ts";

export interface LearnJob {
  stream: Stream;
  neighbours: Neighbours;
  needs: number;
  lines: number[];
  targets: number[];
  seeds: number[];
  /** Needs that count as one in the loose reading, each pair as `a * needs + b`, both ways round. */
  overlapping: Set<number>;
}

export interface HalvingReading {
  tuning: Tally[];
  report: Tally[];
  learned: { bound: Learned; mean: Learned }[];
}
export interface Halving {
  seed: number;
  strict: HalvingReading;
  loose: HalvingReading;
}

const { stream, neighbours, needs, lines, targets, seeds, overlapping } = workerData as LearnJob;
const needOf = (question: number): number => stream.needs[question]!;
const strict = (stored: number, asked: number): boolean => needOf(stored) === needOf(asked);
const loose = (stored: number, asked: number): boolean =>
  strict(stored, asked) || overlapping.has(needOf(stored) * needs + needOf(asked));

const halvings = seeds.map((seed): Halving => {
  const split = splitNeeds(needs, (need) => need % 2 === 0, seed);
  const all = shuffled([...Array(stream.needs.length).keys()], seeded(seed));
  const tuningOrder = all.filter((question) => split.tuning.has(needOf(question)));
  const order = all.filter((question) => split.report.has(needOf(question)));
  // Drawn once, so that every cache meets the same questions with the same luck.
  const random = seeded(seed + 1_000_000);
  const luck = order.map(() => random());

  const read = (sameAnswer: typeof strict): HalvingReading => {
    const tallies = (arrivals: number[]): Tally[] =>
      lines.map((threshold) => {
        const { hits, wrong } = replay(stream, neighbours, {
          threshold,
          order: arrivals,
          block: arrivals.length,
          sameAnswer,
        });
        return { threshold, asked: arrivals.length, hits: hits[0]!, wrong: wrong[0]!, missed: 0 };
      });
    const learn = (target: number, by: "bound" | "mean"): Learned =>
      replayLearned(stream, neighbours, sameAnswer, { target, by, order, luck });
    return {
      tuning: tallies(tuningOrder),
      report: tallies(order),
      learned: targets.map((target) => ({
        bound: learn(target, "bound"),
        mean: learn(target, "mean"),
      })),
    };
  };
  return { seed, strict: read(strict), loose: read(loose) };
});
parentPort!.postMessage(halvings);
