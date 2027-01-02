import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { chooseLine } from "../src/core/choose.ts";
import { addTallies } from "../src/core/outcomes.ts";
import {
  curvePoint,
  curveSvg,
  dayBookRows,
  duration,
  likeness,
  lineHtml,
  lineTally,
  learnedPlot,
  money,
  needText,
  overText,
  replayFigures,
  stripPath,
  tableRows,
  underText,
  verdict,
  worthBest,
  worthText,
} from "../src/render.ts";
import type { Causes, LearnedResults } from "../src/learned-results.ts";
import type { ReplayResults } from "../src/replay-results.ts";
import type { Results } from "../src/results.ts";
import type { TimeResults } from "../src/time-results.ts";
import { fillSlots, siteSlots } from "../src/site.ts";

const results = JSON.parse(readFileSync("results/results.json", "utf8")) as Results;
const replay = JSON.parse(readFileSync("results/replay.json", "utf8")) as ReplayResults;
const learned = JSON.parse(readFileSync("results/learned.json", "utf8")) as LearnedResults;
const causes = JSON.parse(readFileSync("results/causes.json", "utf8")) as Causes;

const time = JSON.parse(readFileSync("results/time.json", "utf8")) as TimeResults;

test("each verdict follows from the likeness, the labels and the line", () => {
  expect(verdict(0.9, true, 0.9)).toBe("right");
  expect(verdict(0.9, false, 0.9)).toBe("wrong");
  expect(verdict(0.89, false, 0.9)).toBe("model");
  expect(verdict(0.89, true, 0.9)).toBe("needless");
});

test("what the cache is worth reads right at a gain, a loss, and with nothing wrong", () => {
  const costs = { calls: 3.2, seconds: 1, wrong: 0.05 };
  // 1,017 of 3,080 answered and 70 wrong, with lookups of 7 ms.
  expect(worthText(results, 0.9, costs, 7)).toBe(
    "At your line, 0.90, every 1,000 questions save $1.06 of calls and 5 min 23 s of waiting. The 22.7 wrong answers among them cost $1.14, which leaves a loss of $0.08.",
  );
  expect(worthText(results, 0.94, costs, 7)).toContain("which leaves $0.19.");
  expect(worthText(results, 1, costs, 7)).toBe(
    "At your line, 1.00, every 1,000 questions save $0.01 of calls and add 5.4 s of waiting. None of the answers is wrong, which leaves $0.01.",
  );
  expect(worthText(results, 1, { ...costs, calls: 0 }, 7)).toContain("which leaves nothing.");
});

test("no line is named when none leaves money", () => {
  const costs = { calls: 0, seconds: 1, wrong: 0.05 };
  expect(worthBest(results, costs).line).toBeNull();
  expect(worthBest(results, { ...costs, calls: 3.2 }).line).toBe(0.94);
});

test("money and time read well at every size", () => {
  expect([0, -0.001, -0.08, 12.5, -402_123.4].map((d) => money(d))).toEqual([
    "$0.00",
    "$0.00",
    "\u2212$0.08",
    "$12.50",
    "\u2212$402,123",
  ]);
  expect([0, 9.96, 59.6, 323, 784, 3599.7, 7199, 198_120].map(duration)).toEqual([
    "0.0 s",
    "10 s",
    "1 min 0 s",
    "5 min 23 s",
    "13 min",
    "1 h 0 min",
    "2 h 0 min",
    "55 h",
  ]);
});

test("a likeness just under the line never reads as the line", () => {
  expect(likeness(0.8999)).toBe("0.89");
  expect(likeness(0.29)).toBe("0.29");
});

test("the line is ruled once, between the rows it splits", () => {
  for (const line of [0.5, 0.8, 0.9, 1]) {
    const html = dayBookRows(results.dayBook, line);
    const [over, under, ...rest] = html.split('class="ruled"');
    expect(rest).toEqual([]);
    const count = (part: string | undefined): number => part?.match(/class="entry"/g)?.length ?? 0;
    expect(count(over)).toBe(results.dayBook.filter((row) => row.similarity >= line).length);
    expect(count(over) + count(under)).toBe(results.dayBook.length);
  }
});

test("quoted text is escaped", () => {
  const nasty = {
    asked: "<img src=x>",
    askedNeed: "a",
    stored: "'\"&",
    storedNeed: "a",
    similarity: 0.7,
  };
  const html = dayBookRows([nasty], 0.9);
  expect(html).not.toContain("<img");
  expect(html).toContain("&#39;&quot;&amp;");
});

test("a typed question gets a verdict and no claim about what people said", () => {
  const nearest = [{ stored: "Where is my card?", need: "card_arrival", similarity: 0.95 }];
  expect(lineHtml({ exact: false, need: null, nearest }, 0.9)).not.toContain("label");
  expect(lineHtml({ exact: false, need: "lost_card", nearest }, 0.9)).toContain("different labels");
  expect(needText("Refund_not_showing_up")).toBe("refund not showing up");
});

