/**
 * The language model in the browser. This module loads only when the visitor asks for it, so the
 * first view never pays for it.
 *
 * The runtime's two files are downloaded with the page's own `fetch` and handed over as bytes.
 * Left to itself the library fetches them only after the model is in, a long silent wait, and a
 * runtime that failed to start cannot be started again.
 */
import { env, pipeline } from "@huggingface/transformers";
import runtimeScript from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import runtimeBinary from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import type { Embed } from "../core/cache.ts";
import { unpack } from "../core/pack.ts";
import { VectorIndex } from "../core/vector-index.ts";
import type { Results } from "../results.ts";
import { download } from "./download.ts";

async function loadRuntime(onBytes: (loaded: number) => void): Promise<void> {
  const { wasm } = env.backends.onnx;
  if (!wasm) throw new Error("this build of the library has no WebAssembly backend");
  const [script, binary] = await Promise.all([
    fetch(new URL(runtimeScript, location.href)).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    }),
    download(new URL(runtimeBinary, location.href), onBytes),
  ]);
  // The runtime's loader reads this to decide whether it runs in Node. In a blob it has no page to ask.
  const code = script.replaceAll("globalThis.process?.versions?.node", "false");
  wasm.wasmBinary = binary.buffer;
  wasm.wasmPaths = {
    mjs: URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
    wasm: new URL(runtimeBinary, location.href).href,
  };
  // The library has its own loader for these two files. It has them now, so it must not fetch them again.
  env.useWasmCache = false;
}

export interface Matcher {
  embed: Embed;
  index: VectorIndex;
}

/** Loads the runtime, the model and the stored vectors, and reports the share that has arrived, from 0 to 1. */
export async function loadMatcher(
  source: Results["model"],
  vectorsUrl: string,
  stored: number,
  onShare: (share: number) => void,
): Promise<Matcher> {
  const { dims } = source;
  const loaded = { runtime: 0, weights: 0, vectors: 0 };
  const total = __RUNTIME_BYTES__ + __WEIGHTS_BYTES__ + stored * dims;
  const arrived = (part: keyof typeof loaded, bytes: number): void => {
    loaded[part] = bytes;
    onShare(Math.min(1, (loaded.runtime + loaded.weights + loaded.vectors) / total));
  };
  env.allowLocalModels = false;
  const [packed] = await Promise.all([
    download(vectorsUrl, (bytes) => arrived("vectors", bytes)),
    loadRuntime((bytes) => arrived("runtime", bytes)),
  ]);
  const index = new VectorIndex(dims, unpack(new Int8Array(packed.buffer), dims));
  if (index.size !== stored) throw new Error(`${index.size} stored vectors, expected ${stored}`);
  const extract = await pipeline("feature-extraction", source.name, {
    revision: source.revision,
    dtype: "q8",
    device: "wasm",
    progress_callback: (event) => {
      if (event.status === "progress" && event.file.endsWith(".onnx"))
        arrived("weights", event.loaded);
    },
  });
  return {
    index,
    // The same call scripts/embed.ts makes: the mean of the token vectors, scaled to length 1.
    embed: async (text) =>
      (await extract(text, { pooling: "mean", normalize: true })).data as Float32Array,
  };
}
