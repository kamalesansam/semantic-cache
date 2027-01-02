import { tally, type Tally } from "./core/outcomes.ts";
import { wrongShare } from "./core/choose.ts";
import { bestLine, mostForAWrong, savings, type Costs } from "./core/savings.ts";
import type { LearnedResults, Method } from "./learned-results.ts";
import type { Kept, ReplayResults } from "./replay-results.ts";
import type { Half, Pair, Results } from "./results.ts";

/**
 * Everything the line changes, as text and HTML. The build writes the page with these functions
 * and the page calls them again when the visitor moves the line, so the two cannot disagree.
 */

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

export const count = (n: number): string => n.toLocaleString("en-US");
export const percent = (part: number, whole: number): string =>
  `${(whole === 0 ? 0 : (100 * part) / whole).toFixed(1)}%`;
/** Two decimals, rounded down, so a question under the line never reads as if it were on it. */
export const likeness = (similarity: number): string =>
  (Math.floor(similarity * 100 + 1e-6) / 100).toFixed(2);
/** A label as words: card_arrival becomes "card arrival". */
export const needText = (need: string): string => need.replaceAll("_", " ").toLowerCase();

const quoted = (text: string): string => `<span data-quoted>${escapeHtml(text)}</span>`;

export function tallyAt(lines: readonly Tally[], line: number): Tally {
  const found = lines.find((t) => Math.abs(t.threshold - line) < 0.001);
  if (!found) throw new Error(`no measurement at ${line}`);
  return found;
}
export const lineTally = (results: Results, line: number): Tally => tallyAt(results.lines, line);

export type Verdict = "right" | "wrong" | "model" | "needless";

export const VERDICTS: Record<Verdict, string> = {
  right: "Reused, and right",
  wrong: "Reused, and wrong",
  model: "Sent to the model",
  needless: "Sent, but the match was right",
};

export function verdict(similarity: number, same: boolean, line: number): Verdict {
  const { hits, wrong, missed } = tally([{ stored: 0, similarity, same }], line);
  if (hits > 0) return wrong > 0 ? "wrong" : "right";
  return missed > 0 ? "needless" : "model";
}

/** The ditto mark, two slanted strokes, with a stroke through it when the reused answer is wrong. */
const MARK = `<svg class="ditto" viewBox="0 0 28 24" width="28" height="24" aria-hidden="true"><path class="ditto-strokes" d="M11 5 8 17M19 5l-3 12"/><path class="ditto-struck" d="M3 11H25"/></svg>`;

export function dayBookRows(rows: readonly Pair[], line: number): string {
  const items = rows.map((row) => {
    const same = row.askedNeed === row.storedNeed;
    const kind = verdict(row.similarity, same, line);
    return `<li class="entry" data-verdict="${kind}" data-likeness="${row.similarity}" data-same="${same}">
      ${MARK}
      <div class="entry-text"><p class="entry-asked">${quoted(row.asked)}</p><p class="entry-stored">Stored: ${quoted(row.stored)}</p></div>
      <p class="entry-likeness num"><span class="visually-hidden">Likeness </span>${likeness(row.similarity)}</p>
      <p class="entry-verdict">${VERDICTS[kind]}</p>
    </li>`;
  });
  items.splice(
    ruledAt(
      rows.map((r) => r.similarity),
      line,
    ),
    0,
    `<li class="ruled"><span>Your line, <span class="num" data-line>${line.toFixed(2)}</span></span></li>`,
  );
  return items.join("\n");
}

/** How many rows, most alike first, lie over the line. */
export const ruledAt = (similarities: readonly number[], line: number): number =>
  similarities.filter((s) => s >= line).length;

/**
 * Solid and hollow bars as two paths: one unit across is one question, one unit down is a hundredth
 * of likeness. The drawing is shown twice, cut at the line, so that the line lies in a gap between
 * two rows and covers neither.
 */
