import * as fc from "fast-check";
import { expect, test } from "vitest";
import { askAnyway, Belief } from "../src/core/belief.ts";

const observations = fc.array(
  fc.record({ similarity: fc.double({ min: 0.5, max: 1, noNaN: true }), right: fc.boolean() }),
  { maxLength: 30 },
);
const believe = (seen: { similarity: number; right: boolean }[]): Belief => {
  const belief = new Belief();
  for (const { similarity, right } of seen) belief.observe(similarity, right);
  return belief;
};

test("the cautious bound is never above the average, and both grow with similarity", async () => {
  await fc.assert(
    fc.property(observations, (seen) => {
      const belief = believe(seen);
      let [bound, mean] = [0, 0];
      for (let s = 0.5; s <= 1; s += 0.05) {
        const now = { bound: belief.bound(s), mean: belief.mean(s) };
        expect(now.bound).toBeLessThanOrEqual(now.mean + 1e-9);
        expect(now.mean).toBeLessThan(1);
        expect(now.bound).toBeGreaterThanOrEqual(bound - 1e-9);
        expect(now.mean).toBeGreaterThanOrEqual(mean - 1e-9);
        ({ bound, mean } = now);
      }
    }),
  );
});

test("a right answer raises the chance at its own similarity, and a wrong one lowers it", async () => {
  await fc.assert(
    fc.property(observations, fc.double({ min: 0.5, max: 1, noNaN: true }), (seen, at) => {
      const before = believe(seen).mean(at);
      const after = (right: boolean): number =>
        believe([...seen, { similarity: at, right }]).mean(at);
      expect(after(true)).toBeGreaterThan(before - 1e-9);
      expect(after(false)).toBeLessThan(before + 1e-9);
    }),
  );
});

test("the order of the observations does not matter", async () => {
  await fc.assert(
    fc.property(observations, (seen) => {
      expect(believe(seen).mean(0.85)).toBeCloseTo(believe(seen.toReversed()).mean(0.85), 9);
    }),
  );
});

test("it finds the line that the observations were made with", () => {
  const belief = new Belief();
  for (let i = 0; i < 200; i++) {
    const similarity = 0.5 + (i % 50) / 100;
    belief.observe(similarity, similarity >= 0.8);
  }
  expect(belief.mean(0.9)).toBeGreaterThan(0.97);
  expect(belief.mean(0.7)).toBeLessThan(0.03);
});

test("asking anyway brings wrong answers down to the target and no further", () => {
  for (const target of [0.01, 0.05, 0.1])
    for (const chance of [0, 0.3, 0.8, 0.95, 0.999]) {
      const ask = askAnyway(chance, target);
      const wrong = (1 - ask) * (1 - chance);
      if (1 - chance > target) expect(wrong).toBeCloseTo(target, 12);
      else expect(ask).toBe(0);
    }
});
