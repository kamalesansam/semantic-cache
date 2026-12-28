import { exactKey } from "./normalize.ts";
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
}

/**
 * A cache for model calls that also answers questions worded differently from the stored ones.
 *
 * A lookup tries the exact text first, which costs nothing and cannot be wrong, and only then
 * embeds the question and takes the nearest stored one if it is at least `threshold` similar.
 */
export class SemanticCache<Answer> {
  private readonly options: CacheOptions;
  private readonly entries: Entry<Answer>[] = [];
  private readonly exact = new Map<string, number>();
  private readonly index: VectorIndex;
  private readonly running = new Map<string, Promise<Answer>>();

  constructor(options: CacheOptions) {
    const { threshold } = options;
    if (!(threshold >= 0 && threshold <= 1))
      throw new Error(`threshold must be from 0 to 1, got ${threshold}`);
    this.options = options;
    this.index = new VectorIndex(options.dims);
  }

  get size(): number {
    return this.entries.length;
  }

  async lookup(question: string): Promise<Lookup<Answer>> {
    const same = this.exact.get(exactKey(question));
    if (same !== undefined) return { kind: "exact", entry: this.entries[same]!, similarity: 1 };
    const vector = await this.options.embed(question);
    const [best] = this.index.nearest(vector);
    if (!best) return { kind: "miss", nearest: null, vector };
    const found = { entry: this.entries[best.id]!, similarity: best.similarity };
    return best.similarity >= this.options.threshold
      ? { kind: "similar", ...found }
      : { kind: "miss", nearest: found, vector };
  }

  /** Stores an answer. Storing the same question again replaces its answer. */
  async store(question: string, answer: Answer, vector?: Float32Array): Promise<void> {
    const row = vector ?? (await this.options.embed(question));
    const key = exactKey(question);
    const same = this.exact.get(key);
    if (same !== undefined) {
      this.entries[same] = { question, answer };
      return;
    }
    this.exact.set(key, this.index.add(row));
    this.entries.push({ question, answer });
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
}
