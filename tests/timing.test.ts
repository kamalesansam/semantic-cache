import { expect, test } from "vitest";
import { overRounds, percentile, summarise } from "../src/core/timing.ts";

test("percentiles are readings that were taken, by nearest rank", () => {
  const hundred = Array.from({ length: 100 }, (_, i) => i + 1);
  expect(percentile(hundred, 0.5)).toBe(50);
  expect(percentile(hundred, 0.99)).toBe(99);
  expect(percentile([7], 0.99)).toBe(7);
  expect(() => percentile([], 0.5)).toThrow("no readings");
});

test("readings are sorted as numbers", () => {
  expect(summarise([10, 9, 100])).toEqual({ mean: 119 / 3, p50: 10, p99: 100 });
});

test("the middle round stands between the lowest and the highest", () => {
  const rounds = [3, 1, 2].map((ms) => ({ mean: ms, p50: ms, p99: ms }));
  expect(overRounds(rounds).mean).toEqual({ median: 2, low: 1, high: 3 });
});
