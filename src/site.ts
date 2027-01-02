import {
  count,
  curveAxis,
  curveMark,
  curveSvg,
  curveText,
  dayBookRows,
  escapeHtml,
  exactText,
  learnedAxis,
  learnedPlot,
  learnedRows,
  longestBar,
  lineHtml,
  lineTally,
  nearestRows,
  overText,
  percent,
  pickButtons,
  pickRows,
  profileAxis,
  profileSvg,
  replayRows,
  rowsOver,
  strips,
  tableRows,
  tallyAt,
  underText,
  money,
  worthBest,
  worthRows,
  worthText,
  type Lookup,
} from "./render.ts";
import { mostWithin, wrongShare } from "./core/choose.ts";
import {
  bestLine,
  breakEvenMs,
  CALL_SIZE,
  mostForAWrong,
  PRICE_TABLE,
  savings,
  START_COSTS,
  START_MODEL,
} from "./core/savings.ts";
import type { Cause, Causes, LearnedResults } from "./learned-results.ts";
import type { ReplayResults } from "./replay-results.ts";
import type { Results } from "./results.ts";
import type { TimeResults } from "./time-results.ts";

/** The target the page tells its story with: one wrong answer in twenty. */
const TOLD = 0.05;

export const exampleLookup = ({ example }: Results): Lookup => ({
  exact: false,
  nearest: example.nearest,
  need: example.need,
});

/**
 * Everything the build writes into index.html, so the first view needs no script. A claim the
 * copy makes in words is checked here, and the build fails if it stops being true.
 */
