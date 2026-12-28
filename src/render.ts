import { tally, type Tally } from "./core/outcomes.ts";
import type { Pair, Results } from "./results.ts";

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

export function lineTally(results: Results, line: number): Tally {
  const found = results.lines.find((t) => Math.abs(t.threshold - line) < 0.001);
  if (!found) throw new Error(`no measurement at ${line}`);
  return found;
}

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

export const overText = ({ hits, wrong }: Tally): string =>
  `Over your line: ${plural(hits - wrong, "right answer", "right answers")} and ${plural(wrong, "wrong one", "wrong ones")}.`;
export const underText = ({ asked, hits, missed }: Tally): string =>
  `Under your line: ${plural(missed, "right answer", "right answers")} never given, and ${plural(asked - hits - missed, "wrong one", "wrong ones")} stopped.`;

export const TABLE_LINES = [0.95, 0.9, 0.85, 0.8, 0.7] as const;

export function tableRows(results: Results): string {
  return TABLE_LINES.map((line) => {
    const { asked, hits, wrong, missed } = lineTally(results, line);
    return `<tr><th scope="row">${line.toFixed(2)}</th><td>${count(hits)}<span>${percent(hits, asked)}</span></td><td>${count(wrong)}<span>${percent(wrong, hits)}</span></td><td>${count(missed)}</td></tr>`;
  }).join("\n");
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
