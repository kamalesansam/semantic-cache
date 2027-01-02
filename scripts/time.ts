/**
 * Times the cache itself: every test question is looked up, one after another, in the real
 * `SemanticCache` holding the same stored questions as the eval. Writes results/time.json.
 *
 * The figures belong to the machine that ran it, so no test compares them. The committed file comes
 * from a hosted runner: CI runs this on every pull request and keeps the result as an artifact.
 */
import { readFile, writeFile } from "node:fs/promises";
import { cpus, release, type } from "node:os";
import { join } from "node:path";
import { SemanticCache } from "../src/core/cache.ts";
import type { Questions } from "../src/core/questions.ts";
import { overRounds, summarise, type Summary } from "../src/core/timing.ts";
import type { TimeResults } from "../src/time-results.ts";
import { loadEmbedder } from "./embedder.ts";
import {
  EMBEDDER,
  EVAL_DTYPE,
  QUESTIONS_PATH,
  START_LINE,
  TIME_PATH,
  VECTORS_DIR,
} from "./source.ts";

/** Three rounds of 3,080 lookups take under a minute on a laptop. An odd number has a middle one. */
const ROUNDS = 3;
const WARM_UP = 500;

const { stored, asked } = JSON.parse(await readFile(QUESTIONS_PATH, "utf8")) as Questions;
const { dims } = EMBEDDER;
const bytes = await readFile(join(VECTORS_DIR, `stored.${EVAL_DTYPE}.bin`));
const vectors = new Float32Array(new Uint8Array(bytes).buffer);
if (vectors.length !== stored.length * dims)
  throw new Error(`the vectors hold ${vectors.length} values. Run npm run embed.`);

const model = await loadEmbedder(EVAL_DTYPE);
/** How long the last call of the model took, or null when the lookup did not need it. */
let embedding: number | null = null;
const cache = new SemanticCache<number>({
  dims,
  threshold: START_LINE,
  embed: async (text) => {
    const from = performance.now();
    const vector = await model(text);
    embedding = performance.now() - from;
    return vector;
  },
});
// The questions of every second need, as in the eval. An answer is only a number here.
for (const [i, [text, need]] of stored.entries())
  if (need % 2 === 0) await cache.store(text, i, vectors.subarray(i * dims, (i + 1) * dims));

async function round(questions: Questions["asked"]): Promise<Record<Part, Summary>> {
  const readings: Record<Part, number[]> = { lookup: [], embed: [], search: [] };
  for (const [text] of questions) {
    embedding = null;
    const from = performance.now();
    await cache.lookup(text);
    const took = performance.now() - from;
    readings.lookup.push(took);
    if (embedding === null) continue;
    readings.embed.push(embedding);
    readings.search.push(took - embedding);
  }
  return {
    lookup: summarise(readings.lookup),
    embed: summarise(readings.embed),
    search: summarise(readings.search),
  };
}
type Part = "lookup" | "embed" | "search";

await round(asked.slice(0, WARM_UP));
const rounds: Record<Part, Summary>[] = [];
for (let i = 0; i < ROUNDS; i++) {
  rounds.push(await round(asked));
  console.log(i + 1, rounds.at(-1));
}

const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
const results: TimeResults = {
  measuredOn: new Date().toISOString().slice(0, 10),
  machine: {
    cpu: cpus()[0]?.model.trim() ?? "unknown",
    cores: cpus().length,
    system: `${type()} ${release()}`,
    node: process.version,
  },
  run: GITHUB_RUN_ID
    ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
    : null,
  stored: cache.size,
  asked: asked.length,
  rounds: ROUNDS,
  threshold: START_LINE,
  lookup: overRounds(rounds.map((r) => r.lookup)),
  embed: overRounds(rounds.map((r) => r.embed)),
  search: overRounds(rounds.map((r) => r.search)),
};
await writeFile(TIME_PATH, `${JSON.stringify(results, null, 2)}\n`);
console.log(`wrote ${TIME_PATH}`);
