/**
 * Embeds every question with the pinned model and writes the vectors to data/vectors.
 *
 * The eval uses full precision on both sides. The questions that arrive are embedded a second
 * time with the 8-bit build, the one the page loads, so that case can be scored as well.
 * Files already made from the same texts and model are kept.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import type { Question, Questions } from "../src/core/questions.ts";
import {
  BROWSER_DTYPE,
  EMBEDDER,
  EVAL_DTYPE,
  MODEL_CACHE,
  QUESTIONS_PATH,
  VECTORS_DIR,
} from "./source.ts";

// Outside node_modules, so `npm ci` does not delete the model and CI can cache the folder.
env.cacheDir = MODEL_CACHE;

type Dtype = typeof EVAL_DTYPE | typeof BROWSER_DTYPE;
type Embed = (text: string) => Promise<Float32Array>;

async function loadEmbedder(dtype: Dtype, attempts = 4): Promise<Embed> {
  for (let attempt = 1; ; attempt++) {
    try {
      const extract = await pipeline("feature-extraction", EMBEDDER.model, {
        revision: EMBEDDER.revision,
        dtype,
      });
      return async (text) =>
        (await extract(text, { pooling: "mean", normalize: true })).data as Float32Array;
    } catch (err) {
      if (attempt >= attempts)
        throw new Error(`the model did not load after ${attempts} attempts`, { cause: err });
      await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
    }
  }
}

/** One text per call: a batch is padded to its longest text, which would make a vector depend on its neighbours. */
async function embedSplit(
  name: string,
  questions: readonly Question[],
  dtype: Dtype,
): Promise<void> {
  const path = join(VECTORS_DIR, `${name}.${dtype}.bin`);
  const texts = JSON.stringify(questions.map(([text]) => text));
  const made = createHash("sha256")
    .update(`${EMBEDDER.model}@${EMBEDDER.revision} ${dtype} ${texts}`)
    .digest("hex");
  const bytes = questions.length * EMBEDDER.dims * 4;
  const [before, size] = await Promise.all([
    readFile(`${path}.sha256`, "utf8").catch(() => ""),
    stat(path).then(
      (s) => s.size,
      () => 0,
    ),
  ]);
  if (before === made && size === bytes) {
    console.log(`${path} is up to date`);
    return;
  }
  const embed = await loadEmbedder(dtype);
  const started = performance.now();
  const out = new Float32Array(questions.length * EMBEDDER.dims);
  for (const [i, [text]] of questions.entries()) {
    const vector = await embed(text);
    if (vector.length !== EMBEDDER.dims)
      throw new Error(`the model returned ${vector.length} values`);
    out.set(vector, i * EMBEDDER.dims);
  }
  await writeFile(path, new Uint8Array(out.buffer));
  await writeFile(`${path}.sha256`, made);
  console.log(
    `${path}: ${questions.length} questions in ${((performance.now() - started) / 1000).toFixed(1)} s`,
  );
}

const { stored, asked } = JSON.parse(await readFile(QUESTIONS_PATH, "utf8")) as Questions;
await mkdir(VECTORS_DIR, { recursive: true });
await embedSplit("stored", stored, EVAL_DTYPE);
await embedSplit("asked", asked, EVAL_DTYPE);
await embedSplit("asked", asked, BROWSER_DTYPE);
