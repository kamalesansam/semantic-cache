import { expect, test } from "vitest";
import { exactKey } from "../src/core/normalize.ts";

test("capitals, spacing, curly quotes and closing punctuation do not make a new question", () => {
  expect(exactKey("  Where\u2019s my   CARD?! ")).toBe(exactKey("where's my card"));
});

test("punctuation inside the text still counts", () => {
  expect(exactKey("Is the fee 2.5?")).not.toBe(exactKey("Is the fee 25?"));
});
