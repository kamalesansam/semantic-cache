import { Shelf, type ShelfOptions } from "./shelf.ts";

/** Questions in the order they arrive. */
export interface Stream {
  /** The need behind each question. Two questions with one need want the same answer. */
  needs: ArrayLike<number>;
  /** The position of the first question with the same exact words, which is its own when it is the first. */
  sameWords: ArrayLike<number>;
}

/** For each question, the others that are alike enough to matter, the most alike first. */
export interface Neighbours {
  /** The neighbours of question `i` run from `start[i]` to `start[i + 1]`. */
  start: Uint32Array;
  ids: Uint16Array;
  similarities: Float64Array;
}

/** Pairs of questions and how alike they are, in three columns. */
export interface Pairs {
  a: Uint16Array;
  b: Uint16Array;
  similarities: Float64Array;
}

/** The dot product of two rows. Four sums at once, which a processor can work on side by side. */
function dot(vectors: Float32Array, x: number, y: number, dims: number): number {
  let [a, b, c, d] = [0, 0, 0, 0];
  const whole = dims - (dims % 4);
  for (let k = 0; k < whole; k += 4) {
    a += vectors[x + k]! * vectors[y + k]!;
    b += vectors[x + k + 1]! * vectors[y + k + 1]!;
    c += vectors[x + k + 2]! * vectors[y + k + 2]!;
    d += vectors[x + k + 3]! * vectors[y + k + 3]!;
  }
  for (let k = whole; k < dims; k++) a += vectors[x + k]! * vectors[y + k]!;
  return a + b + c + d;
}

/**
 * Every pair at least `floor` alike whose first question is `part`, `part + parts` and so on. The
 * vectors have length 1. Early questions have more pairs left than late ones, so each part gets some of both.
 */
export function findPairs(
  vectors: Float32Array,
  dims: number,
  floor: number,
  part = 0,
  parts = 1,
): Pairs {
  const count = vectors.length / dims;
  if (count > 65_536) throw new Error(`${count} questions do not fit 16-bit positions`);
  const a: number[] = [];
  const b: number[] = [];
  const similarities: number[] = [];
  for (let i = part; i < count; i += parts) {
    for (let j = i + 1; j < count; j++) {
      const similarity = dot(vectors, i * dims, j * dims, dims);
      if (similarity < floor) continue;
      a.push(i);
      b.push(j);
      similarities.push(similarity);
    }
  }
  return {
    a: Uint16Array.from(a),
    b: Uint16Array.from(b),
    similarities: Float64Array.from(similarities),
  };
}

/** Lists each pair under both of its questions. */
export function listNeighbours(count: number, parts: readonly Pairs[]): Neighbours {
  const start = new Uint32Array(count + 1);
  for (const { a, b } of parts)
    for (let p = 0; p < a.length; p++) {
      start[a[p]! + 1]!++;
      start[b[p]! + 1]!++;
    }
  for (let i = 0; i < count; i++) start[i + 1]! += start[i]!;
  const next = start.slice();
  const ids = new Uint16Array(start[count]!);
  const similarities = new Float64Array(start[count]!);
  const put = (under: number, id: number, similarity: number): void => {
    const at = next[under]!++;
    ids[at] = id;
    similarities[at] = similarity;
  };
  for (const { a, b, similarities: alike } of parts)
    for (let p = 0; p < a.length; p++) {
      put(a[p]!, b[p]!, alike[p]!);
      put(b[p]!, a[p]!, alike[p]!);
    }
  for (let i = 0; i < count; i++) {
    const [from, to] = [start[i]!, start[i + 1]!];
    const row = Array.from(ids.subarray(from, to), (id, k) => ({
      id,
      similarity: similarities[from + k]!,
    })).sort((p, q) => q.similarity - p.similarity || p.id - q.id);
    for (const [k, { id, similarity }] of row.entries()) {
      ids[from + k] = id;
      similarities[from + k] = similarity;
    }
  }
  return { start, ids, similarities };
}

export interface ReplayOptions extends ShelfOptions {
  /** The lowest similarity at which a stored answer is given. */
  threshold: number;
  /** The order of arrival, as positions in the stream. */
  order: ArrayLike<number>;
  /** How many arrivals each count covers. */
  block: number;
  /** Forget the oldest answer instead of the least recently used one, to see what the difference is worth. */
  oldestFirst?: boolean;
  /** Whether a stored answer is right for a question. By default, when the two have one need. */
  sameAnswer?: (stored: number, asked: number) => boolean;
}

/** Answers given from the cache and how many of them were wrong, for each block of arrivals. */
export interface Replayed {
  hits: number[];
  wrong: number[];
}

/**
 * What `SemanticCache.ask` would do with a stream that starts at an empty cache, one arrival for
 * each tick of the clock. It reads similarities from a list made once, so hundreds of replays cost
 * less than one that compares vectors. A test holds it to the answers of the real cache.
 */
export function replay(
  { needs, sameWords }: Stream,
  { start, ids, similarities }: Neighbours,
  {
    threshold,
    order,
    block,
    oldestFirst = false,
    sameAnswer = (stored, asked) => needs[stored] === needs[asked],
    ...limits
  }: ReplayOptions,
): Replayed {
  const shelf = new Shelf<number>(limits);
  const held = new Uint8Array(needs.length);
  /** The stored question for each set of exact words, plus one. Zero when none is stored. */
  const byWords = new Uint32Array(needs.length);
  const blocks = Math.ceil(order.length / block);
  const hits = Array.from({ length: blocks }, () => 0);
  const wrong = Array.from({ length: blocks }, () => 0);

  const forget = (item: number): void => {
    held[item] = 0;
    byWords[sameWords[item]!] = 0;
  };
  const find = (question: number): number => {
    const same = byWords[sameWords[question]!]!;
    if (same > 0) return same - 1;
    for (let at = start[question]!; at < start[question + 1]!; at++) {
      if (similarities[at]! < threshold) return -1;
      if (held[ids[at]!]) return ids[at]!;
    }
    return -1;
  };

  for (let now = 0; now < order.length; now++) {
    const question = order[now]!;
    for (const item of shelf.expire(now)) forget(item);
    const stored = find(question);
    if (stored >= 0) {
      const at = Math.floor(now / block);
      hits[at]!++;
      if (!sameAnswer(stored, question)) wrong[at]!++;
      if (!oldestFirst) shelf.use(stored);
      continue;
    }
    const evicted = shelf.add(question, now);
    if (evicted !== undefined) forget(evicted);
    held[question] = 1;
    byWords[sameWords[question]!] = question + 1;
  }
  return { hits, wrong };
}
