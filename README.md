# semantic-cache

A cache for LLM calls that answers a new question with the stored answer to one that means the same, and measures how often that answer is wrong at every similarity threshold.

**Live demo:** https://kamalesansam.github.io/semantic-cache/

![The semantic-cache demo on a laptop screen: a day-book of questions with a line ruled between those the cache answers and those it sends to the model](docs/screenshot.png)

## Why

People ask the same thing in different words, and an app that hands each wording to a language model waits and pays every time. A cache keyed on the exact text hardly helps. A cache keyed on meaning helps a great deal, and it can also give a customer the answer to somebody else's question, quickly and with no sign that anything went wrong. Most of the choice between the two sits in one number, the similarity threshold. This project measures what that number does.

## What it does

- Looks up the exact words first, which needs no model. Only then does it embed the question and compare it with every stored one.
- Gives the stored answer when the nearest question is at or above the threshold, and otherwise calls the model and stores what it says.
- Never stores a failed call, and makes one call when the same question is asked twice at once.
- Keeps as many answers as you allow, for as long as you allow: the least recently used one makes room, and an answer past its time is never given.
- Counts hits, wrong answers and right answers missed on 3,080 labelled questions, at every threshold from 0.50 to 1.00.
- Replays 13,000 questions at a cache that starts empty, and counts what a smaller cache or a shorter life costs in hits.
- Learns a threshold for each stored question in a replay, and holds it against the single one.
- Works out what it saves in time and money at each threshold, and how dear a wrong answer may be before it saves nothing.
- Runs in the browser: move the threshold and the whole page answers to it, or load the model and ask a question of your own.

## Results

3,080 questions arrive at a cache that already holds 5,035. Both come from BANKING77, a public dataset of banking support questions, each labelled with the need behind it. The dataset holds no answers, so a stored answer counts as right when the two questions carry the same label.

| Threshold | Answered from the cache | Wrong, of those | Right answers not given |
| --- | --- | --- | --- |
| 0.95 | 499 (16.2%) | 20 (4.0%) | 996 |
| 0.90 | 1,017 (33.0%) | 70 (6.9%) | 528 |
| 0.85 | 1,390 (45.1%) | 191 (13.7%) | 276 |
| 0.80 | 1,760 (57.1%) | 407 (23.1%) | 122 |
| 0.70 | 2,435 (79.1%) | 981 (40.3%) | 21 |

Source: `results/results.json`, written by `npm run eval` on 2026-12-29 and measured again in CI on every pull request. An exact-text cache answers 5 of the 3,080, all correctly.

### How the test is built, and what it cannot say

- **Half of the needs are kept out of the cache.** Both splits of BANKING77 cover the same 77 needs, so a cache holding all of them would have a right answer for every question. No real cache does. The cache holds the training questions of every second label in alphabetical order (39 of 77), which leaves 1,520 of the arriving questions asking for something it has never answered. At 0.90, 54 of the 70 wrong answers went to those. Half is a choice, and real traffic will have another share.
- **Most of the wrong answers at 0.90 are the labels' doing.** "How do I reset my PIN?" and "How can I reset my PIN?" carry different labels. All 70 wrong answers at 0.90 were read and sorted: in 60 both questions want the same answer, in 8 one detail differs, in 1 the money goes the other way, and 1 wants something else. So the table probably overstates how often the cache is wrong. The list is [`results/causes.json`](results/causes.json). An AI model (Claude) sorted it and no person has checked it. Nobody has read the answers that count as right, which may hide mistakes the other way.
- **A label is broader than an answer.** Two questions with one label may still deserve slightly different replies. The eval cannot see that.
- **The table above is not a tuned result.** It counts all 3,080 questions at round thresholds, and the demo starts at one of them, 0.90. The tuned result is in the next section.
- **The browser's build reads a little lower.** The page embeds a question with 8-bit weights and compares it with stored vectors packed into one byte per value. At 0.90 that answers 961 questions, not 1,017, and 72 of the 3,080 land on the other side of the line. The page's figures are the full-precision ones.

### Choosing the threshold

Say how many of the answers given may be wrong, and the eval picks the lowest threshold that keeps to it on one half of the questions. The other half, which had no say, is then measured at that threshold.

| Wrong answers allowed | Threshold chosen | First half: answered, wrong | Second half: answered, wrong |
| --- | --- | --- | --- |
| 2% | 0.97 | 142 of 1,560, 1 wrong (0.7%) | 135 of 1,520, 5 wrong (**3.7%**, over) |
| 5% | 0.94 | 316 of 1,560, 14 wrong (4.4%) | 293 of 1,520, 13 wrong (4.4%) |
| 10% | 0.89 | 603 of 1,560, 56 wrong (9.3%) | 509 of 1,520, 31 wrong (6.1%) |

