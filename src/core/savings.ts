import type { Tally } from "./outcomes.ts";

/**
 * Standard rates in dollars for a million tokens, copied by hand. Rates for cached input, long
 * prompts and faster tiers are left out.
 */
export const PRICE_TABLE = {
  source: "https://developers.openai.com/api/docs/pricing",
  readOn: "2027-01-02",
  models: {
    "gpt-6.3-astra": { input: 8, output: 40 },
    "gpt-6.2-sol": { input: 2, output: 10 },
    "gpt-6.1-terra": { input: 1, output: 5 },
    "gpt-6-luna": { input: 0.1, output: 0.5 },
  },
} as const;
export type Model = keyof typeof PRICE_TABLE.models;

/**
 * The size of one call, in tokens: instructions with a question, and a short answer. It is a choice
 * and not a measurement, since the dataset holds no answers.
 */
export const CALL_SIZE = { prompt: 600, answer: 200 } as const;

/** What a thousand calls of that size cost, in dollars. */
export function thousandCalls(model: Model): number {
  const { input, output } = PRICE_TABLE.models[model];
  return (CALL_SIZE.prompt * input + CALL_SIZE.answer * output) / 1000;
}

/** What the reader says a call and a mistake are worth. */
export interface Costs {
  /** A thousand calls to the model, in dollars. */
  calls: number;
  /** One call, in seconds. */
  seconds: number;
  /** One wrong answer, in dollars. */
  wrong: number;
}

/**
 * What the page starts with: the second model of the table, and a round second and a round five
 * cents that nobody measured.
 */
export const START_MODEL: Model = "gpt-6.2-sol";
export const START_COSTS: Costs = { calls: thousandCalls(START_MODEL), seconds: 1, wrong: 0.05 };

/** What a cache saves for every thousand questions asked. */
export interface Savings {
  /** Dollars not spent on calls. */
  calls: number;
  /** Dollars lost to wrong answers. */
  wrong: number;
  /** What is left. Below 0 the cache costs more than it saves. */
  net: number;
  /** Seconds of waiting saved, after the time of the lookups, which every question needs. */
  seconds: number;
}

export function savings(
  { asked, hits, wrong }: Pick<Tally, "asked" | "hits" | "wrong">,
  costs: Costs,
  lookupMs: number,
): Savings {
  const calls = (hits / asked) * costs.calls;
  const lost = ((1000 * wrong) / asked) * costs.wrong;
  return {
    calls,
    wrong: lost,
    net: calls - lost,
    seconds: ((1000 * hits) / asked) * costs.seconds - lookupMs,
  };
}

/** The most one wrong answer may cost before the cache loses money, in dollars. Null when no answer was wrong. */
export const mostForAWrong = ({ hits, wrong }: Pick<Tally, "hits" | "wrong">, calls: number) =>
  wrong === 0 ? null : ((hits / wrong) * calls) / 1000;

/** How long a call has to take before the cache saves time, in milliseconds. */
export const breakEvenMs = ({ asked, hits }: Pick<Tally, "asked" | "hits">, lookupMs: number) =>
  (lookupMs * asked) / hits;

/** The line that leaves the most money, the higher one when two leave the same. */
export function bestLine(lines: readonly Tally[], costs: Costs): Tally {
  return lines
    .toSorted((a, b) => b.threshold - a.threshold)
    .reduce((best, line) =>
      savings(line, costs, 0).net > savings(best, costs, 0).net + 1e-9 ? line : best,
    );
}
