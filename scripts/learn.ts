/**
 * One line for every question against a line learned for each stored question, after the vCache
 * paper (https://arxiv.org/abs/2502.03771).
 *
 * The needs are halved as in scripts/eval.ts, in 100 ways. The questions of each half arrive in a
 * shuffled order at a cache that starts empty. The first half chooses the single line for a target.
 * The second half then meets a cache with that line and a cache that learns as it goes, which needs
 * no first half. Each also meets every other single line, so that the learned one can be held
 * against the best line there was at the same number of wrong answers.
 *
 * The stricter line, chosen for half of the target, was added after the first results were seen: the
 * review showed that a single line can be cautious too.
 *
 * As in the paper, a target is a share of all questions asked, not of the answers given.
 *
 * Writes results/learned.json, or with --check compares it with a fresh run.
 */
import { readFile, writeFile } from "node:fs/promises";
import { chooseLine, mostWithin, wrongOfAll } from "../src/core/choose.ts";
import type { Tally } from "../src/core/outcomes.ts";
import { compareLearned } from "../src/core/reproduce.ts";
import type {
  Causes,
  LearnedMethod,
  LearnedResults,
  Method,
  Reading,
} from "../src/learned-results.ts";
import type { Halving, HalvingReading, LearnJob } from "./learn-worker.ts";
import { loadStream, onThreads } from "./neighbours.ts";
import { CAUSES_PATH, LEARNED_PATH } from "./source.ts";

/** Fixed before any figure of this comparison was seen, and not tuned since. So are the grid and the rules in src/core/belief.ts and src/core/learned-replay.ts. */
const SEED = 1;
const HALVINGS = 100;
const TARGETS = [0.01, 0.02, 0.05, 0.1];
const LINES = Array.from({ length: 51 }, (_, i) => (50 + i) / 100);

const { needs, questions, stream, neighbours } = await loadStream(LINES[0]!);

const causes = JSON.parse(await readFile(CAUSES_PATH, "utf8")) as Causes;
const needOf = new Map<string, number[]>();
for (const [text, need] of questions) needOf.set(text, [...(needOf.get(text) ?? []), need]);
const overlapping = new Set<number>();
for (const { asked, stored, cause } of causes.pairs) {
  if (cause !== "labels") continue;
  const [a, b] = [needOf.get(asked), needOf.get(stored)];
  if (a?.length !== 1 || b?.length !== 1)
    throw new Error(`"${asked}" and "${stored}" do not each have one label`);
  overlapping.add(a[0]! * needs.length + b[0]!).add(b[0]! * needs.length + a[0]!);
}

const halvings = (
  await onThreads<Halving[]>("./learn-worker.ts", (part, parts): LearnJob => ({
    stream,
    neighbours,
    needs: needs.length,
    lines: LINES,
    targets: TARGETS,
    seeds: Array.from({ length: HALVINGS }, (_, i) => SEED + i).filter(
      (_, i) => i % parts === part,
    ),
    overlapping,
  }))
)
  .flat()
  .sort((a, b) => a.seed - b.seed);

/** The value that this share of the halvings lies under. */
const at = (values: number[], share: number): number =>
  values.toSorted((a, b) => a - b)[Math.floor(share * values.length)]!;

interface Run {
  asked: number;
  hits: number;
  wrong: number;
}
const method = (runs: Run[], target: number): Method => ({
  held: runs.filter((r) => r.wrong / r.asked <= target).length,
  hits: at(
    runs.map((r) => r.hits / r.asked),
    0.5,
  ),
  wrong: at(
    runs.map((r) => r.wrong / r.asked),
    0.5,
  ),
  high: at(
    runs.map((r) => r.wrong / r.asked),
    0.95,
  ),
  first: { hits: runs[0]!.hits, wrong: runs[0]!.wrong },
});

function reading(each: HalvingReading[]): Reading {
  const asked = each.map((h) => h.report[0]!.asked);
  const learned = (i: number, by: "bound" | "mean"): LearnedMethod => {
    const runs = each.map((h, k) => ({ ...h.learned[i]![by], asked: asked[k]! }));
    const rivals = each.map((h, k) => mostWithin(h.report, runs[k]!.wrong));
    return {
      ...method(runs, TARGETS[i]!),
      rival: at(
        rivals.map((hits, k) => hits / asked[k]!),
        0.5,
      ),
      ahead: runs.filter((r, k) => r.hits > rivals[k]!).length,
      compared: at(
        runs.map((r) => r.compared / r.asked),
        0.5,
      ),
      kept: runs[0]!.held,
    };
  };
  return {
    targets: TARGETS.map((target, i) => {
      const chosenFor = (share: number): Tally[] =>
        each.map(({ tuning, report }) => {
          const line = chooseLine(tuning, share, wrongOfAll);
          if (!line) throw new Error(`no line keeps wrong answers within ${share}`);
          return report.find((t) => t.threshold === line.threshold)!;
        });
      const chosen = chosenFor(target);
      return {
        target,
        line: chosen[0]!.threshold,
        single: method(chosen, target),
        stricter: method(chosenFor(target / 2), target),
        bound: learned(i, "bound"),
        mean: learned(i, "mean"),
      };
    }),
    lines: each[0]!.report.map(({ threshold, hits, wrong }) => ({ threshold, hits, wrong })),
  };
}

const results: LearnedResults = {
  measuredOn: new Date().toISOString().slice(0, 10),
  halvings: HALVINGS,
  seed: SEED,
  asked: halvings[0]!.strict.report[0]!.asked,
  strict: reading(halvings.map((h) => h.strict)),
  loose: reading(halvings.map((h) => h.loose)),
  overlapping: [...overlapping]
    .map((pair): [number, number] => [Math.floor(pair / needs.length), pair % needs.length])
    .filter(([a, b]) => a < b)
    .sort(([a, b], [c, d]) => a - c || b - d)
    .map(([a, b]) => [needs[a]!, needs[b]!]),
};

if (process.argv.includes("--check")) {
  const committed = JSON.parse(await readFile(LEARNED_PATH, "utf8")) as LearnedResults;
  const { problems, largest } = compareLearned(committed, results);
  console.log(`largest difference in a count of the first halving: ${largest}`);
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exit(1);
  console.log(`${LEARNED_PATH} is reproduced`);
} else {
  await writeFile(LEARNED_PATH, `${JSON.stringify(results, null, 1)}\n`);
  console.log(`wrote ${LEARNED_PATH}`);
}
