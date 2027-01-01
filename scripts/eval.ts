/**
 * Measures the cache: 3,080 questions arrive at a cache that holds the training questions of
 * every second need, and each is compared with its nearest stored question.
 *
 * A stored answer counts as right when both questions carry the same label: the data has no answers.
 *
 * Half of the needs are left out on purpose. BANKING77's two splits cover the same 77 needs, so a
 * cache holding all of them would have a right answer for every question, which no real cache has.
 *
 * Writes results/results.json, or with --check compares it with a fresh run. Both write the files
 * the page downloads.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chooseLine, summarise, wrongShare, type Draw } from "../src/core/choose.ts";
import { exactKey } from "../src/core/normalize.ts";
import { addTallies, keep, tally, type Match } from "../src/core/outcomes.ts";
import { pack, unpack } from "../src/core/pack.ts";
import type { Question, Questions } from "../src/core/questions.ts";
import { compareResults } from "../src/core/reproduce.ts";
import { splitNeeds } from "../src/core/split.ts";
import { VectorIndex, type Neighbour } from "../src/core/vector-index.ts";
import type { Causes } from "../src/learned-results.ts";
import type { PageData } from "../src/page-data.ts";
import type { Half, Pair, Results } from "../src/results.ts";
import {
  BROWSER_DTYPE,
  CAUSES_PATH,
  DATASET,
  EMBEDDER,
  EVAL_DTYPE,
  PAGE_DATA_DIR,
  QUESTIONS_PATH,
  RESULTS_PATH,
  START_LINE,
  VECTORS_DIR,
} from "./source.ts";

const LINES = Array.from({ length: 51 }, (_, i) => (50 + i) / 100);
const PROFILE_FLOOR = 35;

/** Fixed before any figure of the choice was seen, and not tuned since. */
const SPLIT_SEED = 1;
const TARGETS = [0.02, 0.05, 0.1];
const DRAWS = 1000;

/** Picked by hand to show each outcome. The profile and the tallies hold every question. */
const DAY_BOOK = [
  "Is there a fee for extra cards?",
  "I can't transfer money from my account.",
  "My pin was blocked, how do I make it so I can use it?",
  "There is a charge on my card that I did not make",
  "Is there any nearby ATM's?",
  "Will I be able to use my card anywhere?",
  "How do I pay by check?",
  "The ATM ate my card.",
];

const EXAMPLE = "Do I have to do the identity check?";
/** The page and the README name this pair as proof that some labels overlap. */
const OVERLAP = ["How do I reset my PIN?", "How can I reset my PIN?"] as const;

const { dims } = EMBEDDER;
const questions = JSON.parse(await readFile(QUESTIONS_PATH, "utf8")) as Questions;
const { needs, asked } = questions;

async function readVectors(name: string, dtype: string, rows: number): Promise<Float32Array> {
  const data = await readFile(join(VECTORS_DIR, `${name}.${dtype}.bin`));
  const vectors = new Float32Array(new Uint8Array(data).buffer);
  if (vectors.length !== rows * dims)
    throw new Error(`${name}.${dtype} holds ${vectors.length} values. Run npm run embed.`);
  return vectors;
}

const inStore = (need: number): boolean => need % 2 === 0;
const kept = questions.stored.flatMap(([, need], i) => (inStore(need) ? [i] : []));
const stored: Question[] = kept.map((i) => questions.stored[i]!);

const allStored = await readVectors("stored", EVAL_DTYPE, questions.stored.length);
const storedVectors = new Float32Array(kept.length * dims);
for (const [row, i] of kept.entries())
  storedVectors.set(allStored.subarray(i * dims, (i + 1) * dims), row * dims);
const packed = pack(storedVectors, dims);

/** The stored question with the same words, which the cache finds before it compares any vector. */
const byKey = new Map(stored.map(([text], id) => [exactKey(text), id]));