test("the committed tallies add up", () => {
  const right = results.lines.map((t) => t.hits - t.wrong + t.missed);
  expect(new Set(right).size).toBe(1);
  expect(results.profile.reduce((sum, p) => sum + p.right, 0)).toBe(right[0]);
  expect(results.profile.reduce((sum, p) => sum + p.right + p.wrong, 0)).toBe(results.asked);
  expect(() => lineTally(results, 0.123)).toThrow("no measurement");
});

test("the page fills every slot from the results and leaves none", () => {
  const html = fillSlots(
    readFileSync("index.html", "utf8"),
    siteSlots(results, replay, learned, causes, time, 30),
  );
  expect(html).not.toMatch(/\{\{|undefined|NaN/);
  expect(html).toContain(tableRows(results));
  expect(() => fillSlots("{{nothing}}", {})).toThrow("no value: nothing");
});

test("the build stops when the copy's claims are no longer true", () => {
  expect(() =>
    siteSlots({ ...results, exact: { hits: 2000, wrong: 0 } }, replay, learned, causes, time, 30),
  ).toThrow("exact words hardly help");
});

test("a question on the line is not called over it, and one of a thing is not many", () => {
  const nearest = [{ stored: "Where is my card?", need: "card_arrival", similarity: 0.9034 }];
  expect(lineHtml({ exact: false, need: null, nearest }, 0.9)).toContain("is on your line");
  const tally = { threshold: 0.5, asked: 5, hits: 3, wrong: 1, missed: 1 };
  expect(overText(tally)).toBe("Over your line: 2 right answers and 1 wrong one.");
  expect(underText(tally)).toBe(
    "Under your line: 1 right answer never given, and 1 wrong one stopped.",
  );
});

test("a question in the same words is answered at every line", () => {
  for (const { hits } of results.lines) expect(hits).toBeGreaterThanOrEqual(results.exact.hits);
});

test("the two halves are the whole, and each pick is the lowest line within its target", () => {
  const { tuning, report, picks } = results.choice;
  for (const [i, whole] of results.lines.entries())
    expect(addTallies([tuning.lines[i]!, report.lines[i]!], whole.threshold)).toEqual(whole);
  for (const { target, line } of picks)
    expect(chooseLine(tuning.lines, target)?.threshold).toBe(line);
});

test("each mark lies on its own stroke at every line", () => {
  const paths = curveSvg(results).match(/ d="[^"]+"/g)!;
  for (const [i, half] of [results.choice.tuning, results.choice.report].entries())
    for (const { threshold } of half.lines) {
      const { x, y } = curvePoint(half, threshold);
      expect(paths[i]).toContain(`${x.toFixed(2)} ${y.toFixed(2)}`);
      expect(y).toBeGreaterThanOrEqual(0);
    }
});

test("at 1.00 the caption says where the drawing keeps the answers", () => {
  expect(overText(lineTally(results, 1))).toBe(
    "Over your line: 5 right answers, all in the same words. The top row counts them.",
  );
  expect(overText(lineTally(results, 0.99))).toMatch(/right answers and 1 wrong one\.$/);
});

test("a strip has a bar for each block, as tall as its share of the questions", () => {
  const line = replay.lines.indexOf(0.9);
  for (const [i, { blocks }] of replay.sizes.entries()) {
    const heights = [...stripPath(replay, i, 0.9).matchAll(/v-([\d.]+)/g)].map((m) => Number(m[1]));
    expect(heights).toEqual(blocks[line]!.map((hits) => hits / replay.block));
  }
  expect(() => stripPath(replay, 0, 0.123)).toThrow("no line");
});

test("with no limit, size and age are the same run", () => {
  const figures = replayFigures(replay, 0.9);
  const last = replay.sizes.length - 1;
  expect(replay.sizes[last]!.limit).toBeNull();
  expect(figures[`age-${last}`]).toBe(figures[`size-${last}`]);
  expect(figures["size-2"]).toBe("20.2%");
});

test("the build stops when a smaller cache answers more than a larger one", () => {
  const odd = structuredClone(replay);
  odd.sizes[0]!.hits[40] = 9999;
  expect(() => siteSlots(results, odd, learned, causes, time, 30)).toThrow(
    "more room never answers fewer",
  );
});

test("the build stops when a learned line misses its target once, or a wrong answer is not sorted", () => {
  const odd = structuredClone(learned);
  odd.strict.targets[2]!.bound.held--;
  expect(() => siteSlots(results, replay, odd, causes, time, 30)).toThrow("held every target");
  const weak = structuredClone(learned);
  weak.strict.targets[2]!.stricter.hits = weak.strict.targets[2]!.bound.hits;
  expect(() => siteSlots(results, replay, weak, causes, time, 30)).toThrow("answers more");
  const short = { ...causes, pairs: causes.pairs.slice(1) };
  expect(() => siteSlots(results, replay, learned, short, time, 30)).toThrow("are sorted");
});

test("the drawing holds a square for each target, and no line past its top", () => {
  const html = learnedPlot(learned);
  expect(html.match(/mark-name/g)).toHaveLength(learned.strict.targets.length);
  for (const [, y] of html.matchAll(/(?:top:|[ML][\d.]+ )([-\d.]+)/g)) {
    expect(Number(y)).toBeGreaterThanOrEqual(0);
    expect(Number(y)).toBeLessThanOrEqual(100);
  }
});
