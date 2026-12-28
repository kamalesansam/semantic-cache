import { expect, test } from "vitest";
import { parseCsv } from "../src/core/csv.ts";

test("reads quoted commas, doubled quotes and line breaks inside a field", () => {
  expect(parseCsv('text,category\r\n"a, ""b""\nc",x\nlast,y')).toEqual([
    ["text", "category"],
    ['a, "b"\nc', "x"],
    ["last", "y"],
  ]);
});

test("refuses a file that ends inside a quoted field", () => {
  expect(() => parseCsv('"open,x\n')).toThrow("inside a quoted field");
});
