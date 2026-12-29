# The day-book page

## Goal

Show in one screen that a cache which matches by meaning is sometimes wrong, and let the visitor move the line that decides how often. It serves the site's one goal: a visitor understands what semantic-cache does and opens the source.

## Phone, 390 px

At rest, top to bottom: the headline and the standfirst; the day-book, a caption and eight rows with the line ruled between two of them; two links; the visitor's own question, answered in three steps; the profile with the line across it, then the table; why it matters; what is next; the credit. The rail lies along the bottom edge and never leaves: the line's value, two figures and the slider.

On load the ditto marks are written in, row by row, in under 2 s. On a move of the slider the figures, the day-book, the last step, the profile's line and the two captions beside it change at once. Nothing below them moves. A question that waits for the model is looked up as soon as the model is in. On "Look it up" or "Take a test question" the three steps are filled again in the space they already have.

## Laptop, 1280 px

The rail stands at the left edge, 15rem wide and as tall as the window, with the slider upright. The page is one column beside it, at most 58rem wide. A day-book row is one line for its verdict and two for its questions. From 960 px wide and 600 px tall; everything else gets the phone layout.

## Content

Numbers written as {name} are filled by the build from `results/results.json`. Questions, stored questions and the names of needs are quoted from the data with their own spelling.

- Title: semantic-cache: the same question, answered once
- Rail: Your line. {line}. "{hit-share} answered from the cache". "{wrong-share} of those answers wrong". Slider label: How alike two questions must be. Ends: "1.00 the same words", "0.50 anything goes".
- h1: The same question, answered once.
- Standfirst: semantic-cache gives a new question the answer to an old one when the two mean the same, and your app skips the call to a language model. The line decides how alike they must be. Move it.
- Day-book caption: Eight of the {asked} test questions, picked to show each outcome, the most alike first.
- A row: the new question; "Stored: {stored question}"; its likeness; one of four verdicts: "Reused, and right". "Reused, and wrong". "Sent to the model". "Sent, but the match was right".
- The ruled line: Your line, {line}
- Links: Ask your own question (primary). Source on GitHub.
- h2: Ask it yourself
- The cache holds {stored} banking support questions from a public dataset, {data}. Ask something in your own words, or take one of the {asked} questions it was tested on.
- Label: Your question. Buttons: Look it up. Take a test question. Placeholder: none.
- Above the steps: "Asked: {question}", so that the question stays beside its answer when the steps scroll into view on a phone. Two lines at most, cut with an ellipsis.
- Step 1, The exact words: "Nobody has asked it in these words." or "Somebody has asked it in these words, so the stored answer is the right one to give. Nothing else needs to run."
- Step 2, The nearest stored questions: three rows, each a stored question and its likeness.
- Step 3, The line: "{likeness} is over your line of {line}, so the cache gives the stored answer." ("on" when both read the same), or "{likeness} is under your line of {line}, so the question goes to the model.", or "The words are the same, so the cache gives the stored answer." For a test question also: "The dataset gives both questions the same label, so the stored answer counts as right." or "The dataset gives them different labels, {need} and {need}, so the stored answer counts as wrong."
- Under the buttons, always there: "A question in your own words needs a small language model. It runs on your device, and your question stays there." Button: "Load it, {megabytes} MB", then "Loading, {percent}". Once the model is in, the button is gone, its space stays, and the status says "The language model is loaded." When a question is waiting, the status is emptied at once and the answer is written in the steps.
- Status, one line of its own under that: "Nobody has asked it in these words. Load the language model to compare meanings." After 8 s with no progress: "Still loading. The connection is slow." Error: "The model did not load. Your question is still here. Try again." While it waits, steps 2 and 3 say "Waits for the language model."
- Validation: "Type a question first."
- Questions file error: "The questions did not load. Check the connection and try again."
- h2: Close is not the same
- Every one of the {asked} test questions is in this drawing, at the height of its likeness to the nearest stored question. A solid bar counts questions whose stored answer was right. A hollow bar counts those whose stored answer belonged to a different question. The two overlap, so no line keeps every right answer and stops every wrong one. The longest bar is {longest-bar} questions.
- Over the line: "Over your line: {right} right answers and {wrong} wrong ones." At 1.00: "Over your line: {right} right answers, all in the same words. The top row counts them.", since the top row holds everything from 0.99 up. Under it: "Under your line: {missed} right answers never given, and {stopped} wrong ones stopped."
- Table headers: Line, From the cache, Wrong, of those, Right but not given. Rows: 0.95, 0.90, 0.85, 0.80, 0.70.
- The dataset holds questions and no answers. It labels each question with the need behind it, so here a stored answer counts as right when both questions have the same label. Some labels overlap: "How do I reset my PIN?" and "How can I reset my PIN?" carry different ones, so some of the wrong answers near the top are the labels' doing.
- The cache was filled with only {stored-needs} of the dataset's {needs} kinds of question, on purpose. So {unanswerable} of the {asked} test questions ask for something it has never answered, as new questions do. That choice weighs on the figures: at {line}, {wrong-on-new} of the {wrong} wrong answers went to those. The page starts at {line}, a round number. The next section chooses one by measurement.
- One command, npm run eval, rebuilds every figure from the pinned data and model, and each pull request checks it. The build of the model that a browser can load reads likeness a little lower: at {line} it answers {browser-hits} questions from the cache, where the full one answers {hits}.
- h2: What a cache saves, and what it risks
- People ask a support desk the same things in different words. Each time an app hands one to a language model, it waits for the answer and pays for it again. A cache that needs the exact words hardly helps: only {exact} of these {asked} questions had been asked in the same words before.
- Matching by meaning catches far more, and it brings a risk an ordinary cache does not have. It can hand over the answer to a different question. That answer arrives fast and looks like any other. So a semantic cache needs two figures, how much it answers and how much of that is wrong, and one is worth little without the other.
- h2: What comes next
- Rows: "The cache, measured at every line" Shipped. "Choose the line by measurement" Shipped. "Forget old answers" Next. "A line for each stored question" Next. "Time and money saved" Next. Each links its issue or pull request.
- Button: See the source
- Credit: A project by Sam Kamalesan. Code: MIT. Questions: BANKING77 by PolyAI, CC BY 4.0, changed only by removing extra spaces. Model: all-MiniLM-L6-v2, Apache 2.0.