/** The three nearest stored questions, a question in the same words first. */
function nearestTo(index: VectorIndex, vectors: Float32Array): Neighbour[][] {
  return asked.map(([text], i) => {
    const near = index
      .nearest(vectors.subarray(i * dims, (i + 1) * dims), 3)
      .map(({ id, similarity }) => ({ id, similarity: keep(similarity) }));
    const same = byKey.get(exactKey(text));
    if (same === undefined) return near;
    return [{ id: same, similarity: 1 }, ...near.filter(({ id }) => id !== same)].slice(0, 3);
  });
}

function matchesOf(neighbours: Neighbour[][]): Match[] {
  return neighbours.map(([best], i) => ({
    stored: best!.id,
    similarity: best!.similarity,
    same: stored[best!.id]![1] === asked[i]![1],
  }));
}

const neighbours = nearestTo(
  new VectorIndex(dims, storedVectors),
  await readVectors("asked", EVAL_DTYPE, asked.length),
);
const matches = matchesOf(neighbours);
const inBrowser = matchesOf(
  nearestTo(
    new VectorIndex(dims, unpack(packed, dims)),
    await readVectors("asked", BROWSER_DTYPE, asked.length),
  ),
);

const profile = Array.from({ length: 100 - PROFILE_FLOOR }, (_, i) => ({
  from: (99 - i) / 100,
  right: 0,
  wrong: 0,
}));
for (const { similarity, same } of matches) {
  const row = profile[99 - Math.min(99, Math.floor(similarity * 100 + 1e-9))];
  if (!row) throw new Error(`a question at ${similarity} falls under the profile's floor`);
  row[same ? "right" : "wrong"]++;
}

const exact = { hits: 0, wrong: 0 };
for (const [text, need] of asked) {
  const same = byKey.get(exactKey(text));
  if (same === undefined) continue;
  exact.hits++;
  if (stored[same]![1] !== need) exact.wrong++;
}

const overlap = [asked.find(([t]) => t === OVERLAP[0]), stored.find(([t]) => t === OVERLAP[1])];
if (!overlap[0] || !overlap[1] || overlap[0][1] === overlap[1][1])
  throw new Error("the pair that shows overlapping labels is gone");

/** The list sorted by hand has to name the wrong answers at the starting line, each once and no others. */
const causes = JSON.parse(await readFile(CAUSES_PATH, "utf8")) as Causes;
const named = (pairs: { asked: string; stored: string }[]): string =>
  JSON.stringify(pairs.map((p) => [p.asked, p.stored]).sort());
const wrongPairs = matches.flatMap(({ stored: id, similarity, same }, i) =>
  similarity >= START_LINE && !same ? [{ asked: asked[i]![0], stored: stored[id]![0] }] : [],
);
if (named(causes.pairs) !== named(wrongPairs))
  throw new Error(`${CAUSES_PATH} does not name the wrong answers at ${START_LINE}`);

const example = asked.findIndex(([t]) => t === EXAMPLE);
if (example < 0) throw new Error(`the example is not in the data: ${EXAMPLE}`);

const pairs = DAY_BOOK.map((text): Pair => {
  const i = asked.findIndex(([t]) => t === text);
  const match = matches[i];
  if (!match) throw new Error(`the day-book names a question that is not in the data: ${text}`);
  const [storedText, storedNeed] = stored[match.stored]!;
  return {
    asked: text,
    askedNeed: needs[asked[i]![1]]!,
    stored: storedText,
    storedNeed: needs[storedNeed]!,
    similarity: match.similarity,
  };
});

/** One tally for each need at each line, so that a half is a sum and no question is counted again. */
const byNeed = needs.map((_, need) => {
  const own = matches.filter((__, i) => asked[i]![1] === need);
  return LINES.map((line) => tally(own, line));
});

