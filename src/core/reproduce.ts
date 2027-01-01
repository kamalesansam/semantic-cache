import type { LearnedMethod, LearnedResults, Method, Reading } from "../learned-results.ts";
import type { ReplayResults } from "../replay-results.ts";
import type { Results } from "../results.ts";
import type { Tally } from "./outcomes.ts";

/**
 * How far a fresh run may sit from the committed one. ONNX Runtime uses different instructions on
 * different processors, so a question whose similarity lies on a line can fall to its other side.
 * The 8-bit build differs more between processors than full precision does. One question over a line
 * can turn a halving that held its target into one that did not, so those counts get room of their own.
 * In the replays each answer decides what is stored next, so one question over a line can move others.
 */
export const TOLERANCE = {
  full: 3,
  browser: 40,
  similarity: 0.0005,
  draws: 25,
  share: 0.01,
  replay: 40,
  halvings: 8,
} as const;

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

function compareChoice(committed: Results["choice"], fresh: Results["choice"]): string[] {
  const fixed = (c: Results["choice"]): string =>
    JSON.stringify([
      c.seed,
      c.draws,
      c.tuning.needs,
      c.report.needs,
      c.picks.map((p) => [p.target, p.line]),
    ]);
  if (fixed(committed) !== fixed(fresh))
    return [`the choice was ${fixed(committed)}, and is ${fixed(fresh)} now`];
  return committed.picks.flatMap((was, i) => {
    const now = fresh.picks[i]!;
    const near =
      Math.abs(was.held - now.held) <= TOLERANCE.draws &&
      Math.abs(was.exactOnly - now.exactOnly) <= TOLERANCE.draws &&
      Math.abs(was.median - now.median) <= TOLERANCE.share &&
      Math.abs(was.high - now.high) <= TOLERANCE.share;
    return near ? [] : [`the halvings at a target of ${was.target} are not what was committed`];
  });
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
      largestGap(committed.choice.tuning.lines, fresh.choice.tuning.lines),
      largestGap(committed.choice.report.lines, fresh.choice.report.lines),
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
  problems.push(...compareChoice(committed.choice, fresh.choice));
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

export function compareReplays(
  committed: ReplayResults,
  fresh: ReplayResults,
): { problems: string[]; largest: number } {
  const rules = (r: ReplayResults): string =>
    JSON.stringify([
      [r.arrivals, r.needs, r.seed, r.block, r.lines, r.start.line, r.start.orders],
      [r.sizes, r.ages].map((kept) => kept.map((k) => k.limit)),
    ]);
  if (rules(committed) !== rules(fresh))
    return { problems: ["the replay was made by other rules"], largest: Infinity };
  const counts = ({ sizes, ages, start }: ReplayResults): number[] =>
    [
      ...sizes.map((s) => [s.hits, s.wrong, s.blocks]),
      ...ages.map((a) => [a.hits, a.wrong]),
      start.wrongBlocks,
      start.oldestFirst,
      start.spread.map((s) => [s.low, s.median, s.high]),
    ].flat(3);
  const [was, now] = [counts(committed), counts(fresh)];
  const largest =
    was.length === now.length
      ? was.reduce((gap, n, i) => Math.max(gap, Math.abs(n - now[i]!)), 0)
      : Infinity;
  const problems =
    largest > TOLERANCE.replay
      ? [`a count of the replay differs by ${largest}, over ${TOLERANCE.replay}`]
      : [];
  for (const size of committed.sizes)
    for (const [i, blocks] of size.blocks.entries())
      if (blocks.reduce((sum, n) => sum + n, 0) !== size.hits[i])
        problems.push(`the blocks for ${size.limit} at ${committed.lines[i]} do not add up`);
  return { problems, largest };
}

/**
 * The learning cache is a chain: one question over a line changes what is stored and learned after
 * it. So its counts get the replay's room, and the shares over all halvings a narrow one.
 */
export function compareLearned(
  committed: LearnedResults,
  fresh: LearnedResults,
): { problems: string[]; largest: number } {
  const rules = (r: LearnedResults): string =>
    JSON.stringify([
      [r.halvings, r.seed, r.asked, r.overlapping],
      [r.strict, r.loose].map((reading) => [
        reading.targets.map((t) => [t.target, t.line]),
        reading.lines.map((l) => l.threshold),
      ]),
    ]);
  if (rules(committed) !== rules(fresh))
    return { problems: ["the comparison was made by other rules"], largest: Infinity };
  const figures = (
    reading: Reading,
  ): { counts: number[]; shares: number[]; halvings: number[] } => {
    const methods: (Method | LearnedMethod)[] = reading.targets.flatMap((t) => [
      t.single,
      t.stricter,
      t.bound,
      t.mean,
    ]);
    return {
      counts: [...methods.map((m) => m.first), ...reading.lines].flatMap((m) => [m.hits, m.wrong]),
      shares: methods.flatMap((m) => [
        m.hits,
        m.wrong,
        m.high,
        ...("rival" in m ? [m.rival, m.compared] : []),
      ]),
      halvings: methods.flatMap((m) => [m.held, ...("ahead" in m ? [m.ahead] : [])]),
    };
  };
  const problems: string[] = [];
  let largest = 0;
  for (const name of ["strict", "loose"] as const) {
    const [was, now] = [figures(committed[name]), figures(fresh[name])];
    const gap = (key: keyof typeof was): number =>
      Math.max(...was[key].map((n, i) => Math.abs(n - now[key][i]!)));
    largest = Math.max(largest, gap("counts"));
    if (gap("counts") > TOLERANCE.replay) problems.push(`a count differs by ${gap("counts")}`);
    if (gap("shares") > TOLERANCE.share) problems.push(`a share differs by ${gap("shares")}`);
    if (gap("halvings") > TOLERANCE.halvings)
      problems.push(`a count of halvings differs by ${gap("halvings")}`);
  }
  return { problems, largest };
}
