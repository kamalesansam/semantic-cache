import { expect, test } from "vitest";
import { pack, unpack } from "../src/core/pack.ts";

test("a packed row comes back at length 1, pointing almost the same way", () => {
  const row = Float32Array.from([0.6, -0.8, 0, 0]);
  const back = unpack(pack(row, 4), 4);
  expect(Math.hypot(...back)).toBeCloseTo(1, 6);
  expect(back.reduce((sum, x, i) => sum + x * row[i]!, 0)).toBeGreaterThan(0.9999);
});

test("a row of zeros stays zero, and a broken length is refused", () => {
  expect([...unpack(pack(new Float32Array(4), 4), 4)]).toEqual([0, 0, 0, 0]);
  expect(() => pack(new Float32Array(5), 4)).toThrow("do not divide");
});
