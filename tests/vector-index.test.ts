import * as fc from "fast-check";
import { expect, test } from "vitest";
import { VectorIndex } from "../src/core/vector-index.ts";

const unit = (values: number[]): Float32Array => {
  const length = Math.hypot(...values);
  return Float32Array.from(values, (v) => v / length);
};
const vector = fc
  .array(fc.integer({ min: -9, max: 9 }), { minLength: 4, maxLength: 4 })
  .filter((v) => v.some((x) => x !== 0))
  .map(unit);
const dot = (a: Float32Array, b: Float32Array): number =>
  a.reduce((sum, x, i) => sum + x * b[i]!, 0);

test("finds the same nearest rows as sorting every similarity, however the index was filled", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(vector, { minLength: 1, maxLength: 60 }),
      vector,
      fc.integer({ min: 1, max: 5 }),
      async (rows, query, k) => {
        const index = new VectorIndex(4);
        for (const row of rows) index.add(row);
        const expected = rows
          .map((row, id) => ({ id, similarity: dot(query, row) }))
          .sort((a, b) => b.similarity - a.similarity || a.id - b.id)
          .slice(0, k);
        expect(index.nearest(query, k)).toEqual(expected);
      },
    ),
  );
});

test("an empty index has no nearest row, and a vector of another length is refused", () => {
  const index = new VectorIndex(4);
  expect(index.nearest(unit([1, 0, 0, 0]))).toEqual([]);
  expect(() => index.add(new Float32Array(3))).toThrow("expected 4");
  expect(() => new VectorIndex(4, new Float32Array(5))).toThrow("do not divide");
});

test("after removals it finds what a new index of the rows left would find", async () => {
  await fc.assert(
    fc.property(
      fc.array(vector, { minLength: 2, maxLength: 30 }),
      fc.array(fc.nat(), { maxLength: 20 }),
      vector,
      (rows, removals, query) => {
        const index = new VectorIndex(4);
        for (const row of rows) index.add(row);
        const left = [...rows];
        for (const pick of removals.slice(0, rows.length - 1)) {
          const id = pick % left.length;
          index.remove(id);
          const last = left.pop()!;
          if (id < left.length) left[id] = last;
        }
        const fresh = new VectorIndex(4);
        for (const row of left) fresh.add(row);
        expect(index.size).toBe(left.length);
        expect(index.nearest(query, 3)).toEqual(fresh.nearest(query, 3));
      },
    ),
  );
  expect(() => new VectorIndex(4).remove(0)).toThrow("no vector 0");
});

test("the array an index was made from is never written to", () => {
  const given = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0]);
  const index = new VectorIndex(4, given);
  index.remove(0);
  index.add(unit([0, 0, 1, 0]));
  expect([...given]).toEqual([1, 0, 0, 0, 0, 1, 0, 0]);
  expect(index.nearest(unit([0, 0, 1, 0]))).toEqual([{ id: 1, similarity: 1 }]);
});
