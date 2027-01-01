# A line for each question

## Goal

Show what a line learned for each stored question does better than one line for all, and what it costs. It serves the site's one goal: a visitor understands what semantic-cache does and opens the source.

## Phone, 390 px

A new section between "Where to draw the line" and "How much to remember". Top to bottom: the headline; two paragraphs; the key; the drawing; its caption; the table with its caption; two paragraphs. Nothing in it answers to the visitor's line, because both methods set their own.

In "Close is not the same", the paragraph on labels now gives the count of wrong answers by cause, with a text button under the paragraphs that opens the list.

## Laptop, 1280 px

The same column beside the rail. The drawing is as tall as the one in the section before.

## Content

Numbers written as {name} are filled by the build from `results/learned.json`, `results/causes.json` and `results/results.json`.

- h2: A line for each question
- One line treats every stored question alike. A research paper on a cache named vCache gives each stored question a line of its own. Whenever the model is asked, its answer is compared with the stored one, and the cache learns how alike the next question has to be. While it is unsure, it keeps asking the model. This is that idea, rebuilt from the paper.
- Both kinds of cache started empty and met the same {learned-asked} questions, one at a time, from half of the kinds in the dataset. The single line was chosen on the other half first. The learned lines had no such help. A target here is a share of all questions asked, as it is in the paper, and not of the answers given.
- Key: "One line for every question, from 1.00 down". "A line learned for each, at four targets".
- Above the drawing: "Wrong, of all questions asked". Up the side: 0%, 5%, 10%. Along the foot: 0%, 50%, 100%. Under it: "Answered from the cache". Beside each square, its target.
- Caption: Lower is safer, and further right answers more. Aimed at {learned-target}, the learned lines answered {first-hits} with {first-wrong} wrong. The best single line with no more wrong answers gave {first-rival}.
- Table caption: The questions halved in {halvings} different ways. First: in how many of them wrong answers stayed within the target. Under it: the share answered from the cache, in the middle case. The stricter line was chosen for half of the target.
- Table headers: Wrong allowed, One line, Stricter line, Learned lines. Rows 1%, 2%, 5%, 10%.
- The learned lines kept within every target, all {halvings} times. One line did so about half of the time. But there is a simpler way to be careful: choose the one line for half of the target. With {learned-target} allowed, that line kept within it {stricter-held} times and answered {stricter-hits} with {stricter-wrong} wrong. The learned lines answered {bound-hits} with {bound-wrong} wrong. So on these questions, one careful line does more. The stricter line was added after the other results had been seen.
- The learned lines have one thing in their favour: they need no labelled questions to begin with. They pay for it in another way. At {learned-target}, the model's answer to {compared} of the questions had to be compared with a stored one. Here that is two labels. In real use it would often take another call to a model. And each question came only once, so a stored one learned from about {lessons} comparisons on average. Heavier traffic may suit this better, which nobody has measured here.

In "Close is not the same":

- The dataset holds questions and no answers. It labels each question with the need behind it, so here a stored answer counts as right when both questions have the same label. Some labels overlap: "How do I reset my PIN?" and "How can I reset my PIN?" carry different ones. Of the {wrong} wrong answers at {line}, {cause-labels} are pairs like that, where both questions want the same answer. In {cause-detail}, one detail differs. {cause-other} are further apart. So the cache is probably wrong less often than these figures say. An AI model sorted the pairs by reading them, and no person has checked its list. The answers counted as right were not read.
- Text button: Read all {wrong} pairs

Roadmap: "A line for each stored question" turns to Shipped.

## Motion

None.

## Data and states

- Everything is in the page when it arrives. No download and no input, so loading, error, offline, slow, validation and no results do not apply.
- Without script: nothing changes, since nothing in the section needs one.

## Budget

JS: none. Images: none.

## Acceptance criteria

1. Every figure in the section equals `results/learned.json`. (A4)
2. The text says what the learned lines lose as plainly as what they win. (A4)
3. The squares lie at their measured places, and each can be told from the stroke and matched to its target without colour. (E3)
4. Nothing widens the page or overlaps at 360, 390, 768, 1024 and 1280. (B2)
5. The build stops if the learned lines miss a target in any halving, or if the stricter line answers less than they do. (A4)
6. The page says who sorted the wrong answers and that no person checked. (A4)
7. Lighthouse mobile performance is 90 or more with no layout shift. (C4)

## Out of scope

PAWS-Wiki (its own issue). Learned lines in the `SemanticCache` class itself.

## Decisions taken

- **Fixed and pushed before the comparison's first run,** in the commit "Fix the rules for learned lines before their first run": the halvings (seeds 1 to 100), the targets, the grid in `src/core/belief.ts`, the rules of both caches and the sorted list of wrong answers.
- The paper fits two numbers and steps back to the edge of a confidence band. That fit has no solution while all observations agree, so here the weight of every pair of values on a grid is kept. Its equation 8 is used as it stands. Equation 11 is not: the paper takes one pair from the edge of the band and moves only the middle, and this looks at the chance itself over every pair.
- The paper stores every answer in its equation 5 and only the disagreeing ones in Algorithm 1. Algorithm 1 is followed.
- The drawing stops at 10%, the highest target.
- **Added after the first results were seen,** on the review's finding: the stricter line, chosen for half of the target. No figure that was there before changed.
- A question in the very words of a stored one gets its answer at once in both caches. The learned one does not check first.
