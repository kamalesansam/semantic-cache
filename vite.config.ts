import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";
import { defineConfig, type Plugin } from "vite";
import type { Causes, LearnedResults } from "./src/learned-results.ts";
import type { ReplayResults } from "./src/replay-results.ts";
import type { Results } from "./src/results.ts";
import type { TimeResults } from "./src/time-results.ts";
import { fillSlots, siteSlots } from "./src/site.ts";

const base = "/semantic-cache/";
const results = JSON.parse(readFileSync("results/results.json", "utf8")) as Results;
const replay = JSON.parse(readFileSync("results/replay.json", "utf8")) as ReplayResults;
const learned = JSON.parse(readFileSync("results/learned.json", "utf8")) as LearnedResults;
const causes = JSON.parse(readFileSync("results/causes.json", "utf8")) as Causes;

const time = JSON.parse(readFileSync("results/time.json", "utf8")) as TimeResults;

/** The ONNX Runtime file the page downloads: its size unpacked, which the progress counts, and about what it costs on the wire. */
const runtime = readFileSync(
  createRequire(import.meta.url).resolve("onnxruntime-web/ort-wasm-simd-threaded.wasm"),
);
/** The 8-bit weights and the tokenizer at the pinned revision, as huggingface.co serves them. */
const WEIGHTS_BYTES = 22_972_370;
const TOKENIZER_BYTES = 711_661;
const vectorBytes = results.stored * results.model.dims;
const megabytes = Math.ceil(
  (WEIGHTS_BYTES + TOKENIZER_BYTES + vectorBytes + gzipSync(runtime).byteLength) / 1e6,
);

/** Writes the measured numbers, the day-book, the profile and the table into the HTML. */
function resultsInHtml(): Plugin {
  return {
    name: "results-in-html",
    transformIndexHtml: {
      order: "pre",
      handler: (html) =>
        fillSlots(html, siteSlots(results, replay, learned, causes, time, megabytes)),
    },
  };
}

/** The files the page downloads have to be the ones the eval wrote. */
function pageDataMatchesResults(): Plugin {
  return {
    name: "page-data-matches-results",
    apply: "build",
    buildStart() {
      const size = statSync("public/data/stored.i8.bin", { throwIfNoEntry: false })?.size;
      if (
        size !== vectorBytes ||
        !statSync("public/data/questions.json", { throwIfNoEntry: false })
      ) {
        throw new Error(
          "public/data is missing or old. Run npm run data, npm run embed and npm run eval:check first.",
        );
      }
    },
  };
}

/** The model library bundles a second, larger runtime for WebGPU. The page never asks for it. */
function dropUnusedRuntime(): Plugin {
  return {
    name: "drop-unused-runtime",
    generateBundle(_options, bundle) {
      for (const name of Object.keys(bundle))
        if (/\.asyncify-.*\.wasm$/.test(name)) delete bundle[name];
    },
  };
}

/** Preloads the headline face, the largest text on the first screen, by its built file name. */
function preloadVoice(): Plugin {
  return {
    name: "preload-voice",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const file = Object.keys(ctx.bundle ?? {}).find((name) =>
          /sorts-mill-goudy-latin-400-normal.*\.woff2$/.test(name),
        );
        if (!file) return [];
        return [
          {
            tag: "link",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              crossorigin: "",
              href: `${base}${file}`,
            },
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}

export default defineConfig({
  base,
  define: {
    __RUNTIME_BYTES__: String(runtime.byteLength),
    __WEIGHTS_BYTES__: String(WEIGHTS_BYTES),
  },
  plugins: [resultsInHtml(), pageDataMatchesResults(), dropUnusedRuntime(), preloadVoice()],
  build: {
    target: "es2023",
    assetsInlineLimit: 0,
    // The model library is one chunk of about 545 kB that loads only on request.
    chunkSizeWarningLimit: 600,
    rollupOptions: { input: { main: "index.html", notfound: "404.html" } },
  },
});