## Motion

The ditto marks appear one after another when the page loads, 8 marks in under 2 s, by opacity and scale. Reduced motion: there from the start. After a lookup the page scrolls to the steps if they are not in view; reduced motion: at once. Buttons move as in base.css. Nothing else moves by itself.

## Data and states

- Empty: never. A test question is already answered in the HTML.
- Loading: the button shows the percentage. The steps keep the last result, greyed by nothing and moved by nothing.
- Error, slow network, validation: in Content, under the field the visitor used, in space that is already there.
- Offline: the slider, the day-book, the profile and the table need no network after the first view.
- No results: cannot happen. There is always a nearest question; the line decides if it counts.
- Permission denied: n/a, the page asks for none.
- Without script: the page reads at {line}, and the rail's slider is disabled.

## Budget

JS: 30 KB gzipped on first view. Images: none on first view. On first use: the questions, about 175 KB gzipped. On request: the model and its runtime, with the size on the button.

## Acceptance criteria

1. The first screen at 390 and at 1280 px shows the promise and at least two rows of the day-book. (A5, B1)
2. Moving the slider changes the figures, the rows, the profile's line and its captions together, and nothing outside them moves. (D4)
3. The figures on the rail equal the table's at 0.95, 0.90, 0.85, 0.80 and 0.70. (F1)
4. A typed question that is not in the data gets three neighbours and a verdict once the model is loaded. (A5)
5. Every state in this spec was reached once, and the visitor's text survived the errors. (D3)
6. The rail covers no content at the end of the page at any width. (B2)
7. No sideways scroll at 360 px with a 300-character word in the field. (B2)
8. Lighthouse mobile performance is 90 or more with no layout shift. (C4)

## Out of scope

Eviction, learned lines, prices: issues 3 to 5. Choosing the line has its own spec, `choose-the-line.md`.

## Decisions taken

- The slider goes from 0.50 to 1.00. Under 0.50 nearly everything is answered, so there is nothing to see.
- Likeness is the page's word for cosine similarity. The README uses both.
- Wrong is counted as a share of the answers given, not of all questions: it is what a customer who gets a cached answer faces.
- A question in the same words as a stored one counts as answered at every line, as the cache treats it.

## Waiting on the owner, default shipped

- The headline weight, 400. The rules ask for a bold; the owner asked for refined type.
