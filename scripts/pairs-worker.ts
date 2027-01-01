/** Compares one part of the pairs for scripts/neighbours.ts and posts what it found. */
import { parentPort, workerData } from "node:worker_threads";
import { findPairs } from "../src/core/replay.ts";

export interface PairsJob {
  vectors: Float32Array;
  dims: number;
  floor: number;
  part: number;
  parts: number;
}

const { vectors, dims, floor, part, parts } = workerData as PairsJob;
parentPort!.postMessage(findPairs(vectors, dims, floor, part, parts));
