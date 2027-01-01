import * as fc from "fast-check";
import { expect, test } from "vitest";
import { chooseLine, summarise, wrongShare } from "../src/core/choose.ts";
import { addTallies, tally, type Match } from "../src/core/outcomes.ts";
import { splitNeeds } from "../src/core/split.ts";

const at = (threshold: number, hits: number, wrong: number) => ({
  threshold,
  asked: 100,
  hits,
  wrong,
  missed: 0,
});

test("takes the lowest line within the target, also when a higher one is over it", () => {
  const lines = [at(0.8, 60, 12), at(0.85, 50, 2), at(0.9, 20, 3), at(0.95, 10, 0)];
  expect(chooseLine(lines, 0.05)?.threshold).toBe(0.85);
  expect(chooseLine(lines, 0.04)?.threshold).toBe(0.85);
  expect(chooseLine(lines, 0.01)?.threshold).toBe(0.95);
});

test("a line that answers nothing is not a choice", () => {
  expect(chooseLine([at(0.9, 20, 3), at(1, 0, 0)], 0.05)).toBeUndefined();
  expect(wrongShare(at(1, 0, 0))).toBe(0);
});

test("a split puts every need on one side, halves both groups, and repeats for its seed", async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 2, max: 120 }), fc.nat(), (needs, seed) => {
      const inStore = (need: number): boolean => need % 2 === 0;
      const { tuning, report } = splitNeeds(needs, inStore, seed);
      expect([...tuning, ...report].sort((a, b) => a - b)).toEqual(
        Array.from({ length: needs }, (_, i) => i),
      );
      for (const kept of [true, false]) {
        const size = (side: ReadonlySet<number>): number =>
          [...side].filter((need) => inStore(need) === kept).length;
        expect([0, 1]).toContain(size(tuning) - size(report));
      }
      expect(splitNeeds(needs, inStore, seed)).toEqual({ tuning, report });
    }),
  );
});

test("another seed gives another split", () => {
  const side = (seed: number): number[] => [...splitNeeds(77, (n) => n % 2 === 0, seed).tuning];
  expect(new Set([1, 2, 3, 4].map((seed) => side(seed).join())).size).toBe(4);
});

test("tallies of parts add up to the tally of the whole", async () => {
  const match = fc.record<Match>({
    stored: fc.nat(),
    similarity: fc.integer({ min: 0, max: 100 }).map((n) => n / 100),
    same: fc.boolean(),
  });
  await fc.assert(
    fc.property(fc.array(fc.array(match), { maxLength: 6 }), (parts) => {
      const sum = addTallies(
        parts.map((part) => tally(part, 0.5)),
        0.5,
      );
      expect(sum).toEqual(tally(parts.flat(), 0.5));
    }),
  );
});

test("the summary counts the draws within the target, the target itself included", () => {
  const draws = [0.05, 0.02, 0.09, 0].map((wrong, i) => ({ line: i === 3 ? 1 : 0.9, wrong }));
  expect(summarise(draws, 0.05)).toEqual({ held: 3, exactOnly: 1, median: 0.05, high: 0.09 });
});
