import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { compareResults, TOLERANCE } from "../src/core/reproduce.ts";
import type { Results } from "../src/results.ts";

const read = (): Results => JSON.parse(readFileSync("results/results.json", "utf8")) as Results;

test("the committed file agrees with itself", () => {
  expect(compareResults(read(), read())).toEqual({
    problems: [],
    largest: { full: 0, browser: 0 },
  });
});

test("a count may move by the tolerance and no further", () => {
  const near = read();
  near.lines[40]!.hits += TOLERANCE.full;
  expect(compareResults(read(), near).problems).toEqual([]);
  near.lines[40]!.hits += 1;
  expect(compareResults(read(), near).problems).toHaveLength(1);
});

test("another nearest question in the day-book is a problem, and so is an edited profile", () => {
  const moved = read();
  moved.dayBook[0]!.stored = "something else";
  expect(compareResults(read(), moved).problems[0]).toContain("day-book row");
  const edited = read();
  edited.profile[0]!.right += 1;
  expect(compareResults(edited, read()).problems.length).toBeGreaterThan(0);
});

test("another chosen line is a problem, and so are halvings that turned out differently", () => {
  const moved = read();
  moved.choice.picks[1]!.line = 0.93;
  expect(compareResults(read(), moved).problems[0]).toContain("the choice was");
  const luckier = read();
  luckier.choice.picks[1]!.held += TOLERANCE.draws + 1;
  expect(compareResults(read(), luckier).problems[0]).toContain("target of 0.05");
});
