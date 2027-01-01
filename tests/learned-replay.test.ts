import * as fc from "fast-check";
import { expect, test } from "vitest";
import { askAnyway, Belief } from "../src/core/belief.ts";
import { mostWithin } from "../src/core/choose.ts";
import { replayLearned } from "../src/core/learned-replay.ts";
import { findPairs, listNeighbours } from "../src/core/replay.ts";

test("gives what the steps of the paper give when they are written out plainly", async () => {
  const question = fc.record({
    angle: fc.double({ min: 0, max: 1.6, noNaN: true }),
    need: fc.integer({ min: 0, max: 2 }),
    luck: fc.double({ min: 0, max: 1, noNaN: true }),
    repeat: fc.boolean(),
  });
  await fc.assert(
    fc.property(
      fc.array(question, { minLength: 1, maxLength: 80 }),
      fc.constantFrom(0.01, 0.1, 0.4),
      fc.constantFrom("bound" as const, "mean" as const),
      (questions, target, by) => {
        const words: number[] = [];
        for (const [i, { repeat }] of questions.entries())
          words.push(repeat && i > 0 ? words[i - 1]! : i);
        const vectors = new Float32Array(
          words.flatMap((i) => [Math.cos(questions[i]!.angle), Math.sin(questions[i]!.angle)]),
        );
        const alike = (a: number, b: number): number =>
          vectors[2 * a]! * vectors[2 * b]! + vectors[2 * a + 1]! * vectors[2 * b + 1]!;

        const store: { id: number; belief: Belief | null }[] = [];
        const expected = { hits: 0, wrong: 0, compared: 0, held: 0 };
        for (const [i, { need, luck }] of questions.entries()) {
          const right = (id: number): boolean => questions[id]!.need === need;
          const same = store.find((row) => words[row.id] === words[i]);
          const [near] = store
            .filter((row) => alike(row.id, i) >= 0.5)
            .sort((a, b) => alike(b.id, i) - alike(a.id, i) || a.id - b.id);
          const given =
            same ??
            (near?.belief && luck > askAnyway(near.belief[by](alike(near.id, i)), target)
              ? near
              : undefined);
          if (given) {
            expected.hits++;
            if (!right(given.id)) expected.wrong++;
            continue;
          }
          if (near) {
            near.belief ??= new Belief();
            near.belief.observe(alike(near.id, i), right(near.id));
            expected.compared++;
            if (right(near.id)) continue;
          }
          store.push({ id: i, belief: null });
        }
        expected.held = store.length;

        const neighbours = listNeighbours(questions.length, [findPairs(vectors, 2, 0.5)]);
        expect(
          replayLearned(
            { sameWords: words },
            neighbours,
            (a, b) => questions[a]!.need === questions[b]!.need,
            { target, by, order: [...questions.keys()], luck: questions.map((q) => q.luck) },
          ),
        ).toEqual(expected);
      },
    ),
    { numRuns: 300 },
  );
});

test("the best single line within a number of wrong answers", () => {
  const line = (threshold: number, hits: number, wrong: number) => ({
    threshold,
    asked: 100,
    hits,
    wrong,
    missed: 0,
  });
  const lines = [line(0.7, 60, 20), line(0.8, 40, 5), line(0.9, 20, 1)];
  expect(mostWithin(lines, 5)).toBe(40);
  expect(mostWithin(lines, 4)).toBe(20);
  expect(mostWithin(lines, 0)).toBe(0);
});
