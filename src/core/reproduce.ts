import type { Results } from "../results.ts";
import type { Tally } from "./outcomes.ts";

/**
 * How far a fresh run may sit from the committed one. ONNX Runtime uses different instructions on
 * different processors, so a question whose similarity lies on a line can fall to its other side.
 * The 8-bit build differs more between processors than full precision does.
 */
export const TOLERANCE = { full: 3, browser: 40, similarity: 0.0005 } as const;

const COUNTS = ["asked", "hits", "wrong", "missed"] as const;

function largestGap(a: readonly Tally[], b: readonly Tally[]): number {
  if (a.length !== b.length) return Infinity;
  let gap = 0;
  for (const [i, line] of a.entries()) {
    const other = b[i]!;
    if (line.threshold !== other.threshold) return Infinity;
    for (const count of COUNTS) gap = Math.max(gap, Math.abs(line[count] - other[count]));
  }
  return gap;
}

export function compareResults(
  committed: Results,
  fresh: Results,
): { problems: string[]; largest: { full: number; browser: number } } {
  const problems: string[] = [];
  for (const key of [
    "stored",
    "storedNeeds",
    "needs",
    "asked",
    "answerable",
    "startLine",
  ] as const) {
    if (committed[key] !== fresh[key])
      problems.push(`${key}: ${committed[key]} committed, ${fresh[key]} now`);
  }
  for (const key of ["data", "model", "exact"] as const) {
    if (JSON.stringify(committed[key]) !== JSON.stringify(fresh[key]))
      problems.push(`${key} is not what was committed`);
  }
  const largest = {
    full: Math.max(
      largestGap(committed.lines, fresh.lines),
      Math.abs(committed.wrongOnNew - fresh.wrongOnNew),
    ),
    browser: Math.max(
      largestGap(committed.browser.lines, fresh.browser.lines),
      Math.abs(committed.browser.otherSide - fresh.browser.otherSide),
    ),
  };
  if (largest.full > TOLERANCE.full)
    problems.push(`a count differs by ${largest.full} at full precision, over ${TOLERANCE.full}`);
  if (largest.browser > TOLERANCE.browser)
    problems.push(
      `a count differs by ${largest.browser} in the browser's build, over ${TOLERANCE.browser}`,
    );
  // The committed profile has to be the one the committed tallies describe.
  for (const line of committed.lines) {
    const above = committed.profile.filter((row) => row.from >= line.threshold);
    const hits = above.reduce((sum, row) => sum + row.right + row.wrong, 0);
    if (line.threshold < 1 && hits !== line.hits)
      problems.push(
        `the profile has ${hits} questions above ${line.threshold}, the tally ${line.hits}`,
      );
  }
  if (committed.dayBook.length !== fresh.dayBook.length)
    problems.push("the day-book has another number of rows");
  for (const [i, row] of committed.dayBook.entries()) {
    const now = fresh.dayBook[i];
    if (
      !now ||
      row.asked !== now.asked ||
      row.stored !== now.stored ||
      Math.abs(row.similarity - now.similarity) > TOLERANCE.similarity
    ) {
      problems.push(`the day-book row "${row.asked}" is not what was committed`);
    }
  }
  const nearest = (r: Results): string =>
    JSON.stringify([r.example.asked, r.example.nearest.map((n) => n.stored)]);
  if (nearest(committed) !== nearest(fresh))
    problems.push("the example's nearest questions are not what was committed");
  return { problems, largest };
}
