import { expect, test, vi } from "vitest";
import { SemanticCache } from "../src/core/cache.ts";

/** Hand-made vectors: the first two questions point almost the same way, the third elsewhere. */
const VECTORS: Record<string, number[]> = {
  "How do I change my PIN?": [1, 0, 0],
  "Can I pick a new PIN?": [0.96, 0.28, 0],
  "Where is my card?": [0, 0.6, 0.8],
};
const embed = vi.fn(async (text: string) => Float32Array.from(VECTORS[text] ?? [0, 0, 1]));
const cacheAt = (threshold: number): SemanticCache<string> =>
  new SemanticCache<string>({ embed, dims: 3, threshold });

test("answers a differently worded question at or above the threshold, and not below it", async () => {
  for (const [threshold, kind] of [
    [0.95, "similar"],
    [0.97, "miss"],
  ] as const) {
    const cache = cacheAt(threshold);
    await cache.store("How do I change my PIN?", "In the app, under Card.");
    const found = await cache.lookup("Can I pick a new PIN?");
    expect(found.kind).toBe(kind);
    if (found.kind === "miss") expect(found.nearest?.similarity).toBeCloseTo(0.96);
    else expect(found.entry.answer).toBe("In the app, under Card.");
  }
});

test("the same words are found without embedding them", async () => {
  const cache = cacheAt(0.9);
  await cache.store("How do I change my PIN?", "In the app, under Card.");
  embed.mockClear();
  expect((await cache.lookup("how do i change my pin")).kind).toBe("exact");
  expect(embed).not.toHaveBeenCalled();
});

test("calls the model once, then answers from the cache", async () => {
  const cache = cacheAt(0.95);
  const model = vi.fn(async (question: string) => `answer to ${question}`);
  expect(await cache.ask("How do I change my PIN?", model)).toEqual({
    answer: "answer to How do I change my PIN?",
    from: "model",
  });
  expect(await cache.ask("Can I pick a new PIN?", model)).toEqual({
    answer: "answer to How do I change my PIN?",
    from: "cache",
  });
  expect((await cache.ask("Where is my card?", model)).from).toBe("model");
  expect(model).toHaveBeenCalledTimes(2);
  expect(cache.size).toBe(2);
});

test("a failed call is thrown, not stored, and can be asked again", async () => {
  const cache = cacheAt(0.95);
  await expect(
    cache.ask("Where is my card?", () => Promise.reject(new Error("provider down"))),
  ).rejects.toThrow("provider down");
  expect(cache.size).toBe(0);
  expect((await cache.ask("Where is my card?", async () => "On its way.")).from).toBe("model");
});

test("the same question asked twice at once makes one call", async () => {
  const cache = cacheAt(0.95);
  const model = vi.fn(async () => "On its way.");
  const answers = await Promise.all([
    cache.ask("Where is my card?", model),
    cache.ask("where is my card", model),
  ]);
  expect(answers.map((a) => a.answer)).toEqual(["On its way.", "On its way."]);
  expect(model).toHaveBeenCalledTimes(1);
});

test("storing a question again replaces its answer", async () => {
  const cache = cacheAt(0.95);
  await cache.store("Where is my card?", "old");
  await cache.store("where is my card", "new");
  expect(cache.size).toBe(1);
  expect(await cache.lookup("Where is my card?")).toMatchObject({
    kind: "exact",
    entry: { answer: "new" },
  });
});

test("refuses a threshold outside 0 to 1", () => {
  expect(() => cacheAt(1.1)).toThrow("from 0 to 1");
  expect(() => cacheAt(Number.NaN)).toThrow("from 0 to 1");
});