export function profileSvg({ profile }: Results): string {
  const bar = (x: number, row: number, width: number): string =>
    width === 0 ? "" : `M${x} ${row + 0.15}h${width}v.7h${-width}z`;
  const right = profile.map((p, row) => bar(0, row, p.right)).join("");
  const wrong = profile.map((p, row) => bar(p.right, row, p.wrong)).join("");
  const svg = (part: string, inner: string): string =>
    `<svg class="profile-bars ${part}" viewBox="0 0 ${longestBar({ profile })} ${profile.length}" preserveAspectRatio="none" aria-hidden="true">${inner}</svg>`;
  return (
    svg(
      "bars-over",
      `<g id="bars"><path class="bar-right" d="${right}"/><path class="bar-wrong" d="${wrong}"/></g>`,
    ) + svg("bars-under", `<use href="#bars"/>`)
  );
}

export const longestBar = ({ profile }: Pick<Results, "profile">): number =>
  Math.max(...profile.map((p) => p.right + p.wrong));

/** How many rows of the profile lie over a likeness. */
export const rowsOver = (likeness: number): number => Math.round((1 - likeness) * 100);

/** The labels down the axis. Those under the line move down with the bars. */
export function profileAxis(line: number): string {
  return [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4]
    .map((at) => {
      const side = Math.sign(rowsOver(at) - rowsOver(line));
      return `<span style="--row:${rowsOver(at)};--shift:${(side + 1) / 2}">${at.toFixed(2)}</span>`;
    })
    .join("");
}

const plural = (n: number, one: string, many: string): string =>
  `${count(n)} ${n === 1 ? one : many}`;

/** At 1.00 only the same words count, and the drawing has no row above 0.99 to show them in. */
export const overText = ({ threshold, hits, wrong }: Tally): string =>
  threshold === 1 && wrong === 0
    ? `Over your line: ${plural(hits, "right answer", "right answers")}, all in the same words. The top row counts them.`
    : `Over your line: ${plural(hits - wrong, "right answer", "right answers")} and ${plural(wrong, "wrong one", "wrong ones")}.`;
export const underText = ({ asked, hits, missed }: Tally): string =>
  `Under your line: ${plural(missed, "right answer", "right answers")} never given, and ${plural(asked - hits - missed, "wrong one", "wrong ones")} stopped.`;

export const TABLE_LINES = [0.95, 0.9, 0.85, 0.8, 0.7] as const;

export function tableRows(results: Results): string {
  return TABLE_LINES.map((line) => {
    const { asked, hits, wrong, missed } = lineTally(results, line);
    return `<tr><th scope="row">${line.toFixed(2)}</th><td>${count(hits)}<span>${percent(hits, asked)}</span></td><td>${count(wrong)}<span>${percent(wrong, hits)}</span></td><td>${count(missed)}</td></tr>`;
  }).join("\n");
}

/** The drawing of the choice stops here: over half of the answers wrong is past any use. */
const CURVE_TOP = 0.55;

/** Where a half stands on the drawing at a line, in percent from the left and from the top. */
export function curvePoint(half: Half, line: number): { x: number; y: number } {
  const at = tallyAt(half.lines, line);
  return { x: (100 * at.hits) / at.asked, y: 100 * (1 - wrongShare(at) / CURVE_TOP) };
}

