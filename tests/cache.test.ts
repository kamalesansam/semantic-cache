import { expect, test, vi } from "vitest";
import { SemanticCache, type CacheOptions } from "../src/core/cache.ts";

/** Hand-made vectors: the first two questions point almost the same way, the third elsewhere. */
const VECTORS: Record<string, number[]> = {
  "How do I change my PIN?": [1, 0, 0],
  "Can I pick a new PIN?": [0.96, 0.28, 0],
  "Where is my card?": [0, 0.6, 0.8],
};
const embed = vi.fn(async (text: string) => Float32Array.from(VECTORS[text] ?? [0, 0, 1]));
const cacheAt = (
  threshold: number,
  limits: Pick<CacheOptions, "maxEntries" | "ttl" | "now"> = {},
): SemanticCache<string> => new SemanticCache<string>({ embed, dims: 3, threshold, ...limits });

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

test("a full cache forgets the answer that was used least recently", async () => {
  const cache = cacheAt(0.95, { maxEntries: 2 });
  await cache.store("How do I change my PIN?", "In the app, under Card.");
  await cache.store("Where is my card?", "On its way.");
  // A question in other words uses the first answer, so the second is now the one to go.
  expect((await cache.lookup("Can I pick a new PIN?")).kind).toBe("similar");
  await cache.store("Something else", "Ask us.");
  expect(cache.size).toBe(2);
  expect((await cache.lookup("How do I change my PIN?")).kind).toBe("exact");
  expect((await cache.lookup("Something else")).kind).toBe("exact");
  expect((await cache.lookup("Where is my card?")).kind).toBe("miss");
});

test("an answer is given until its time is up, and using it does not renew it", async () => {
  let time = 0;
  const cache = cacheAt(0.95, { ttl: 1000, now: () => time });
  await cache.store("How do I change my PIN?", "In the app, under Card.");
  time = 1000;
  expect((await cache.lookup("How do I change my PIN?")).kind).toBe("exact");
  expect((await cache.lookup("Can I pick a new PIN?")).kind).toBe("similar");
  time = 1001;
  expect(await cache.lookup("Can I pick a new PIN?")).toMatchObject({
    kind: "miss",
    nearest: null,
  });
  expect(cache.size).toBe(0);
});

test("an answer that expires while the question is being embedded is not given", async () => {
  let time = 0;
  const slow = async (text: string): Promise<Float32Array> => {
    time += 600;
    return embed(text);
  };
  const cache = new SemanticCache<string>({
    embed: slow,
    dims: 3,
    threshold: 0.95,
    ttl: 500,
    now: () => time,
  });
  await cache.store("How do I change my PIN?", "In the app, under Card.");
  expect((await cache.lookup("Can I pick a new PIN?")).kind).toBe("miss");
});

test("storing an answer again starts its time again", async () => {
  let time = 0;
  const cache = cacheAt(0.95, { ttl: 1000, now: () => time });
  await cache.store("Where is my card?", "old");
  time = 900;
  await cache.store("Where is my card?", "new");
  time = 1800;
  expect((await cache.lookup("Where is my card?")).kind).toBe("exact");
  time = 1901;
  expect((await cache.lookup("Where is my card?")).kind).toBe("miss");
});

test("refuses limits that keep nothing", () => {
  expect(() => cacheAt(0.9, { maxEntries: 0 })).toThrow("whole number above 0");
  expect(() => cacheAt(0.9, { maxEntries: 1.5 })).toThrow("whole number above 0");
  expect(() => cacheAt(0.9, { ttl: 0 })).toThrow("ttl must be above 0");
});

test("an answer goes when its time is up, also after the clock was set back", async () => {
  let time = 1000;
  const cache = cacheAt(0.95, { ttl: 500, now: () => time });
  await cache.store("How do I change my PIN?", "stored before the clock was set back");
  time = 0;
  await cache.store("Where is my card?", "stored after");
  time = 500;
  expect((await cache.lookup("Where is my card?")).kind).toBe("exact");
  time = 600;
  expect((await cache.lookup("Where is my card?")).kind).toBe("miss");
  expect((await cache.lookup("How do I change my PIN?")).kind).toBe("exact");
});

test("at a threshold of 1, the same words asked many times at once make one model call", async () => {
  // A vector of length 1 times itself can come out just under 1.
  const almost = Float32Array.from([0.6, 0.8, 0]).map((v) => v * 0.9999);
  let calls = 0;
  const cache = new SemanticCache<string>({
    embed: async () => {
      // Every other caller waits longer, so some finish embedding after the answer was stored.
      const turns = calls++ % 2 === 0 ? 1 : 20;
      for (let i = 0; i < turns; i++) await Promise.resolve();
      return almost;
    },
    dims: 3,
    threshold: 1,
  });
  const model = vi.fn(async () => "On its way.");
  const answers = await Promise.all(
    Array.from({ length: 50 }, () => cache.ask("Where is my card?", model)),
  );
  expect(model).toHaveBeenCalledTimes(1);
  expect(answers.filter(({ from }) => from === "model")).toHaveLength(1);
});
