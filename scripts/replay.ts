/**
 * Replays a queue of questions: 13,000 of the 13,083 questions of BANKING77 arrive once each, in a shuffled order, at a
 * cache that starts empty. A question the cache cannot answer goes to the model, and its answer is
 * stored. The run is repeated with less room and with less time to keep an answer.
 *
 * The data has no order of arrival, no popularity and no answer that goes out of date. So the order
 * is a shuffle, and the cost of forgetting can be measured while its benefit cannot.
 *
 * Writes results/replay.json, or with --check compares it with a fresh run.
 */
import { readFile, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { exactKey } from "../src/core/normalize.ts";
import type { Questions } from "../src/core/questions.ts";
import {
  listNeighbours,
  replay,
  type Pairs,
  type Replayed,
  type Stream,
} from "../src/core/replay.ts";
import { compareReplays } from "../src/core/reproduce.ts";
import { seeded, shuffled } from "../src/core/split.ts";
import type { ReplayResults } from "../src/replay-results.ts";
import type { PairsJob } from "./pairs-worker.ts";
import {
  EMBEDDER,
  EVAL_DTYPE,
  QUESTIONS_PATH,
  REPLAY_PATH,
  START_LINE,
  VECTORS_DIR,
} from "./source.ts";

/** Fixed before any figure of the replay was seen, and not tuned since. */
const SEED = 1;
const ARRIVALS = 13_000;
const BLOCK = 1000;
const SIZES = [100, 300, 1000, 3000, null];
const AGES = [100, 300, 1000, 3000];
const ORDERS = 100;
const LINES = Array.from({ length: 51 }, (_, i) => (50 + i) / 100);

const { needs, stored, asked } = JSON.parse(await readFile(QUESTIONS_PATH, "utf8")) as Questions;
const questions = [...stored, ...asked];

const parts = await Promise.all(
  ["stored", "asked"].map((name) => readFile(join(VECTORS_DIR, `${name}.${EVAL_DTYPE}.bin`))),
);
const vectors = new Float32Array(new SharedArrayBuffer(Buffer.concat(parts).length));
new Uint8Array(vectors.buffer).set(Buffer.concat(parts));
if (vectors.length !== questions.length * EMBEDDER.dims)
  throw new Error(`the vectors hold ${vectors.length} values. Run npm run embed.`);

const first = new Map<string, number>();
const sameWords = questions.map(([text], i) => {
  const key = exactKey(text);
  if (!first.has(key)) first.set(key, i);
  return first.get(key)!;
});
const stream: Stream = { needs: questions.map(([, need]) => need), sameWords };

/** 86 million comparisons, shared between the processor's cores. */
const threads = Math.min(8, availableParallelism());
const neighbours = listNeighbours(
  questions.length,
  await Promise.all(
    Array.from({ length: threads }, (_, part) => {
      const { promise, resolve, reject } = Promise.withResolvers<Pairs>();
      const job: PairsJob = {
        vectors,
        dims: EMBEDDER.dims,
        floor: LINES[0]!,
        part,
        parts: threads,
      };
      new Worker(new URL("./pairs-worker.ts", import.meta.url), { workerData: job })
        .once("message", resolve)
        .once("error", reject);
      return promise;
    }),
  ),
);

const orderOf = (seed: number): number[] =>
  shuffled([...questions.keys()], seeded(seed)).slice(0, ARRIVALS);
const order = orderOf(SEED);
const total = (counts: number[]): number => counts.reduce((sum, n) => sum + n, 0);
const atEveryLine = (limits: { maxEntries?: number | undefined; ttl?: number }): Replayed[] =>
  LINES.map((threshold) =>
    replay(stream, neighbours, { threshold, order, block: BLOCK, ...limits }),
  );

const sizes = SIZES.map((limit) => {
  const runs = atEveryLine({ maxEntries: limit ?? undefined });
  return { limit, runs };
});
const atStart = LINES.indexOf(START_LINE);
const orders = Array.from({ length: ORDERS }, (_, i) => orderOf(SEED + i));

const results: ReplayResults = {
  measuredOn: new Date().toISOString().slice(0, 10),
  arrivals: ARRIVALS,
  needs: needs.length,
  seed: SEED,
  block: BLOCK,
  lines: LINES,
  sizes: sizes.map(({ limit, runs }) => ({
    limit,
    hits: runs.map((r) => total(r.hits)),
    wrong: runs.map((r) => total(r.wrong)),
    blocks: runs.map((r) => r.hits),
  })),
  ages: AGES.map((limit) => {
    const runs = atEveryLine({ ttl: limit });
    return {
      limit,
      hits: runs.map((r) => total(r.hits)),
      wrong: runs.map((r) => total(r.wrong)),
    };
  }),
  start: {
    line: START_LINE,
    wrongBlocks: sizes.map(({ runs }) => runs[atStart]!.wrong),
    oldestFirst: SIZES.map((limit) =>
      total(
        replay(stream, neighbours, {
          threshold: START_LINE,
          order,
          block: BLOCK,
          maxEntries: limit ?? undefined,
          oldestFirst: true,
        }).hits,
      ),
    ),
    orders: ORDERS,
    spread: SIZES.map((limit) => {
      const hits = orders
        .map((each) =>
          total(
            replay(stream, neighbours, {
              threshold: START_LINE,
              order: each,
              block: BLOCK,
              maxEntries: limit ?? undefined,
            }).hits,
          ),
        )
        .sort((a, b) => a - b);
      return { low: hits[0]!, median: hits[Math.floor(ORDERS / 2)]!, high: hits.at(-1)! };
    }),
  },
};

if (process.argv.includes("--check")) {
  const committed = JSON.parse(await readFile(REPLAY_PATH, "utf8")) as ReplayResults;
  const { problems, largest } = compareReplays(committed, results);
  console.log(`largest difference in a count: ${largest}`);
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exit(1);
  console.log(`${REPLAY_PATH} is reproduced`);
} else {
  // Rows of numbers stay on one line, so that a change can be read.
  const text = JSON.stringify(results, null, 1).replace(/\[[\s\d.,]*\]/g, (row) =>
    row.replace(/\s+/g, ""),
  );
  await writeFile(REPLAY_PATH, `${text}\n`);
  console.log(`wrote ${REPLAY_PATH}`);
}
