/** Where the data and the model come from, each pinned to one version. */

const COMMIT = "57ec275d8078af65b7731c2a98be812d844a6d6b";
const BASE = `https://raw.githubusercontent.com/PolyAI-LDN/task-specific-datasets/${COMMIT}/banking_data`;

/** BANKING77 (CC BY 4.0): banking support questions, each labelled with the need behind it. It holds no answers. */
export const DATASET = {
  name: "BANKING77",
  commit: COMMIT,
  licence: "CC BY 4.0",
  files: {
    /** The training split. The eval uses it as the questions the cache already holds. */
    stored: {
      url: `${BASE}/train.csv`,
      sha256: "b06e26ac675513959a63135f11b94ea7786ed02da65db93a5650d8838cbc664b",
      rows: 10_003,
    },
    /** The test split. The eval uses it as the questions that arrive. */
    asked: {
      url: `${BASE}/test.csv`,
      sha256: "d12d6e3bc4c3103966ae786dc435913c0c563dfa328f5a3646d0e62cfeeb474d",
      rows: 3_080,
    },
  },
  needs: 77,
} as const;

/** The sentence-embedding model (Apache 2.0) at one commit of its repository. */
export const EMBEDDER = {
  model: "Xenova/all-MiniLM-L6-v2",
  revision: "751bff37182d3f1213fa05d7196b954e230abad9",
  dims: 384,
} as const;

/** The eval embeds at full precision. A browser loads the 8-bit build, so that case is scored too. */
export const EVAL_DTYPE = "fp32";
export const BROWSER_DTYPE = "q8";

/** The line the page starts at: a round number, not a tuned one. */
export const START_LINE = 0.9;

export const RAW_DIR = "data/raw";
export const MODEL_CACHE = "data/models";
export const QUESTIONS_PATH = "data/questions.json";
export const VECTORS_DIR = "data/vectors";
export const RESULTS_PATH = "results/results.json";
export const REPLAY_PATH = "results/replay.json";
export const LEARNED_PATH = "results/learned.json";
export const TIME_PATH = "results/time.json";
/** The wrong answers at the starting line, sorted by cause. Written by hand, not by a script. */
export const CAUSES_PATH = "results/causes.json";
/** Files the page downloads after its first view, or only on request. Built, never committed. */
export const PAGE_DATA_DIR = "public/data";
