# Forgetting

## Goal

Show what a cache loses when it keeps fewer answers, or keeps them for less time. It serves the site's one goal: a visitor understands what semantic-cache does and opens the source.

## Phone, 390 px

A new section between "Where to draw the line" and "What a cache saves". Top to bottom: the headline; one paragraph on the replay; the drawing, five strips one under the other, each with its name on the left and its total on the right above it; the foot of the drawing; the table; two paragraphs.

When the line moves, the bars, the totals and the table's figures change at once. Nothing moves.

## Laptop, 1280 px

The same column beside the rail. Each strip is one row: name, bars, total.

## Content

Numbers written as {name} are filled by the build from `results/replay.json` and `results/results.json`.

- h2: How much to remember
- A cache cannot keep every answer for ever. To see what forgetting costs, {arrivals} questions from the same dataset, of all {needs} kinds, were put in a random order and sent one at a time to a cache that starts empty. The model answers what the cache cannot, and that answer is stored. When the cache is full, the answer that has gone unused the longest makes room for the new one.
- Caption: At your line, {line}. Each bar is a thousand questions, in the order they came. The dashed line over each strip is all of them answered from the cache.
- Strips: "Room for 100", "Room for 300", "Room for 1,000", "Room for 3,000", "No limit". On the right, the share of all {arrivals} answered.
- Foot: "First thousand", "Thirteenth thousand".
- Table caption: The same questions, with a limit on how many answers are kept, or on how long each one is. The first figure is the share answered from the cache. Under it is how many of those answers were wrong.
- Table headers: Limit, Keep that many answers, Keep each for that many questions. Rows: 100, 300, 1,000, 3,000, None. A cell gives the share answered and, under it, "{share} wrong". In the row "None" both cells are the same run.
- At {line}, a cache with room for 1,000 answered {hits-thousand} questions. One that never forgets answered {hits-all}, and ended up holding {held-all} answers. Room for 3,000 was enough to answer {kept-three-thousand} as many. Which answer goes matters too: when the oldest one made room, and not the one unused the longest, room for 1,000 answered {oldest-thousand}. A limit on age never did better than the same limit on size, at any line. An answer goes when its time is up, however often it is used.
- What this cannot show is the good that forgetting does. The dataset holds no answers, so none can go out of date, and a limit on age only costs here. It has no dates either, so the order is a shuffle. Real questions may come in bursts, and a small cache may do better on those. And the wrong shares here are not to be set against the ones further up. At {line}, every kind of question gets stored sooner or later in this run, and in that test about half of them never were.

Roadmap: "Forget old answers" turns to Shipped.

## Motion

None. The bars are cuts: they answer the visitor's own hand.

## Data and states

- Everything is in the page. No download, so loading, error, offline and slow do not apply. No input beyond the line, so neither do validation and no results.
- At a line of 1.00 most bars are empty and a strip shows only its foot line. The total says 0.0%.
- Without script: the figures stand at {line}.

## Budget

JS: 9 KB gzipped more on first view, nearly all of it the counts for 51 lines. Images: none.

## Acceptance criteria

1. The totals beside the strips equal the table's middle column at every line. (F1)
2. Moving the line end to end changes the bars and the table together and moves nothing out of place, at 360, 390, 768, 1024 and 1280. (B2)
3. Each strip has 13 bars, and their heights are the counts in `results/replay.json`. (A5)
4. The text says that the order is a shuffle and that the benefit of an expiry is not measured. (A4)
5. The build stops if more room ever answers fewer questions, or an age limit beats the size limit of the same number. (A4)
6. Lighthouse mobile performance is 90 or more with no layout shift. (C4)

## Out of scope

Expiry by kind of answer, and a cache shared between processes.

## Decisions taken

- **Fixed and pushed before the replay's first run,** in the commit "Fix the rules of the replay before its first run" of the pull request: the order (seed 1), 13,000 arrivals, the sizes and ages (100, 300, 1,000 and 3,000), and the 100 orders of the spread.
- The clock ticks once for each question, so an age is a number of questions. Hours would need a rate of arrival, and the data has none. It also lets a limit on age stand beside a limit on size of the same number.
- Strips and not five strokes in one drawing: at a low line the strokes would lie on each other.
- Bars show answers given, right or wrong. The table gives the wrong share. Hollow parts in bars a few pixels tall could not be read.
