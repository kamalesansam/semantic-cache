/** Every question of BANKING77 and, for each, the others that are at least `floor` alike. */
import { readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { exactKey } from "../src/core/normalize.ts";
import type { Question, Questions } from "../src/core/questions.ts";
import { listNeighbours, type Neighbours, type Pairs, type Stream } from "../src/core/replay.ts";
import type { PairsJob } from "./pairs-worker.ts";
import { EMBEDDER, EVAL_DTYPE, QUESTIONS_PATH, VECTORS_DIR } from "./source.ts";

export const THREADS = Math.min(8, availableParallelism());

/** One result from each thread, in the order of the parts. */
export function onThreads<Result>(
  file: string,
  jobFor: (part: number, parts: number) => unknown,
): Promise<Result[]> {
  return Promise.all(
    Array.from({ length: THREADS }, (_, part) => {
      const { promise, resolve, reject } = Promise.withResolvers<Result>();
      new Worker(new URL(file, import.meta.url), { workerData: jobFor(part, THREADS) })
        .once("message", resolve)
        .once("error", reject);
      return promise;
    }),
  );
}

/** 86 million comparisons, shared between the processor's cores. */
export async function loadStream(
  floor: number,
): Promise<{ needs: string[]; questions: Question[]; stream: Stream; neighbours: Neighbours }> {
  const { needs, stored, asked } = JSON.parse(await readFile(QUESTIONS_PATH, "utf8")) as Questions;
  const questions = [...stored, ...asked];
  const parts = await Promise.all(
    ["stored", "asked"].map((name) => readFile(join(VECTORS_DIR, `${name}.${EVAL_DTYPE}.bin`))),
  );
  const bytes = Buffer.concat(parts);
  const vectors = new Float32Array(new SharedArrayBuffer(bytes.length));
  new Uint8Array(vectors.buffer).set(bytes);
  if (vectors.length !== questions.length * EMBEDDER.dims)
    throw new Error(`the vectors hold ${vectors.length} values. Run npm run embed.`);

  const first = new Map<string, number>();
  const sameWords = questions.map(([text], i) => {
    const key = exactKey(text);
    if (!first.has(key)) first.set(key, i);
    return first.get(key)!;
  });
  const pairs = await onThreads<Pairs>("./pairs-worker.ts", (part, count): PairsJob => ({
    vectors,
    dims: EMBEDDER.dims,
    floor,
    part,
    parts: count,
  }));
  return {
    needs,
    questions,
    stream: { needs: questions.map(([, need]) => need), sameWords },
    neighbours: listNeighbours(questions.length, pairs),
  };
}
