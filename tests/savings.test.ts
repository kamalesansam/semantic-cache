import * as fc from "fast-check";
import { expect, test } from "vitest";
import {
  bestLine,
  breakEvenMs,
  mostForAWrong,
  savings,
  thousandCalls,
} from "../src/core/savings.ts";

const tally = (threshold: number, hits: number, wrong: number) => ({
  threshold,
  asked: 1000,
  hits,
  wrong,
  missed: 0,
});

test("a call costs its prompt and its answer at the listed rates", () => {
  // 600 tokens at $2 and 200 at $10 for a million: $0.0012 and $0.002.
  expect(thousandCalls("gpt-6.2-sol")).toBeCloseTo(3.2, 10);
  expect(thousandCalls("gpt-6-luna")).toBeCloseTo(0.16, 10);
});

test("savings worked out by hand", () => {
  const saved = savings(
    { asked: 2000, hits: 500, wrong: 20 },
    { calls: 4, seconds: 2, wrong: 0.05 },
    10,
  );
  expect(saved.calls).toBeCloseTo(1, 10);
  expect(saved.wrong).toBeCloseTo(0.5, 10);
  expect(saved.net).toBeCloseTo(0.5, 10);
  // 250 calls of 2 s less, and 1,000 lookups of 10 ms more.
  expect(saved.seconds).toBeCloseTo(490, 10);
});

test("the best line follows the price of a mistake", () => {
  const lines = [tally(0.8, 600, 120), tally(0.9, 300, 15), tally(1, 2, 0)];
  const costs = { calls: 3, seconds: 1 };
  expect(bestLine(lines, { ...costs, wrong: 0 }).threshold).toBe(0.8);
  expect(bestLine(lines, { ...costs, wrong: 0.02 }).threshold).toBe(0.9);
  expect(bestLine(lines, { ...costs, wrong: 1 }).threshold).toBe(1);
  expect(bestLine(lines, { calls: 0, seconds: 1, wrong: 0 }).threshold).toBe(1);
});

test("nothing wrong means no price is too high", () => {
  expect(mostForAWrong({ hits: 5, wrong: 0 }, 3)).toBeNull();
});

test("at the two break-even points nothing is saved and nothing is lost", async () => {
  await fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 1000 }),
      fc.integer({ min: 1, max: 1000 }),
      fc.double({ min: 0.01, max: 1000, noNaN: true }),
      fc.double({ min: 0.1, max: 500, noNaN: true }),
      (hits, some, calls, lookupMs) => {
        const at = { asked: 1000, hits, wrong: Math.min(hits, some) };
        const costs = {
          calls,
          seconds: breakEvenMs(at, lookupMs) / 1000,
          wrong: mostForAWrong(at, calls)!,
        };
        const saved = savings(at, costs, lookupMs);
        expect(Math.abs(saved.net)).toBeLessThan(1e-6 * calls);
        expect(Math.abs(saved.seconds)).toBeLessThan(1e-6 * lookupMs);
      },
    ),
  );
});
