import replay from "../results/replay.json" with { type: "json" };
import results from "../results/results.json" with { type: "json" };
import time from "../results/time.json" with { type: "json" };
import type { Embed } from "./core/cache.ts";
import { Entry, parseEntry } from "./core/entry.ts";
import { exactKey } from "./core/normalize.ts";
import { keep } from "./core/outcomes.ts";
import { START_COSTS, type Costs } from "./core/savings.ts";
import type { VectorIndex } from "./core/vector-index.ts";
import type { PageData } from "./page-data.ts";
import {
  count,
  curveMark,
  curveText,
  exactText,
  lineHtml,
  lineTally,
  nearestRows,
  overText,
  percent,
  profileAxis,
  replayFigures,
  rowsOver,
  ruledAt,
  stripPath,
  underText,
  verdict,
  worthBest,
  worthFigures,
  worthText,
  VERDICTS,
  type Lookup,
} from "./render.ts";
import { exampleLookup } from "./site.ts";

const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`no element #${id}`);
  return el as T;
};

const slider = byId<HTMLInputElement>("line");
const dayBook = byId("day-book");
const field = byId<HTMLInputElement>("question");
const loadButton = byId<HTMLButtonElement>("load");
const status = byId("status");

let line = results.startLine;
let shown: Lookup | null = exampleLookup(results);
const costs: Costs = { ...START_COSTS };

/** What the cache is worth at the line, for the prices in the three fields. */
function drawWorth(): void {
  byId("worth-text").textContent = worthText(results, line, costs, time.lookup.mean.median);
  const best = worthBest(results, costs);
  byId("worth-best").textContent = best.text;
  const button = byId<HTMLButtonElement>("worth-move");
  button.disabled = best.line === null;
  if (best.line !== null) {
    button.dataset["move"] = String(best.line);
    button.textContent = `Move to ${best.line.toFixed(2)}`;
  }
  const figures = worthFigures(results, costs, time.lookup.mean.median);
  for (const el of document.querySelectorAll<HTMLElement>("[data-worth]"))
    el.textContent = figures[el.dataset["worth"]!]!;
}

// The line

function drawLine(): void {
  const at = lineTally(results, line);
  const text = line.toFixed(2);
  for (const el of document.querySelectorAll("[data-line]")) el.textContent = text;
  slider.setAttribute("aria-valuetext", text);
  byId("hit-share").textContent = percent(at.hits, at.asked);
  byId("wrong-share").textContent = percent(at.wrong, at.hits);
  byId("over").textContent = overText(at);
  byId("under").textContent = underText(at);
  byId("profile-plot").style.setProperty("--over", String(rowsOver(line)));
  byId("profile-axis").innerHTML = profileAxis(line);
  const { tuning, report } = results.choice;
  byId("tuning-mark").style.cssText = curveMark(tuning, line);
  byId("report-mark").style.cssText = curveMark(report, line);
  byId("curve-text").textContent = curveText(results, line);
  const figures = replayFigures(replay, line);
  for (const el of document.querySelectorAll<HTMLElement>("[data-replay]"))
    el.textContent = figures[el.dataset["replay"]!]!;
  for (const [i, bars] of document.querySelectorAll("[data-strip]").entries())
    bars.setAttribute("d", stripPath(replay, i, line));

  drawWorth();

  const rows = [...dayBook.querySelectorAll<HTMLElement>(".entry")];
  const similarities = rows.map((row) => Number(row.dataset["likeness"]));
  for (const [i, row] of rows.entries()) {
    const kind = verdict(similarities[i]!, row.dataset["same"] === "true", line);
    row.dataset["verdict"] = kind;
    row.querySelector(".entry-verdict")!.textContent = VERDICTS[kind];
  }
  dayBook.insertBefore(dayBook.querySelector(".ruled")!, rows[ruledAt(similarities, line)] ?? null);
  if (shown) byId("step-line").innerHTML = lineHtml(shown, line);
}

slider.disabled = false;
slider.value = String(Math.round(line * 100));
slider.addEventListener("input", () => {
  line = Number(slider.value) / 100;
  drawLine();
});

for (const button of byId("picks").querySelectorAll("button")) button.disabled = false;
for (const button of document.querySelectorAll<HTMLElement>("[data-move]")) {
  button.addEventListener("click", () => {
    line = Number(button.dataset["move"]);
    slider.value = String(Math.round(line * 100));
    drawLine();
  });
}

// What the reader says a call and a mistake are worth

for (const input of document.querySelectorAll<HTMLInputElement>("[data-cost]")) {
  const cost = input.dataset["cost"] as keyof Costs;
  const error = byId(`${input.id}-error`);
  const most = Number(input.dataset["most"]);
  const entry = new Entry(costs[cost], most);
  const complain = (wrong: boolean): void => {
    input.setAttribute("aria-invalid", String(wrong));
    error.textContent = wrong ? `Needs a number from 0 to ${count(most)}.` : "";
  };
  input.readOnly = false;
  // A browser can bring back what was typed before a reload.
  input.value = input.defaultValue;
  input.addEventListener("input", () => {
    if (parseEntry(input.value, most) !== null) complain(false);
    costs[cost] = entry.typed(input.value);
    drawWorth();
  });
  // Not "change": it stays silent when a field is left with the text it was entered with.
  const finish = (): void => complain(!entry.finish(input.value));
  input.addEventListener("blur", finish);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") finish();
  });
}
drawWorth();

for (const [i, row] of [...dayBook.querySelectorAll<HTMLElement>(".entry")].entries())
  row.style.setProperty("--row", String(i));
dayBook.classList.add("written-in");

// The visitor's question

const calm = matchMedia("(prefers-reduced-motion: reduce)");

