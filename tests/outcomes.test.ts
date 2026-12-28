import * as fc from "fast-check";
import { expect, test } from "vitest";
import { keep, tally, type Match } from "../src/core/outcomes.ts";

const match = fc.record<Match>({
  stored: fc.nat(),
  similarity: fc.integer({ min: 0, max: 100 }).map((n) => n / 100),
  same: fc.boolean(),
});

test("counts a hit at the line itself", () => {
  const matches: Match[] = [
    { stored: 0, similarity: 0.9, same: true },
    { stored: 1, similarity: 0.95, same: false },
    { stored: 2, similarity: 0.89, same: true },
    { stored: 3, similarity: 0.5, same: false },
  ];
  expect(tally(matches, 0.9)).toEqual({ threshold: 0.9, asked: 4, hits: 2, wrong: 1, missed: 1 });
});

test("raising the line never adds a hit or a wrong answer, and never lowers what is missed", async () => {
  await fc.assert(
    fc.asyncProperty(fc.array(match), fc.nat(100), fc.nat(100), async (matches, a, b) => {
      const low = tally(matches, Math.min(a, b) / 100);
      const high = tally(matches, Math.max(a, b) / 100);
      expect(high.hits).toBeLessThanOrEqual(low.hits);
      expect(high.wrong).toBeLessThanOrEqual(low.wrong);
      expect(high.missed).toBeGreaterThanOrEqual(low.missed);
      expect(high.hits - high.wrong + high.missed).toBe(matches.filter((m) => m.same).length);
    }),
  );
});

test("a kept similarity is never rounded up onto a line", () => {
  expect(keep(0.89999)).toBe(0.8999);
  expect(keep(0.9)).toBe(0.9);
  expect(keep(1.0000004)).toBe(1);
});
