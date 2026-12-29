# Choosing the line

## Goal

Show how a line is chosen from a wrong-answer rate somebody can accept, what it then gave on questions that had no say, and how far to trust that. It serves the site's one goal: a visitor understands what semantic-cache does and opens the source.

## Phone, 390 px

A new section between the profile and "What a cache saves". Top to bottom: the headline; one paragraph with the 5% case; the figure (a caption for each stroke, the drawing, the caption for the visitor's line); three text buttons that move the line; the table; one paragraph on how often the target held.

When the line moves, by the rail or by a button, the two marks and the caption under the drawing change at once. Nothing else in the section changes and nothing moves.

## Laptop, 1280 px

The same column beside the rail. The drawing is as wide as the profile and 22rem tall. Prose stays 34rem wide.

## Content

Numbers written as {name} are filled by the build from `results/results.json`.

- h2: Where to draw the line
- Say you can accept one wrong answer in twenty. The test questions were split into two halves, so that no kind of question is in both. The first half chose the line: the lowest one, since a lower line answers more, that kept wrong answers within {target}. That is {chosen}. Then the second half, which had no say, was measured at that line, and {report-wrong} of its answers were wrong.
- Key, with a sample of each stroke and its square: "First half chose: {tuning-asked} questions". "Second half checked: {report-asked} questions".
- Up the side of the drawing: 0%, 20%, 40%. Above it: "Wrong, of the answers given". Along the foot: 0%, 50%, 100%. Under it: "Answered from the cache".
- For the visitor's line: "The squares mark your line, {line}. The first half got {share} answered and {share} of those wrong. The second half got {share} and {share}."
- Buttons: "Move to 0.97", "Move to 0.94", "Move to 0.89", from the results.
- Table headers: Wrong allowed, Line chosen, Wrong, first half, Wrong, second half. One row for each of 2%, 5% and 10%. A cell gives the share and, under it, "{wrong} of {hits}".
- A target is not a guarantee. At {strict-target} the second half went over, with {strict-wrong} wrong. To see how much of this is luck, the questions were halved in {draws} different ways. With a line chosen for {target}, the second half stayed within it in {held} of them. Half of the time {median} or more were wrong, and one time in twenty {high} or more. So a target is an aim, and a line needs checking on your own questions.

In the profile section, the sentence "The page starts at {line}, a round number that nobody tuned." becomes "The page starts at {line}, a round number. The next section chooses one by measurement."

Roadmap: "Choose the line by measurement" turns to Shipped.

## Motion

None. The marks are cuts: they answer the visitor's own hand.

## Data and states

- Everything is in the page. No download, so loading, error, offline and slow do not apply. No input beyond the line, so neither do validation and no results.
- Two marks at one place (at 1.00 both halves answer almost nothing): the solid one is smaller and lies inside the hollow one, so both can be seen.
- Without script: the figure stands at {line}, and the three buttons are disabled.

## Budget

JS: 2 KB gzipped more on first view. Images: none.

## Acceptance criteria

1. The section names the target, the chosen line and what the second half gave, and all three equal the table. (F1)
2. Each button moves the rail's line, the day-book, the profile and the two marks together. (D4)
3. Moving the line end to end moves nothing in the page out of place, at 360, 390, 768, 1024 and 1280. (B2)
4. The marks lie on their strokes at every line. (A5)
5. The two strokes can be told apart without colour, and the key says which is which. (E3)
6. The text says that the target was missed at 2%, and how often it held over {draws} halvings. (A4)
7. Lighthouse mobile performance is 90 or more with no layout shift. (C4)

## Out of scope

A line for each stored question (#4), and any rule that adds a safety margin to the chosen line.

## Decisions taken

- **Fixed before any figure was seen:** the seed (1), the targets (2%, 5%, 10%), the rule (the lowest line, in hundredths, whose wrong share on the first half is within the target) and the 1,000 halvings (seeds 1 to 1,000, the first of which is the one in the table).
- The split is by need, and the 39 needs the cache holds and the 38 it does not are halved separately. Both halves meet the same cache, with all 5,035 stored questions.
- The page still opens at 0.90. At 0.94 the day-book would show one reuse and no wrong one, and the wrong ones are what the page is about. The chosen line is one press away.
- The rail's figures count all 3,080 questions. The section's caption gives each half.
