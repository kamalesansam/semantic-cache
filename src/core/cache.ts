import { exactKey } from "./normalize.ts";
import { Shelf } from "./shelf.ts";
import { VectorIndex } from "./vector-index.ts";

/** Turns a text into a vector of length 1. */
export type Embed = (text: string) => Promise<Float32Array>;

export interface Entry<Answer> {
  question: string;
  answer: Answer;
}

export type Lookup<Answer> =
  | { kind: "exact"; entry: Entry<Answer>; similarity: 1 }
  | { kind: "similar"; entry: Entry<Answer>; similarity: number }
  /** `nearest` is the closest stored question, which was not close enough. */
  | {
      kind: "miss";
      nearest: { entry: Entry<Answer>; similarity: number } | null;
      vector: Float32Array;
    };

export interface CacheOptions {
  embed: Embed;
  dims: number;
  /** The lowest similarity at which a stored answer is given for a new question. From 0 to 1. */
  threshold: number;
  /** The most answers kept. When the cache is full, the least recently used one makes room. No limit by default. */
  maxEntries?: number;
  /** How long an answer is kept after it was stored, in milliseconds. Giving it out does not renew it. No limit by default. */
  ttl?: number;
  /** The time in milliseconds. `Date.now` by default. Setting it back makes the answers stored before live that much longer. */
  now?: () => number;
}

/** A stored answer, the key it is found by and the place of its vector in the index. */
interface Row<Answer> {
  entry: Entry<Answer>;
  key: string;
  id: number;
}

/**
 * A cache for model calls that also answers questions worded differently from the stored ones.
 *
 * A lookup tries the exact text first, which costs nothing and cannot be wrong, and only then
 * embeds the question and takes the nearest stored one if it is at least `threshold` similar.
 */
export class SemanticCache<Answer> {
  private readonly options: CacheOptions;
  private readonly now: () => number;
  /** One for each vector in the index, by its id. */
  private readonly rows: Row<Answer>[] = [];
  private readonly exact = new Map<string, Row<Answer>>();
  private readonly shelf: Shelf<Row<Answer>>;
  private readonly index: VectorIndex;
  private readonly running = new Map<string, Promise<Answer>>();

  constructor(options: CacheOptions) {
    const { threshold, dims, maxEntries, ttl, now = Date.now } = options;
    if (!(threshold >= 0 && threshold <= 1))
      throw new Error(`threshold must be from 0 to 1, got ${threshold}`);
    this.options = options;
    this.now = now;
    this.shelf = new Shelf({ maxEntries, ttl });
    this.index = new VectorIndex(dims);
  }

  /** The answers that can still be given. */
  get size(): number {
    this.dropExpired();
    return this.rows.length;
  }

  async lookup(question: string): Promise<Lookup<Answer>> {
    const before = this.sameWords(question);
    if (before) return before;
    const vector = await this.options.embed(question);
    // Embedding takes time. An answer can expire in it, and the same words can be stored.
    const since = this.sameWords(question);
    if (since) return since;
    const [best] = this.index.nearest(vector);
    if (!best) return { kind: "miss", nearest: null, vector };
    const row = this.rows[best.id]!;
    const found = { entry: row.entry, similarity: best.similarity };
    if (best.similarity < this.options.threshold) return { kind: "miss", nearest: found, vector };
    this.shelf.use(row);
    return { kind: "similar", ...found };
  }

  /** Stores an answer. Storing the same question again replaces its answer and starts its time again. */
  async store(question: string, answer: Answer, vector?: Float32Array): Promise<void> {
    const values = vector ?? (await this.options.embed(question));
    this.dropExpired();
    const key = exactKey(question);
    const same = this.exact.get(key);
    if (same) {
      same.entry = { question, answer };
      this.shelf.add(same, this.now());
      return;
    }
    const row: Row<Answer> = { entry: { question, answer }, key, id: this.index.add(values) };
    this.rows.push(row);
    this.exact.set(key, row);
    const evicted = this.shelf.add(row, this.now());
    if (evicted) this.drop(evicted);
  }

  /**
   * Answers from the cache, or calls the model and stores what it says. A failed call is thrown
   * and never stored. The same question asked again while its call is running waits for that call.
   */
  async ask(
    question: string,
    callModel: (question: string) => Promise<Answer>,
  ): Promise<{ answer: Answer; from: "cache" | "model" }> {
    const found = await this.lookup(question);
    if (found.kind !== "miss") return { answer: found.entry.answer, from: "cache" };
    const key = exactKey(question);
    const already = this.running.get(key);
    if (already) return { answer: await already, from: "cache" };
    // That call can also have ended since the lookup did.
    const since = this.sameWords(question);
    if (since) return { answer: since.entry.answer, from: "cache" };
    const call = callModel(question);
    this.running.set(key, call);
    try {
      const answer = await call;
      await this.store(question, answer, found.vector);
      return { answer, from: "model" };
    } finally {
      this.running.delete(key);
    }
  }

  /** The answer stored for these very words, if it can still be given. */
  private sameWords(question: string): Extract<Lookup<Answer>, { kind: "exact" }> | undefined {
    this.dropExpired();
    const row = this.exact.get(exactKey(question));
    if (!row) return undefined;
    this.shelf.use(row);
    return { kind: "exact", entry: row.entry, similarity: 1 };
  }

  private dropExpired(): void {
    for (const row of this.shelf.expire(this.now())) this.drop(row);
  }

  /** Removes a row that has left the shelf. The last vector takes its place in the index. */
  private drop(row: Row<Answer>): void {
    this.exact.delete(row.key);
    this.index.remove(row.id);
    const last = this.rows.pop()!;
    if (last === row) return;
    this.rows[row.id] = last;
    last.id = row.id;
  }
}
