/** The pinned embedding model, run in Node. */
import { env, pipeline } from "@huggingface/transformers";
import { BROWSER_DTYPE, EMBEDDER, EVAL_DTYPE, MODEL_CACHE } from "./source.ts";

// Outside node_modules, so `npm ci` does not delete the model and CI can cache the folder.
env.cacheDir = MODEL_CACHE;

export type Dtype = typeof EVAL_DTYPE | typeof BROWSER_DTYPE;

export async function loadEmbedder(
  dtype: Dtype,
  attempts = 4,
): Promise<(text: string) => Promise<Float32Array>> {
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
