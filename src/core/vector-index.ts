export interface Neighbour {
  /** Position of the stored vector: the order the vectors were added in, until one is removed. */
  id: number;
  /** Cosine similarity: 1 for the same direction. */
  similarity: number;
}

/**
 * Exact nearest-neighbour search over vectors of length 1, kept row by row in one Float32Array
 * that doubles when it is full. Every row is compared: a few milliseconds for ten thousand rows,
 * and no approximate index can hide the nearest question from the measurements.
 */
export class VectorIndex {
  readonly dims: number;
  private rows: Float32Array;
  private count = 0;

  /** Starts with a copy of `vectors`, row by row, so the caller's array is never written to. */
  constructor(dims: number, vectors: Float32Array = new Float32Array(0)) {
    if (!Number.isInteger(dims) || dims <= 0)
      throw new Error(`dims must be a positive integer, got ${dims}`);
    if (vectors.length % dims !== 0)
      throw new Error(`${vectors.length} values do not divide into rows of ${dims}`);
    this.dims = dims;
    this.rows = vectors.slice();
    this.count = vectors.length / dims;
  }

  get size(): number {
    return this.count;
  }

  /** Adds a vector of length 1 and returns its id. */
  add(vector: Float32Array): number {
    this.checkLength(vector);
    const at = this.count * this.dims;
    if (at + this.dims > this.rows.length) {
      const grown = new Float32Array(Math.max(16 * this.dims, this.rows.length * 2));
      grown.set(this.rows);
      this.rows = grown;
    }
    this.rows.set(vector, at);
    return this.count++;
  }

  /**
   * Removes a vector. The last one takes its id, so the rows stay together: the caller moves its own
   * record of the last id in the same way.
   */
  remove(id: number): void {
    if (!(Number.isInteger(id) && id >= 0 && id < this.count)) throw new Error(`no vector ${id}`);
    const last = --this.count * this.dims;
    this.rows.copyWithin(id * this.dims, last, last + this.dims);
  }

  /** The `k` nearest rows, nearest first. Equal similarities keep the lower id ahead. */
  nearest(query: Float32Array, k = 1): Neighbour[] {
    this.checkLength(query);
    const { dims, rows } = this;
    const top: Neighbour[] = [];
    for (let id = 0; id < this.count; id++) {
      let similarity = 0;
      for (let d = 0, at = id * dims; d < dims; d++, at++) similarity += query[d]! * rows[at]!;
      if (top.length === k && similarity <= (top.at(-1)?.similarity ?? Infinity)) continue;
      let place = top.length;
      while (place > 0 && top[place - 1]!.similarity < similarity) place--;
      top.splice(place, 0, { id, similarity });
      if (top.length > k) top.pop();
    }
    return top;
  }

  private checkLength(vector: Float32Array): void {
    if (vector.length !== this.dims)
      throw new Error(`the vector has ${vector.length} values, expected ${this.dims}`);
  }
}