/** Answers given against the share of them that is wrong, from a line of 1.00 to 0.50, one stroke for each half. */
export function curveSvg({ choice }: Results): string {
  const path = (half: Half): string =>
    half.lines
      .map(({ threshold }) => curvePoint(half, threshold))
      .map(({ x, y }, i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`)
      .join("");
  return `<svg class="curve-strokes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="stroke-tuning" d="${path(choice.tuning)}"/><path class="stroke-report" d="${path(choice.report)}"/></svg>`;
}

/** The scale up the side of the drawing. */
export const curveAxis = (): string =>
  [0.4, 0.2, 0]
    .map(
      (share) =>
        `<span style="top:${(100 * (1 - share / CURVE_TOP)).toFixed(2)}%">${100 * share}%</span>`,
    )
    .join("");

export const curveMark = (half: Half, line: number): string => {
  const { x, y } = curvePoint(half, line);
  return `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`;
};

export function curveText({ choice }: Results, line: number): string {
  const [tuning, report] = [choice.tuning, choice.report].map((half) => {
    const { asked, hits, wrong } = tallyAt(half.lines, line);
    return [percent(hits, asked), percent(wrong, hits)];
  }) as [string[], string[]];
  return `The squares mark your line, ${line.toFixed(2)}. The first half got ${tuning[0]} answered and ${tuning[1]} of those wrong. The second half got ${report[0]} and ${report[1]}.`;
}

export const pickButtons = ({ choice }: Results): string =>
  choice.picks
    .map(
      ({ line }) =>
        `<button class="textbtn num" type="button" data-move="${line}" disabled>Move to ${line.toFixed(2)}</button>`,
    )
    .join("\n");

export function pickRows({ choice }: Results): string {
  const cell = (half: Half, line: number): string => {
    const { hits, wrong } = tallyAt(half.lines, line);
    return `<td>${percent(wrong, hits)}<span>${count(wrong)} of ${count(hits)}</span></td>`;
  };
  return choice.picks
    .map(
      ({ target, line }) =>
        `<tr><th scope="row">${100 * target}%</th><td>${line.toFixed(2)}</td>${cell(choice.tuning, line)}${cell(choice.report, line)}</tr>`,
    )
    .join("\n");
}

/** The drawing of the learned lines stops at the highest target. */
const LEARNED_TOP = 0.1;
const learnedPoint = (
  { hits, wrong }: { hits: number; wrong: number },
  asked: number,
): [x: string, y: string] => [
  ((100 * hits) / asked).toFixed(2),
  (100 * (1 - wrong / asked / LEARNED_TOP)).toFixed(2),
];

export const learnedAxis = (): string =>
  [0.1, 0.05, 0]
    .map((share) => `<span style="top:${100 * (1 - share / LEARNED_TOP)}%">${100 * share}%</span>`)
    .join("");

/** Every single line as one stroke, and the learned lines as a square for each target, its name over it. */
export function learnedPlot({ strict, asked }: LearnedResults): string {
  const path = strict.lines
    .filter(({ wrong }) => wrong / asked <= LEARNED_TOP)
    .map((line, i) => `${i === 0 ? "M" : "L"}${learnedPoint(line, asked).join(" ")}`)
    .join("");
  const squares = strict.targets.map(({ target, bound }) => {
    const [x, y] = learnedPoint(bound.first, asked);
    return `<span class="curve-mark mark-tuning" style="left:${x}%;top:${y}%"><span class="mark-name num">${100 * target}%</span></span>`;
  });
  return `<svg class="curve-strokes" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="stroke-report" d="${path}"/></svg>${squares.join("")}`;
}

export function learnedRows({ strict }: LearnedResults): string {
  const cell = ({ held, hits }: Method): string =>
    `<td>${held}<span>${percent(hits, 1)}</span></td>`;
  return strict.targets
    .map(
      ({ target, single, stricter, bound }) =>
        `<tr><th scope="row">${100 * target}%</th>${cell(single)}${cell(stricter)}${cell(bound)}</tr>`,
    )
    .join("\n");
}

const lineAt = ({ lines }: ReplayResults, line: number): number => {
  const at = lines.findIndex((l) => Math.abs(l - line) < 0.001);
  if (at < 0) throw new Error(`the replay has no line at ${line}`);
  return at;
};

/** Every place in the replay's section that answers to the line, by its key, so the build and the page fill them alike. */
export function replayFigures(replay: ReplayResults, line: number): Record<string, string> {
  const at = lineAt(replay, line);
  const share = (kept: Kept): string => percent(kept.hits[at]!, replay.arrivals);
  const wrong = (kept: Kept): string => `${percent(kept.wrong[at]!, kept.hits[at]!)} wrong`;
  const figures: Record<string, string> = {};
  for (const [i, size] of replay.sizes.entries()) {
    figures[`size-${i}`] = share(size);
    figures[`size-wrong-${i}`] = wrong(size);
    // The last row has no limit of either kind.
    const age = replay.ages[i] ?? size;
    figures[`age-${i}`] = share(age);
    figures[`age-wrong-${i}`] = wrong(age);
  }
  return figures;
}

/** One solid bar for each block of arrivals: a block is one unit wide, and all of its questions are one unit tall. */
export function stripPath(replay: ReplayResults, size: number, line: number): string {
  return replay.sizes[size]!.blocks[lineAt(replay, line)]!.map((hits, i) => {
    const height = hits / replay.block;
    return height === 0 ? "" : `M${i + 0.1} 1h.8v${-height}h-.8z`;
  }).join("");
}

const limitName = (limit: number | null): string => (limit === null ? "None" : count(limit));

export function strips(replay: ReplayResults, line: number): string {
  const figures = replayFigures(replay, line);
  return replay.sizes
    .map(
      ({ limit }, i) =>
        `<li class="strip"><span class="strip-name">${limit === null ? "No limit" : `Room for ${count(limit)}`}</span><svg class="strip-bars" viewBox="0 0 ${replay.arrivals / replay.block} 1" preserveAspectRatio="none" aria-hidden="true"><path data-strip="${i}" d="${stripPath(replay, i, line)}"/></svg><span class="strip-total num" data-replay="size-${i}">${figures[`size-${i}`]}</span></li>`,
    )
    .join("\n");
}

export function replayRows(replay: ReplayResults, line: number): string {
  const figures = replayFigures(replay, line);
  const cell = (kind: string, i: number): string =>
    `<td><b data-replay="${kind}-${i}">${figures[`${kind}-${i}`]}</b><span data-replay="${kind}-wrong-${i}">${figures[`${kind}-wrong-${i}`]}</span></td>`;
  return replay.sizes
    .map(
      ({ limit }, i) =>
        `<tr><th scope="row">${limitName(limit)}</th>${cell("size", i)}${cell("age", i)}</tr>`,
    )
    .join("\n");
}

/** Dollars, with a true minus sign. Cents are left out from a thousand up, where they say nothing. */
export function money(dollars: number, places = 2): string {
  const size = Math.abs(dollars);
  const text =
    size >= 1000 ? count(Math.round(size)) : size.toFixed(size >= 1 ? Math.min(places, 2) : places);
  return `${dollars < 0 && Number(text.replaceAll(",", "")) > 0 ? "\u2212" : ""}$${text}`;
}

/** A length of time, short enough for a cell of the table: seconds are left out from ten minutes up, and minutes from ten hours up. */
export function duration(seconds: number): string {
  const size = Math.abs(seconds);
  if (size < 9.95) return `${size.toFixed(1)} s`;
  const whole = Math.round(size);
  if (whole < 60) return `${whole} s`;
  if (whole < 600) return `${Math.floor(whole / 60)} min ${whole % 60} s`;
  const minutes = Math.round(size / 60);
  if (minutes < 60) return `${minutes} min`;
  return minutes < 600
    ? `${Math.floor(minutes / 60)} h ${minutes % 60} min`
    : `${Math.round(size / 3600)} h`;
}

/** What a thousand questions save at the line, and what their wrong answers take back. */
export function worthText(results: Results, line: number, costs: Costs, lookupMs: number): string {
  const at = lineTally(results, line);
  const saved = savings(at, costs, lookupMs);
  const waiting = `${duration(saved.seconds)} of waiting`;
  const lost =
    at.wrong === 0
      ? "None of the answers is wrong, which"
      : `The ${((1000 * at.wrong) / at.asked).toFixed(1)} wrong answers among them cost ${money(saved.wrong)}, which`;
  const left =
    Math.abs(saved.net) < 0.005
      ? "leaves nothing"
      : saved.net > 0
        ? `leaves ${money(saved.net)}`
        : `leaves a loss of ${money(-saved.net)}`;
  return `At your line, ${line.toFixed(2)}, every 1,000 questions save ${money(saved.calls)} of calls ${saved.seconds < 0 ? `and add ${waiting}` : `and ${waiting}`}. ${lost} ${left}.`;
}

/** The line that leaves the most money at these prices, or null when none leaves any. */
export function worthBest(results: Results, costs: Costs): { line: number | null; text: string } {
  const best = bestLine(results.lines, costs);
  const { net } = savings(best, costs, 0);
  if (net < 0.005) return { line: null, text: "At these prices, no line leaves a cent." };
  const line = best.threshold;
  return {
    line,
    text: `The line that leaves the most here is ${line.toFixed(2)}, with ${money(net)}.`,
  };
}

/** Every cell of the table of savings, by its key, so the build and the page fill them alike. */
export function worthFigures(
  results: Results,
  costs: Costs,
  lookupMs: number,
): Record<string, string> {
  const figures: Record<string, string> = {};
  for (const line of TABLE_LINES) {
    const at = lineTally(results, line);
    const saved = savings(at, costs, lookupMs);
    figures[`calls-${line}`] = money(saved.calls);
    figures[`time-${line}`] = `${saved.seconds < 0 ? "\u2212" : ""}${duration(saved.seconds)}`;
    figures[`net-${line}`] = money(saved.net);
    figures[`most-${line}`] = money(mostForAWrong(at, costs.calls) ?? 0, 3);
  }
  return figures;
}

export function worthRows(results: Results, costs: Costs, lookupMs: number): string {
  const figures = worthFigures(results, costs, lookupMs);
  const cell = (kind: string, line: number, tag = "b"): string =>
    `<${tag} data-worth="${kind}-${line}">${figures[`${kind}-${line}`]}</${tag}>`;
  return TABLE_LINES.map(
    (line) =>
      `<tr><th scope="row">${line.toFixed(2)}</th><td>${cell("calls", line)}${cell("time", line, "span")}</td><td>${cell("net", line)}</td><td>${cell("most", line)}</td></tr>`,
  ).join("\n");
}

export interface Lookup {
  /** The question is stored in these very words. */
  exact: boolean;
  nearest: { stored: string; need: string; similarity: number }[];
  /** What the customer needed. Null for a question the visitor typed, since nobody labelled it. */
  need: string | null;
}

export const exactText = (exact: boolean): string =>
  exact
    ? "Somebody has asked it in these words, so the stored answer is the right one to give. Nothing else needs to run."
    : "Nobody has asked it in these words.";

export function nearestRows({ nearest }: Lookup): string {
  return nearest
    .map(
      (n) =>
        `<li><span class="nearest-text">${quoted(n.stored)}</span><span class="num"><span class="visually-hidden">Likeness </span>${likeness(n.similarity)}</span></li>`,
    )
    .join("\n");
}

/** What the cache does with the question, and for a labelled question whether that is right. */
export function lineHtml({ nearest: [best], need, exact }: Lookup, line: number): string {
  if (!best) return "";
  const over = exact || best.similarity >= line;
  const shown = likeness(best.similarity);
  const place = !over ? "under" : shown === line.toFixed(2) ? "on" : "over";
  const at = `<span class="num">${shown}</span> is ${place} your line of <span class="num">${line.toFixed(2)}</span>`;
  const then = exact
    ? "The words are the same, so the cache gives the stored answer."
    : over
      ? `${at}, so the cache gives the stored answer.`
      : `${at}, so the question goes to the model.`;
  if (need === null) return then;
  const labels =
    need === best.need
      ? "The dataset gives both questions the same label, so the stored answer counts as right."
      : `The dataset gives them different labels, ${quoted(needText(need))} and ${quoted(needText(best.need))}, so the stored answer counts as wrong.`;
  return `${then} ${labels}`;
}