/** The tallies of each half when the needs are split with this seed. */
function halves(seed: number): { tuning: Half; report: Half } {
  const split = splitNeeds(needs.length, inStore, seed);
  const half = (side: ReadonlySet<number>): Half => {
    const parts = [...side].map((need) => byNeed[need]!);
    const lines = LINES.map((line, i) =>
      addTallies(
        parts.map((p) => p[i]!),
        line,
      ),
    );
    return { needs: side.size, asked: lines[0]!.asked, lines };
  };
  return { tuning: half(split.tuning), report: half(split.report) };
}

/** The line one half chooses for a target, and the wrong share the other half then gets. */
function draw({ tuning, report }: { tuning: Half; report: Half }, target: number): Draw {
  const chosen = chooseLine(tuning.lines, target);
  if (!chosen) throw new Error(`no line keeps wrong answers within ${target}`);
  const line = chosen.threshold;
  return { line, wrong: wrongShare(report.lines.find((t) => t.threshold === line)!) };
}

const split = halves(SPLIT_SEED);
const draws = Array.from({ length: DRAWS }, (_, i) => halves(i + 1));

const results: Results = {
  measuredOn: new Date().toISOString().slice(0, 10),
  data: { name: DATASET.name, commit: DATASET.commit, licence: DATASET.licence },
  model: { name: EMBEDDER.model, revision: EMBEDDER.revision, dims },
  stored: stored.length,
  storedNeeds: needs.filter((_, need) => inStore(need)).length,
  needs: needs.length,
  asked: asked.length,
  answerable: asked.filter(([, need]) => inStore(need)).length,
  exact,
  startLine: START_LINE,
  wrongOnNew: matches.filter((m, i) => m.similarity >= START_LINE && !inStore(asked[i]![1])).length,
  lines: LINES.map((line) => tally(matches, line)),
  profile,
  browser: {
    lines: LINES.map((line) => tally(inBrowser, line)),
    otherSide: matches.filter(
      (m, i) => m.similarity >= START_LINE !== inBrowser[i]!.similarity >= START_LINE,
    ).length,
  },
  choice: {
    seed: SPLIT_SEED,
    ...split,
    draws: DRAWS,
    picks: TARGETS.map((target) => ({
      target,
      line: draw(split, target).line,
      ...summarise(
        draws.map((d) => draw(d, target)),
        target,
      ),
    })),
  },
  dayBook: pairs.sort((a, b) => b.similarity - a.similarity),
  example: {
    asked: EXAMPLE,
    need: needs[asked[example]![1]]!,
    nearest: neighbours[example]!.map(({ id, similarity }) => ({
      stored: stored[id]![0],
      need: needs[stored[id]![1]]!,
      similarity,
    })),
  },
};

const pageData: PageData = {
  needs,
  stored,
  asked: asked.map(([text, need], i) => [
    text,
    need,
    neighbours[i]!.map(({ id, similarity }) => [id, similarity]),
  ]),
};
await mkdir(PAGE_DATA_DIR, { recursive: true });
await writeFile(join(PAGE_DATA_DIR, "questions.json"), JSON.stringify(pageData));
await writeFile(
  join(PAGE_DATA_DIR, "stored.i8.bin"),
  new Uint8Array(packed.buffer, packed.byteOffset, packed.byteLength),
);

if (process.argv.includes("--check")) {
  const committed = JSON.parse(await readFile(RESULTS_PATH, "utf8")) as Results;
  const { problems, largest } = compareResults(committed, results);
  console.log(
    `largest difference in a count: ${largest.full} at full precision, ${largest.browser} with the browser's build`,
  );
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exit(1);
  console.log(`${RESULTS_PATH} is reproduced`);
} else {
  await writeFile(RESULTS_PATH, `${JSON.stringify(results, null, 2)}\n`);
  const at = results.lines.find((t) => t.threshold === START_LINE)!;
  console.log(
    `wrote ${RESULTS_PATH}: at ${START_LINE}, ${at.hits} of ${at.asked} from the cache, ${at.wrong} of them wrong`,
  );
}
