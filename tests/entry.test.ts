import { expect, test } from "vitest";
import { Entry, parseEntry } from "../src/core/entry.ts";

test("only plain numbers up to the limit are taken", () => {
  expect(["0", "3.20", ".5", "1.", " 7 ", "1000"].map((t) => parseEntry(t, 1000))).toEqual([
    0, 3.2, 0.5, 1, 7, 1000,
  ]);
  for (const text of ["", " ", ".", "-1", "1,5", "1e3", "1000.01", "Infinity", "0x10", "abc"])
    expect(parseEntry(text, 1000)).toBeNull();
});

test("an entry refused at its last key leaves nothing of the keys before it", () => {
  for (const text of ["5000", "3,20", "1e3"]) {
    const entry = new Entry(3.2, 1000);
    const seen = [...text].map((_, i) => entry.typed(text.slice(0, i + 1)));
    expect(seen[0]).toBe(Number(text[0]));
    expect(seen.at(-1)).toBe(3.2);
    expect(entry.finish(text)).toBe(false);
    expect(entry.typed(text)).toBe(3.2);
  }
});

test("a finished entry is the one a later refusal goes back to", () => {
  const entry = new Entry(3.2, 1000);
  expect(entry.finish("12.8")).toBe(true);
  expect(entry.typed("12.8x")).toBe(12.8);
});
