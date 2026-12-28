/** Downloads BANKING77 at its pinned commit, checks both files and writes data/questions.json. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseCsv } from "../src/core/csv.ts";
import type { Question, Questions } from "../src/core/questions.ts";
import { DATASET, QUESTIONS_PATH, RAW_DIR } from "./source.ts";

async function fetchWithRetry(url: string, attempts = 4): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt >= attempts) throw new Error(`${url} failed ${attempts} times`, { cause: err });
      await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
    }
  }
}

const sha256 = (data: Buffer): string => createHash("sha256").update(data).digest("hex");

async function readSplit(name: "stored" | "asked"): Promise<string[][]> {
  const { url, sha256: expected, rows: count } = DATASET.files[name];
  const path = join(RAW_DIR, `${name}.csv`);
  let data: Buffer = await readFile(path).catch(() => Buffer.alloc(0));
  if (sha256(data) !== expected) {
    data = await fetchWithRetry(url);
    const got = sha256(data);
    if (got !== expected) throw new Error(`${url} has SHA-256 ${got}, expected ${expected}`);
    await writeFile(path, data);
  }
  const [header, ...rows] = parseCsv(data.toString("utf8"));
  if (header?.join() !== "text,category")
    throw new Error(`${name}: unexpected header ${header?.join()}`);
  if (rows.length !== count) throw new Error(`${name}: ${rows.length} rows, expected ${count}`);
  return rows;
}

await mkdir(RAW_DIR, { recursive: true });
const [stored, asked] = await Promise.all([readSplit("stored"), readSplit("asked")]);
const needs = [...new Set(stored.map((row) => row[1]!))].sort();
if (needs.length !== DATASET.needs)
  throw new Error(`${needs.length} labels, expected ${DATASET.needs}`);

const label = (row: string[]): Question => {
  const text = row[0]!.replace(/\s+/g, " ").trim();
  const need = needs.indexOf(row[1]!);
  if (row.length !== 2 || text === "" || need < 0)
    throw new Error(`cannot read the row ${JSON.stringify(row)}`);
  return [text, need];
};
const questions: Questions = { needs, stored: stored.map(label), asked: asked.map(label) };
await writeFile(QUESTIONS_PATH, JSON.stringify(questions));
console.log(
  `wrote ${QUESTIONS_PATH}: ${stored.length} stored, ${asked.length} asked, ${needs.length} labels`,
);