function show(question: string, lookup: Lookup): void {
  shown = lookup;
  byId("looked-up").textContent = question;
  byId("step-exact").textContent = exactText(lookup.exact);
  byId("step-nearest").innerHTML = nearestRows(lookup);
  byId("step-line").innerHTML = lineHtml(lookup, line);
  // On a phone the answer can lie under the rail. This moves the page only when it does.
  byId("answer").scrollIntoView({
    block: "nearest",
    behavior: calm.matches ? "instant" : "smooth",
  });
}

function showWaiting(question: string): void {
  shown = null;
  byId("looked-up").textContent = question;
  byId("step-exact").textContent = exactText(false);
  byId("step-nearest").innerHTML = "<li>Waits for the language model.</li><li></li><li></li>";
  byId("step-line").textContent = "Waits for the language model.";
}

function say(text: string, invalid = false): void {
  status.textContent = text;
  field.setAttribute("aria-invalid", String(invalid));
}

interface Data extends PageData {
  askedAt: Map<string, number>;
  storedAt: Map<string, number>;
}

let dataLoading: Promise<Data> | null = null;

/** The questions, downloaded the first time they are needed. A failed download can be tried again. */
function loadData(): Promise<Data> {
  dataLoading ??= fetch(`${import.meta.env.BASE_URL}data/questions.json`)
    .then(async (res): Promise<Data> => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as PageData;
      const positions = (rows: readonly (readonly [string, ...unknown[]])[]): Map<string, number> =>
        new Map(rows.map(([text], i) => [exactKey(text), i]));
      return { ...data, askedAt: positions(data.asked), storedAt: positions(data.stored) };
    })
    .catch((err: unknown) => {
      dataLoading = null;
      throw err;
    });
  return dataLoading;
}

const neighbour = (
  { stored, needs }: Data,
  id: number,
  similarity: number,
): Lookup["nearest"][number] => ({
  stored: stored[id]![0],
  need: needs[stored[id]![1]]!,
  similarity,
});

function testLookup(data: Data, i: number): Lookup {
  const [text, need, nearest] = data.asked[i]!;
  return {
    exact: data.storedAt.has(exactKey(text)),
    need: data.needs[need]!,
    nearest: nearest.map(([id, similarity]) => neighbour(data, id, similarity)),
  };
}

let matcher: { embed: Embed; index: VectorIndex } | null = null;
/** Counts lookups, so an answer that arrives late never replaces a newer one. */
let turn = 0;

async function lookUp(): Promise<void> {
  const question = field.value.trim();
  if (exactKey(question) === "") {
    say("Type a question first.", true);
    field.focus();
    return;
  }
  const mine = ++turn;
  say("");
  let data: Data;
  try {
    data = await loadData();
  } catch {
    if (mine === turn) say("The questions did not load. Check the connection and try again.");
    return;
  }
  if (mine !== turn) return;
  const tested = data.askedAt.get(exactKey(question));
  if (tested !== undefined) return show(question, testLookup(data, tested));
  const stored = data.storedAt.get(exactKey(question));
  if (stored !== undefined)
    return show(question, { exact: true, need: null, nearest: [neighbour(data, stored, 1)] });
  if (!matcher) {
    showWaiting(question);
    if (!loading)
      say("Nobody has asked it in these words. Load the language model to compare meanings.");
    return;
  }
  const nearest = matcher.index.nearest(await matcher.embed(question), 3);
  if (mine === turn)
    show(question, {
      exact: false,
      need: null,
      nearest: nearest.map(({ id, similarity }) => neighbour(data, id, keep(similarity))),
    });
}

byId("form").addEventListener("submit", (event) => {
  event.preventDefault();
  void lookUp();
});

byId("take").addEventListener("click", async () => {
  const mine = ++turn;
  say("");
  try {
    const data = await loadData();
    if (mine !== turn) return;
    const i = Math.floor(Math.random() * data.asked.length);
    const question = data.asked[i]![0];
    field.value = question;
    show(question, testLookup(data, i));
  } catch {
    if (mine === turn) say("The questions did not load. Check the connection and try again.");
  }
});

// The language model

let loading = false;
/** Counts attempts: files of a failed attempt can still be arriving, and must not report into the page. */
let attempt = 0;
const loadLabel = loadButton.textContent;

loadButton.addEventListener("click", async () => {
  if (loading || matcher) return;
  loading = true;
  const mine = ++attempt;
  say("");
  loadButton.textContent = "Loading, 0%";
  let slow: ReturnType<typeof setTimeout> | undefined;
  const watch = (): void => {
    clearTimeout(slow);
    if (status.textContent === SLOW) say("");
    slow = setTimeout(() => say(SLOW), 8000);
  };
  watch();
  try {
    const { loadMatcher } = await import("./ui/model.ts");
    let last = 0;
    matcher = await loadMatcher(
      results.model,
      `${import.meta.env.BASE_URL}data/stored.i8.bin`,
      results.stored,
      (share) => {
        const now = Math.floor(share * 100);
        if (now === last || mine !== attempt || !loading) return;
        last = now;
        loadButton.textContent = `Loading, ${now}%`;
        watch();
      },
    );
    // The button keeps its place and is gone, so focus goes back to the question.
    if (document.activeElement === loadButton) field.focus({ preventScroll: true });
    loadButton.disabled = true;
    say("The language model is loaded.");
    if (shown === null) void lookUp();
  } catch (err) {
    console.warn("the language model did not load", err);
    loadButton.textContent = loadLabel;
    say("The model did not load. Your question is still here. Try again.");
  } finally {
    clearTimeout(slow);
    loading = false;
  }
});

const SLOW = "Still loading. The connection is slow.";
