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

/** Every pair at least `floor` alike, both ways round. The vectors have length 1. */
export function findNeighbours(vectors: Float32Array, dims: number, floor: number): Neighbours {
  const count = vectors.length / dims;
  if (count > 65_536) throw new Error(`${count} questions do not fit 16-bit positions`);
  const found: { id: number; similarity: number }[][] = Array.from({ length: count }, () => []);
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      // Four sums at once, which a processor can work on side by side.
      let [a, b, c, d] = [0, 0, 0, 0];
      let k = 0;
      const [x, y] = [i * dims, j * dims];
      for (; k + 3 < dims; k += 4) {
        a += vectors[x + k]! * vectors[y + k]!;
        b += vectors[x + k + 1]! * vectors[y + k + 1]!;
        c += vectors[x + k + 2]! * vectors[y + k + 2]!;
        d += vectors[x + k + 3]! * vectors[y + k + 3]!;
      }
      for (; k < dims; k++) a += vectors[x + k]! * vectors[y + k]!;
      const similarity = a + b + c + d;
      if (similarity < floor) continue;
      found[i]!.push({ id: j, similarity });
      found[j]!.push({ id: i, similarity });
    }
  }
  const total = found.reduce((sum, row) => sum + row.length, 0);
  const start = new Uint32Array(count + 1);
  const ids = new Uint16Array(total);
  const similarities = new Float64Array(total);
  let at = 0;
  for (const [i, row] of found.entries()) {
    row.sort((p, q) => q.similarity - p.similarity);
    for (const { id, similarity } of row) {
      ids[at] = id;
      similarities[at++] = similarity;
    }
    start[i + 1] = at;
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
  { threshold, order, block, oldestFirst = false, ...limits }: ReplayOptions,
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
      if (needs[stored] !== needs[question]) wrong[at]!++;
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
