# When it pays for itself

## Goal

Show what the cache saves in money and in time at each line, and how dear a wrong answer may be before it saves nothing. It serves the site's one goal: a visitor understands what semantic-cache does and opens the source.

## Phone, 390 px

A new section between "How much to remember" and "What a cache saves, and what it risks". Top to bottom: the headline; two paragraphs; three number fields, one under the other; a caption on what they start with; a sentence on the visitor's line; a sentence on the best line, with a button that moves there; the table; two paragraphs.

Moving the line changes the first sentence. Typing a figure changes both sentences, the button and the table. Nothing changes height.

## Laptop, 1280 px

The same column beside the rail, with the three fields in one row.

## Content

Numbers written as {name} are filled by the build from `results/time.json`, `results/results.json`, `results/causes.json` and the price table in `src/core/savings.ts`.

- h2: When it pays for itself
- Every question costs a lookup, also the ones that go on to the model. On a rented machine with {cores} processor cores, half of the lookups took {lookup-p50} ms or less, and 99 in 100 took {lookup-p99} ms or less. In that time the cache reads the question and compares it with every stored one. The average was {lookup-mean} ms. So at {line}, where one question in three is answered from the cache, it saves time once a call to the model takes longer than {break-even} ms.
- Money is harder, because a wrong answer has a price too, and only you know it. Put in your own figures.
- Fields: "1,000 calls to the model, in dollars" (3.20), "One call, in seconds" (1), "One wrong answer, in dollars" (0.05).
- Error under a field: Needs a number from 0 to {most}.
- To start with: the list price of {start-model} for calls of {prompt-tokens} tokens in and {answer-tokens} out, read on {prices-read}. The size of a call, the second and the five cents are round numbers, not measurements.
- At your line, {line}, every 1,000 questions save {money} of calls and {time} of waiting. The {n} wrong answers among them cost {money}, which leaves {money}.
  - Other endings: "which leaves a loss of {money}", "which leaves nothing". With no wrong answer: "None of the answers is wrong, which leaves {money}". When the lookups take longer than they save: "save {money} of calls and add {time} of waiting".
- The line that leaves the most here is {line}, with {money}. Or: At these prices, no line leaves a cent.
- Button: Move to {line}. Hidden, its place kept, when no line leaves a cent.
- Table caption: For every 1,000 questions of this test, at the prices above. Under the money not spent on calls is the waiting saved, after the time of the lookups.
- Table headers: Line, Calls saved, Left after wrong answers, Most a wrong one may cost.
- At {line}, one cached answer in {for-each-wrong} is wrong. So it pays only while a wrong answer costs less than {for-each-wrong} calls, whatever a call costs. Calls are cheap, so that is not much: {most-for-a-wrong} at the price it starts with. If a mistake costs you a dollar, the line that leaves the most is {dollar-line}: the same words and nothing else. It leaves about half a cent for every 1,000 questions and adds more waiting than it saves, so the cache is hardly worth having.
- That may be too strict. Most of those wrong answers come from labels that overlap, as the section on close questions says. With only the {different} where something really differs, a wrong answer could cost up to {for-each-different} calls. But no person has checked that list.
- These savings belong to this test. Its cache was full from the start, and about half of the kinds of question were kept out of it on purpose. Your own questions will give other figures. The sums take the model's own answers as always right. They leave out the machine the cache runs on, and count every call as the same size.

Roadmap: "Time and money saved" turns to Shipped. A new row, Next: "A harder test, where word order changes the meaning" (#14).

## Motion

None. Figures are cuts.

## Data and states

- Validation: a field is checked when it is left or Enter is pressed. What was typed stays, the error says what fits, and the figures go back to the last entry that was finished and fitted. The keys on the way to a refused entry do not count.
- Empty: an emptied field is a refused entry.
- No results: no line leaves a cent (a call that costs nothing).
- Without script: the fields can be read and not changed, and every figure stands at its starting value.
- No download, so loading, offline, slow network and permission do not apply. No success state: the figures answer at once.

## Budget

JS: 2 KB gzipped. Images: none.

## Acceptance criteria

1. Every figure follows from the results files and the prices in the fields. (A4)
2. The machine behind the times, the source and date of the price, and which figures are choices are all stated. (A4)
3. A loss is shown as plainly as a gain. (A4)
4. Nothing changes height at any line, with any entry, at 360, 390, 768, 1024 and 1280. (B2)
5. A refused entry keeps its text, says what fits, and changes no figure. (D3)
6. The fields have labels, a 48 px height and a visible focus ring. (E3)
7. Lighthouse mobile performance is 90 or more with no layout shift. (C4)

## Out of scope

The time of a real model call, which needs a key. What an answer costs to store.

## Decisions taken

- **Times come from a hosted CI machine,** through the `time` job, and not from a laptop. No test compares them, since hosted machines differ.
- **No model call was timed.** So its length is the visitor's to set, and the page gives the length at which the cache breaks even.
- **The average lookup counts for the time saved,** since a thousand of them add up to a thousand averages. The text names the middle one and the 99th in 100.
- The page opens at a loss: five cents for a mistake is more than 0.90 can bear. That is the finding, and it stays in view.
- The size of a call is a choice. The dataset holds no answers.
