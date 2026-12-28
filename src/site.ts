import {
  count,
  dayBookRows,
  escapeHtml,
  exactText,
  longestBar,
  lineHtml,
  lineTally,
  nearestRows,
  overText,
  percent,
  profileAxis,
  profileSvg,
  rowsOver,
  tableRows,
  underText,
  type Lookup,
} from "./render.ts";
import type { Results } from "./results.ts";

export const exampleLookup = ({ example }: Results): Lookup => ({
  exact: false,
  nearest: example.nearest,
  need: example.need,
});

/**
 * Everything the build writes into index.html, so the first view needs no script. A claim the
 * copy makes in words is checked here, and the build fails if it stops being true.
 */
export function siteSlots(results: Results, modelMegabytes: number): Record<string, string> {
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
  };
}

/** Replaces every {{name}} in the page. A slot with no value fails the build. */
export function fillSlots(html: string, slots: Record<string, string>): string {
  return html.replace(/\{\{([a-z-]+)\}\}/g, (_, name: string) => {
    const value = slots[name];
    if (value === undefined) throw new Error(`the page has a slot with no value: ${name}`);
    return value;
  });
}