One split can be lucky, so the needs were halved in 1,000 ways, the split above included, and the same rule applied to each:

| Wrong answers allowed | Splits in which the second half kept to it | Wrong in half of the splits | Wrong in the worst twentieth |
| --- | --- | --- | --- |
| 2% | 358 | 2.7% or more | 6.9% or more |
| 5% | 512 | 4.6% or more | 11.3% or more |
| 10% | 550 | 9.7% or more | 18.2% or more |

**A single threshold chosen this way kept to its target in about half of the splits at 5% and 10%, and in about a third at 2%.** At 2% those were exactly the 358 splits where the rule gave up on meaning and picked 1.00, which answers nothing but the same words, and in 24 of them the second half got no cached answer at all. The next section learns a threshold for each stored question instead.

The needs are split, not the questions, so no need is on both sides. The 39 needs in the cache and the 38 outside it are halved separately, and both halves meet the same cache. The seed (1), the three targets, the rule and the seeds of the 1,000 splits were fixed before any of these figures was seen.

### A threshold for each stored question

One threshold treats every stored question alike. [vCache](https://arxiv.org/abs/2502.03771) learns one for each: whenever the model is called, its answer is compared with the nearest stored one, and the cache learns at which similarity that stored answer holds. While it is unsure, it calls the model. This rebuilds the idea from the paper. None of its code is used, since the licence does not allow it.

The needs are halved in 100 ways. The questions of the second half arrive one at a time at an empty cache. The single threshold is the one the first half chose. The learned ones get no first half. A target here is a share of **all questions asked**, as in the paper, so it cannot be compared with the targets in the section above.

| Wrong answers allowed | Single threshold | Stricter single threshold | Learned thresholds | Learned: wrong | Learned: answers compared |
| --- | --- | --- | --- | --- | --- |
| 1% | 56, 48.7% | 91, 36.1% | 100, 12.0% | 0.3% | 86.8% |
| 2% | 54, 63.4% | 98, 48.7% | 100, 22.0% | 0.6% | 76.9% |
| 5% | 52, 79.8% | 98, 67.6% | 100, 43.0% | 1.7% | 55.9% |
| 10% | 58, 89.2% | 100, 79.8% | 100, 61.7% | 3.6% | 36.9% |

The first figure is in how many of the 100 halvings wrong answers stayed within the target. The second is the share of all questions answered from the cache. Each share is the middle one of its own 100. The stricter threshold is chosen for half of the target. Source: `results/learned.json`, written by `npm run learn` and measured again in CI.

**The learned thresholds kept to every target in all 100 halvings, where a single one did in 52 to 58. But a single threshold chosen for half of the target kept to it in 91 to 100, and answered far more: 67.6% of the questions against 43.0% at 5%.** It also gave more wrong answers, 2.4% against 1.7%, both within the 5% allowed. The paper reports more hits than a single threshold on its own benchmarks. That did not happen here.

- **What learning has in its favour.** It needs no labelled questions to start from. Both single thresholds were chosen on half of a labelled dataset.
- **With no more wrong answers, one threshold still does better.** The best single one, picked afterwards, answered 58.5% at 5%.
- **Each question comes once.** At 5%, a stored question learned from about five comparisons on average. Heavier traffic may suit learning better. That was not measured.
- **Comparing is not free.** At 5% the model's answer to 55.9% of the questions had to be compared with a stored one. Here that is two labels. For real answers the paper asks a second model.
- **Caution earns its keep.** The bound used here is a cautious figure for the chance that a stored answer is right. Using the average chance instead answers more (72.5% at 5%), and kept to the target in 0, 0, 31 and 97 of the 100 halvings at the four targets.
- **Overlapping labels do not explain it.** Counting the 24 pairs of labels found in the sorted list as one need each, which is too generous, gives 46.0% against 75.3% for the stricter single threshold at 5%.
- **Where this differs from the paper.** The paper fits two numbers for each stored question, and that fit has no solution while every comparison agrees, so this keeps the weight of every pair of values on a grid. Its cautious bound (equation 11) takes one pair from the edge of a band, and this looks at the chance itself over every pair. Its equation 5 stores every answer and its Algorithm 1 only those that disagree, and this follows the algorithm. A nearest question under 0.50 counts as none, and the same words are answered without the learned check.
- The halvings, the targets, the grid, the rules and the sorted list were committed and pushed before the first run, in [#13](https://github.com/kamalesansam/semantic-cache/pull/13). The stricter threshold was added after those results had been seen, because the review found it missing. It changed no other figure.

Not run yet: PAWS-Wiki, where word order alone changes the meaning ([#14](https://github.com/kamalesansam/semantic-cache/issues/14)).

### What forgetting costs

13,000 of the dataset's questions, from all 77 needs, arrive one at a time in a shuffled order at an empty cache with a threshold of 0.90. What the cache cannot answer goes to the model, and that answer is stored.

| Limit | Keep that many answers (least recently used goes first) | The same size, oldest goes first | Keep each answer for that many further questions |
| --- | --- | --- | --- |
| 100 | 392 (3.0%), 8 wrong | 386 | 371 (2.9%), 7 wrong |
| 300 | 1,056 (8.1%), 32 wrong | 992 | 927 (7.1%), 28 wrong |
| 1,000 | 2,623 (20.2%), 83 wrong | 2,359 | 2,092 (16.1%), 67 wrong |
| 3,000 | 4,498 (34.6%), 132 wrong | 4,040 | 3,520 (27.1%), 104 wrong |
| none | 5,311 (40.9%), 150 wrong | 5,311 | 5,311 (40.9%), 150 wrong |

Source: `results/replay.json`, written by `npm run replay` on 2026-12-31 and measured again in CI on every pull request.

**With room for 1,000 answers the cache gives about half of what an unlimited one gives, and the unlimited one ends up holding 7,689.** Room for 3,000 gives 84.7% as many. An unlimited cache is still improving at the end: it answers 107 of the first thousand questions and 551 of the last. A cache of 1,000 levels off in the second thousand.

- **The order is a shuffle.** The dataset has no dates and no popularity. Over 100 shuffles, room for 1,000 gave between 2,547 and 2,736 hits. Traffic with bursts or popular questions would look different, and may suit a small cache better.
- **Expiry shows only its cost here.** It exists for answers that stop being true, and this dataset has no answers. So the table says what a lifetime costs and nothing about what it is worth. An age is counted in questions, since hours would need a rate of arrival nobody measured.
- **The wrong shares cannot be compared with the first table's.** There, 38 of the 77 needs are never stored. Here every need is stored sooner or later.
- The order, the limits and the 100 shuffles were committed and pushed before the replay first ran, in [#10](https://github.com/kamalesansam/semantic-cache/pull/10).

### Time and money

The lookup was timed in the real `SemanticCache`, holding the same stored questions as above, on a hosted CI machine (4 cores of an AMD EPYC 9V74 80-Core Processor, Node 26.15.1):

| Part of a lookup | Median | Average | 99 in 100 within |
| --- | --- | --- | --- |
| Embed the question | 2.6 ms | 2.9 ms | 7.9 ms |
| Compare it with 5,032 stored ones | 4.0 ms | 4.1 ms | 5.1 ms |
| The whole lookup | 6.6 ms | 7.0 ms | 12.2 ms |

Each figure is the middle one of 3 rounds of 3,080 lookups, one at a time. Source: `results/time.json`, from [this run](https://github.com/kamalesansam/semantic-cache/actions/runs/53254610808). Three of the 5,035 stored questions repeat another one's words, so the cache holds 5,032.

**At 0.90 the cache saves time once a model call takes longer than 21.2 ms,** the average lookup shared out over the third of the questions it answers. Money is the harder question. For every 1,000 questions of this test, if 1,000 calls cost $3.20, a call takes one second and a wrong answer costs five cents:

| Threshold | Saved on calls | Waiting saved | Left after wrong answers | Most a wrong answer may cost |
| --- | --- | --- | --- | --- |
| 0.95 | $0.52 | 2 min 35 s | $0.19 | $0.080 |
| 0.90 | $1.06 | 5 min 23 s | −$0.08 | $0.046 |
| 0.85 | $1.44 | 7 min 24 s | −$1.66 | $0.023 |
| 0.80 | $1.83 | 9 min 24 s | −$4.78 | $0.014 |
| 0.70 | $2.53 | 13 min 4 s | −$13.40 | $0.008 |

**At 0.90 one cached answer in 14.5 is wrong, so the cache pays only while a wrong answer costs less than 14.5 calls.** At these prices that is under five cents, and 0.94 is the threshold that leaves the most ($0.19). If a mistake costs a dollar, the best threshold is 1.00, the exact words only. It leaves half a cent for every 1,000 questions and adds 5.4 s of waiting, so the cache is hardly worth having. The same at four list prices:

| Model | 1,000 calls | Saved at 0.90 | Most a wrong answer may cost at 0.90 | Best threshold at five cents a mistake |
| --- | --- | --- | --- | --- |
| gpt-6.3-astra | $12.80 | $4.23 | $0.186 | 0.89 |
| gpt-6.2-sol | $3.20 | $1.06 | $0.046 | 0.94 |
| gpt-6.1-terra | $1.60 | $0.53 | $0.023 | 0.97 |
| gpt-6-luna | $0.16 | $0.05 | $0.002 | none leaves a cent |

- **What is measured and what is chosen.** The lookup times and the counts are measured. The size of a call (600 tokens in, 200 out), the second and the five cents are round numbers. No model call was timed. The page lets you change the price of a call, its length and the price of a mistake.
- **Prices** are the standard rates on [OpenAI's list](https://developers.openai.com/api/docs/pricing), copied by hand on 2027-01-02. Lower rates for cached input are left out.
- **The wrong answers are probably overstated.** With only the 10 of 70 where something really differs, a wrong answer could cost up to 101 calls. That rests on the sorted list, which no person has checked.
- **The savings belong to this test.** Its cache was full from the start, and 38 of the 77 needs were kept out of it on purpose. Other questions will give other figures.
- **Left out:** mistakes the model makes itself, the machine the cache runs on, and callers arriving together. Lookups were timed one after another.

## Use it

`SemanticCache` takes any function that turns a text into a vector of length 1:

```ts
import { SemanticCache } from "./src/core/cache.ts";

const cache = new SemanticCache<string>({
  embed,
  dims: 384,
  threshold: 0.9,
  maxEntries: 3000, // optional: the least recently used answer makes room
  ttl: 24 * 60 * 60 * 1000, // optional: milliseconds, counted from when the answer was stored
});
const { answer, from } = await cache.ask("Where is my card?", (question) => callModel(question));
```

It keeps everything in memory and in one process. With neither limit set it never forgets an answer. Giving an answer out makes it recently used and does not lengthen its life, so a popular answer that has gone stale still goes. The clock is the option `now`, which is how the tests control time.

## How it works

```mermaid
flowchart LR
  Q[Question] --> E{Same words stored?}
  E -- yes --> A[Stored answer]
  E -- no --> V[Embed] --> N[Nearest stored question] --> T{Similarity at or above the threshold?}
  T -- yes --> A
  T -- no --> M[Call the model] --> S[Store the answer] --> R[New answer]
```

- **Exact search, no approximate index.** Every stored vector is compared, about 1.9 million multiplications for 5,035 questions. An approximate index would be faster at a much larger size, and its misses would mix with the errors being measured.
- **One set of rules for forgetting.** `Shelf` decides what goes, and both the cache and the replay use it. The replay reads similarities from a list made once, 86 million comparisons shared between threads, so each of its nearly 1,000 runs takes milliseconds. A property test holds it to the real cache's answers on random streams.
- **Full precision in the eval.** The 8-bit build of the same model gives different results on different processors, which a sibling project, [retrieval-bench](https://github.com/kamalesansam/retrieval-bench), found out in CI. At full precision the committed file can be reproduced, within 3 questions on any count.
- **Similarities are kept to four decimals, rounded down,** so no rounding turns a miss into a hit. A question in the same words as a stored one is a hit at every threshold, as it is in the cache.
- **The page is written by the build.** The same functions render the rows, the drawing and the table in Node and in the browser, and the build fails if a claim in the copy stops being true.

Tools: TypeScript 7 in strict mode, which Node 26 runs directly with no build step for the scripts. Vite 8 for the page, Vitest 5 and fast-check 5 for the tests, oxlint and oxfmt. Transformers.js 4 runs the same model in Node for the eval and in the browser for the demo, at the two precisions described above.

## Design

The demo follows [`DESIGN.md`](DESIGN.md). It was built from a written spec, [`docs/specs/day-book-page.md`](docs/specs/day-book-page.md) for the page, [`docs/specs/choose-the-line.md`](docs/specs/choose-the-line.md) for the choice, [`docs/specs/learned-lines.md`](docs/specs/learned-lines.md) for the learned ones, [`docs/specs/forgetting.md`](docs/specs/forgetting.md) for the replay and [`docs/specs/savings.md`](docs/specs/savings.md) for the savings, and graded by a separate review beside each.

## Run it locally

Node 26 or newer.

```bash
npm ci
npm test
npm run data    # downloads BANKING77 at a pinned commit and checks it
npm run embed   # downloads the model (90 MB and 23 MB) and embeds every question
npm run eval    # writes results/results.json and the files the page downloads
npm run replay  # writes results/replay.json, in about 10 s on eight threads
npm run learn   # writes results/learned.json, in about 35 s on eight threads
npm run time    # writes results/time.json for your machine, in about a minute
npm run dev
```

`npm run eval:check`, `npm run replay:check` and `npm run learn:check` compare a fresh run with the committed results and change nothing.

## Data and licences

- Questions: [BANKING77](https://github.com/PolyAI-LDN/task-specific-datasets) by PolyAI, CC BY 4.0, from Casanueva et al., [Efficient Intent Detection with Dual Sentence Encoders](https://arxiv.org/abs/2003.04807) (2020). Changed only by removing extra spaces.
- Model: [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) in ONNX form, Apache 2.0.
- Code: MIT.

## What is next

[PAWS-Wiki, where word order alone changes the meaning](https://github.com/kamalesansam/semantic-cache/issues/14): how often the cache is wrong on the hardest pairs there are. The plan was to run it with the learned thresholds, and it was not reached.
