import * as fc from "fast-check";
import { expect, test } from "vitest";
import { SemanticCache } from "../src/core/cache.ts";
import {
  findPairs,
  listNeighbours,
  replay,
  type Neighbours,
  type Stream,
} from "../src/core/replay.ts";

/** In three parts, as the script does it on several threads. */
const neighboursOf = (vectors: Float32Array): Neighbours =>
  listNeighbours(
    vectors.length / 2,
    [0, 1, 2].map((part) => findPairs(vectors, 2, 0.5, part, 3)),
  );

/** Questions as points on a circle, so their likeness is the cosine of the angle between them. */
const question = fc.record({
  angle: fc.double({ min: 0, max: 1.6, noNaN: true }),
  need: fc.integer({ min: 0, max: 3 }),
  /** Repeats the exact words of the question before it. */
  repeat: fc.boolean(),
});

test("a replay gives the answers the real cache gives, whatever it is allowed to keep", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(question, { minLength: 1, maxLength: 60 }),
      fc.constantFrom(0.9, 0.98, 0.999),
      fc.option(fc.integer({ min: 1, max: 12 }), { nil: undefined }),
      fc.option(fc.integer({ min: 1, max: 25 }), { nil: undefined }),
      async (questions, threshold, maxEntries, ttl) => {
        const sameWords: number[] = [];
        for (const [i, { repeat }] of questions.entries())
          sameWords.push(repeat && i > 0 ? sameWords[i - 1]! : i);
        const vectors = new Float32Array(
          sameWords.flatMap((i) => [Math.cos(questions[i]!.angle), Math.sin(questions[i]!.angle)]),
        );
        const needs = questions.map((q) => q.need);
        const stream: Stream = { needs, sameWords };

        let time = 0;
        const cache = new SemanticCache<number>({
          embed: async (text) => {
            const i = Number(text.slice(1));
            return vectors.slice(2 * i, 2 * i + 2);
          },
          dims: 2,
          threshold,
          now: () => time,
          ...(maxEntries === undefined ? {} : { maxEntries }),
          ...(ttl === undefined ? {} : { ttl }),
        });
        let hits = 0;
        let wrong = 0;
        for (const [i, words] of sameWords.entries()) {
          time = i;
          const { answer, from } = await cache.ask(`q${words}`, async () => needs[i]!);
          if (from === "model") continue;
          hits++;
          if (answer !== needs[i]) wrong++;
        }

        const replayed = replay(stream, neighboursOf(vectors), {
          threshold,
          order: [...questions.keys()],
          block: questions.length,
          maxEntries,
          ttl,
        });
        expect(replayed).toEqual({ hits: [hits], wrong: [wrong] });
      },
    ),
    { numRuns: 500 },
  );
});

test("counts are kept for each block, and the order decides what arrives when", () => {
  // Two needs, three wordings each, all alike within a need.
  const vectors = new Float32Array([1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1]);
  const stream: Stream = { needs: [0, 0, 1, 2, 2, 2], sameWords: [0, 1, 2, 3, 4, 5] };
  const near = neighboursOf(vectors);
  const options = { threshold: 0.9, block: 3 };
  expect(replay(stream, near, { ...options, order: [0, 1, 2, 3, 4, 5] })).toEqual({
    hits: [2, 2],
    wrong: [1, 0],
  });
  expect(replay(stream, near, { ...options, order: [0, 3, 1, 4, 2, 5] })).toEqual({
    hits: [1, 3],
    wrong: [0, 1],
  });
});

test("forgetting the oldest answer differs from forgetting the least recently used one", () => {
  const vectors = new Float32Array([1, 0, 0, 1, 1, 0, -1, 0, 1, 0]);
  const stream: Stream = { needs: [0, 1, 0, 2, 0], sameWords: [0, 1, 2, 3, 4] };
  const near = neighboursOf(vectors);
  const options = { threshold: 0.9, block: 5, order: [0, 1, 2, 3, 4], maxEntries: 2 };
  expect(replay(stream, near, options).hits).toEqual([2]);
  expect(replay(stream, near, { ...options, oldestFirst: true }).hits).toEqual([1]);
});