export function siteSlots(
  results: Results,
  replay: ReplayResults,
  learned: LearnedResults,
  causes: Causes,
  time: TimeResults,
  modelMegabytes: number,
): Record<string, string> {
  const {
    startLine: line,
    asked,
    answerable,
    exact,
    stored,
    browser,
    profile,
    needs,
    storedNeeds,
  } = results;
  const at = lineTally(results, line);
  const browserAt = browser.lines.find((t) => t.threshold === line)!;
  const lowestRight = Math.min(...profile.filter((p) => p.right > 0).map((p) => p.from));
  const highestWrong = Math.max(...profile.filter((p) => p.wrong > 0).map((p) => p.from));

  const { tuning, report, picks, draws } = results.choice;
  const told = picks.find((p) => p.target === TOLD)!;
  const strict = picks[0]!;
  const reportWrong = (at: number): number => wrongShare(tallyAt(report.lines, at));

  const { sizes, ages, start } = replay;
  const atStart = replay.lines.indexOf(line);
  const sizeOf = (limit: number | null): number => {
    const i = sizes.findIndex((s) => s.limit === limit);
    if (i < 0) throw new Error(`the page speaks of a cache of ${limit}, which was not replayed`);
    return i;
  };
  const hitsOf = (limit: number | null): number => sizes[sizeOf(limit)]!.hits[atStart]!;
  const everyLine = (holds: (at: number) => boolean): boolean =>
    replay.lines.every((_, i) => holds(i));

  const { halvings } = learned;
  const goal = learned.strict.targets.find((t) => t.target === TOLD)!;
  const caused = (...names: Cause[]): number =>
    causes.pairs.filter((p) => names.includes(p.cause)).length;
  const bestSingle = mostWithin(
    learned.strict.lines.map((l) => ({ ...l, asked: learned.asked, missed: 0 })),
    goal.bound.first.wrong,
  );
  const atEachTarget = (holds: (t: (typeof learned.strict.targets)[number]) => boolean): boolean =>
    learned.strict.targets.every(holds);

  const lookupMs = time.lookup.mean.median;
  const different = causes.pairs.filter((p) => p.cause !== "labels").length;
  const dollarLine = bestLine(results.lines, { ...START_COSTS, wrong: 1 });
  const dollarSaved = savings(dollarLine, { ...START_COSTS, wrong: 1 }, lookupMs);
  const ms = (value: number): string => value.toFixed(1);

  const claims: [string, boolean][] = [
    ["right and wrong matches overlap", lowestRight < highestWrong - 0.2],
    ["every second need is stored", storedNeeds === Math.ceil(needs / 2)],
    [
      "most wrong answers go to needs the cache has never answered",
      results.wrongOnNew > at.wrong / 2,
    ],
    ["exact words hardly help", exact.hits > 1 && exact.hits < asked / 100 && exact.wrong === 0],
    ["meaning catches far more than exact words", at.hits > 20 * exact.hits],
    [
      "the browser's build answers fewer from the cache at the starting line",
      browserAt.hits < at.hits,
    ],
    [
      "the day-book shows all four outcomes at the starting line",
      new Set(dayBookRows(results.dayBook, line).match(/data-verdict="\w+"/g)).size === 4,
    ],
    ["the told line held its target on the second half", reportWrong(told.line) <= told.target],
    ["the strictest line did not", reportWrong(strict.line) > strict.target],
    [
      "more room never answers fewer questions",
      sizes.every((s, i) => i === 0 || everyLine((at) => s.hits[at]! >= sizes[i - 1]!.hits[at]!)),
    ],
    [
      "an age limit never beats the size limit of the same number",
      ages.every(
        (age, i) =>
          age.limit === sizes[i]!.limit && everyLine((at) => age.hits[at]! <= sizes[i]!.hits[at]!),
      ),
    ],
    [
      "the least recently used answer is the better one to drop",
      sizes.every((s, i) => s.limit === null || s.hits[atStart]! > start.oldestFirst[i]!),
    ],
    ["the replay starts where the page does", start.line === line],
    ["the replay has thirteen blocks", replay.arrivals / replay.block === 13],
    ["the learned lines held every target", atEachTarget((t) => t.bound.held === halvings)],
    [
      "one line held its targets about half of the time",
      atEachTarget((t) => t.single.held > 0.4 * halvings && t.single.held < 0.6 * halvings),
    ],
    [
      "a stricter single line is nearly as safe as the learned ones and answers more",
      atEachTarget((t) => t.stricter.held >= 0.9 * halvings && t.stricter.hits > t.bound.hits) &&
        goal.bound.first.hits < bestSingle,
    ],
    [
      "the wrong answers at the starting line are sorted, most of them to the labels",
      causes.line === line &&
        causes.pairs.length === at.wrong &&
        caused("labels") > at.wrong / 2 &&
        caused("direction", "need") > 1,
    ],
    [
      "what is left at a dollar is about half a cent, and the waiting grows",
      Math.abs(dollarSaved.net - 0.005) < 0.001 && dollarSaved.seconds < 0,
    ],
    [
      "one question in three is answered at the starting line",
      Math.round((30 * at.hits) / asked) === 10,
    ],
    ["a lookup was timed on a rented machine", time.run !== null && time.threshold === line],
    [
      "at a dollar for a mistake, only the exact words pay",
      dollarLine.threshold === 1 && dollarLine.hits === exact.hits,
    ],
    [
      "the page starts with a second and five cents",
      START_COSTS.seconds === 1 && START_COSTS.wrong === 0.05,
    ],
    ["the target is no guarantee", told.held < 0.9 * draws && told.high > 2 * told.target],
  ];
  const broken = claims.filter(([, holds]) => !holds).map(([claim]) => claim);
  if (broken.length > 0)
    throw new Error(`The page says this, and the results no longer do: ${broken.join("; ")}`);

  const lookup = exampleLookup(results);
  return {
    line: line.toFixed(2),
    asked: count(asked),
    stored: count(stored),
    unanswerable: count(asked - answerable),
    exact: String(exact.hits),
    hits: count(at.hits),
    "browser-hits": count(browserAt.hits),
    "hit-share": percent(at.hits, asked),
    "wrong-share": percent(at.wrong, at.hits),
    data: results.data.name,
    megabytes: String(modelMegabytes),
    "day-book": dayBookRows(results.dayBook, line),
    "example-asked": escapeHtml(results.example.asked),
    "example-exact": exactText(false),
    "example-nearest": nearestRows(lookup),
    "example-line": lineHtml(lookup, line),
    profile: profileSvg(results),
    axis: profileAxis(line),
    "rows-over": String(rowsOver(line)),
    "longest-bar": String(longestBar(results)),
    needs: String(needs),
    "stored-needs": String(storedNeeds),
    wrong: count(at.wrong),
    "wrong-on-new": count(results.wrongOnNew),
    over: overText(at),
    under: underText(at),
    table: tableRows(results),
    target: `${100 * told.target}%`,
    chosen: told.line.toFixed(2),
    "report-wrong": percent(reportWrong(told.line), 1),
    "tuning-asked": count(tuning.asked),
    "report-asked": count(report.asked),
    "strict-target": `${100 * strict.target}%`,
    "strict-wrong": percent(reportWrong(strict.line), 1),
    draws: count(draws),
    held: count(told.held),
    median: percent(told.median, 1),
    high: percent(told.high, 1),
    curve: curveSvg(results),
    "curve-axis": curveAxis(),
    "curve-text": curveText(results, line),
    "tuning-mark": curveMark(tuning, line),
    "report-mark": curveMark(report, line),
    "pick-buttons": pickButtons(results),
    "pick-rows": pickRows(results),
    "cause-labels": count(caused("labels")),
    "cause-detail": count(caused("detail")),
    "cause-other": count(caused("direction", "need")),
    "learned-asked": count(learned.asked),
    "learned-target": `${100 * goal.target}%`,
    "learned-axis": learnedAxis(),
    "learned-plot": learnedPlot(learned),
    "learned-rows": learnedRows(learned),
    halvings: count(halvings),
    "first-hits": percent(goal.bound.first.hits, learned.asked),
    "first-wrong": percent(goal.bound.first.wrong, learned.asked),
    "first-rival": percent(bestSingle, learned.asked),
    "stricter-held": count(goal.stricter.held),
    "stricter-hits": percent(goal.stricter.hits, 1),
    "stricter-wrong": percent(goal.stricter.wrong, 1),
    "bound-wrong": percent(goal.bound.wrong, 1),
    "bound-hits": percent(goal.bound.hits, 1),
    compared: percent(goal.bound.compared, 1),
    lessons: count(Math.round((goal.bound.compared * learned.asked) / goal.bound.kept)),
    "lookup-p50": ms(time.lookup.p50.median),
    "lookup-mean": ms(lookupMs),
    "lookup-p99": ms(time.lookup.p99.median),
    cores: String(time.machine.cores),
    "break-even": ms(breakEvenMs(at, lookupMs)),
    "start-calls": START_COSTS.calls.toFixed(2),
    "start-seconds": String(START_COSTS.seconds),
    "start-wrong": String(START_COSTS.wrong),
    "start-model": START_MODEL,
    "prompt-tokens": count(CALL_SIZE.prompt),
    "answer-tokens": count(CALL_SIZE.answer),
    "prices-read": new Date(PRICE_TABLE.readOn).toLocaleDateString("en-GB", {
      dateStyle: "long",
      timeZone: "UTC",
    }),
    "worth-text": worthText(results, line, START_COSTS, lookupMs),
    "worth-best": worthBest(results, START_COSTS).text,
    "worth-line": worthBest(results, START_COSTS).line!.toFixed(2),
    "worth-rows": worthRows(results, START_COSTS, lookupMs),
    "for-each-wrong": (at.hits / at.wrong).toFixed(1),
    "most-for-a-wrong": money(mostForAWrong(at, START_COSTS.calls)!, 3),
    "dollar-line": dollarLine.threshold.toFixed(2),
    different: count(different),
    "for-each-different": count(Math.floor(at.hits / different)),
    arrivals: count(replay.arrivals),
    strips: strips(replay, line),
    "replay-rows": replayRows(replay, line),
    "hits-thousand": count(hitsOf(1000)),
    "hits-all": count(hitsOf(null)),
    "held-all": count(replay.arrivals - hitsOf(null)),
    "kept-three-thousand": percent(hitsOf(3000), hitsOf(null)),
    "oldest-thousand": count(start.oldestFirst[sizeOf(1000)]!),
  };
}

/** Replaces every {{name}} in the page. A slot with no value fails the build. */
export function fillSlots(html: string, slots: Record<string, string>): string {
  return html.replace(/\{\{([a-z0-9-]+)\}\}/g, (_, name: string) => {
    const value = slots[name];
    if (value === undefined) throw new Error(`the page has a slot with no value: ${name}`);
    return value;
  });
}
