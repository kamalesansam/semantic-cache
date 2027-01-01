# Round 1, 2027-01-01

Looked at live in Chromium at 360, 390, 768, 1024 x 600 and 1280 x 800, and once without script at 390. The section's figures, and the README's table, were counted again with separate Python code, from the questions and the full-precision vectors, with the seeded generator ported. F1 to F3 are the failures listed under the verdict.

## Checklist

- **A1. FAIL.** Rule 44: the page and the README leave the reader with a conclusion the data does not support (F1), and the spec says something about the method that is not so (F2). No other rule is broken.
- **A2. PASS.** The new styles use only existing tokens.
- **A3. PASS.** Goudy 400 and Radio Canada 400 and 600, sentence case, no italic, smallest text 13 px.
- **A4. FAIL.** Every number is right. The conclusion drawn from them is not (F1).
- **A5. PASS.** The stroke, the squares and the table are the real counts.
- **B1. PASS.** Both pictures are there. Three phrases of copy changed after they were taken (see Notes).
- **B2. FAIL.** No sideways scroll at any size and gutters of 16 px on a phone, and the new link is 44 px tall. But at 360 the table and the key break badly (F3).
- **B3. PASS.** The one new link is https, and nothing is stored. Not tried inside a real in-app browser.
- **B4. PASS.** The section uses no viewport height.
- **C1. PASS.** The first script is 15.4 KB gzipped, as in the last review.
- **C2. PASS.** The section has no images.
- **C3. PASS.** Nothing in the section animates.
- **C4.** Measured elsewhere.
- **D1. PASS.** Everything is in the page at rest.
- **D2. PASS.** By the code: there is no motion to reduce.
- **D3. PASS.** No input and no download. Without script the section's text is the same.
- **D4. PASS.** Only the link reacts, with the existing text button style.
- **E1. FAIL.** F3 is open.
- **E2. FAIL.** At 390 px the drawing and the table read well. At 360 px the table does not (F3).
- **E3. PASS.** Heading, figure, caption, table headers and link are sound. The drawing is hidden from screen readers, and its caption and the table carry the result.
- **E4. PASS.** The page writes no data.
- **F1. FAIL.** Criteria 2 and 4 are not met.
- **F2. PASS.** No unfinished text or commented-out code.
- **G.** Measured elsewhere.

## Acceptance criteria

1. **PASS.** Every figure in the section equals results/learned.json.
2. **FAIL.** The text states the cost, but then says that the better single line cannot be had in advance. One that beats the learned lines can be (F1).
3. **PASS.** All four squares lie at their measured places at all five sizes, to the rounding of the drawing. The names stay at least 16 px clear of the stroke, 26 px clear of the axis and apart from each other. Square and stroke differ by shape.
4. **FAIL.** Nothing widens the page, but at 360 a table heading runs 2 px out of its column and cells break in the wrong place (F3).
5. **PASS.** By the code: both claims are checked at every target, and a test covers a missed target. The second compares the middle shares over the halvings, and the first halving at 5%.
6. **PASS.** "An AI model sorted the pairs by reading them, and no person has checked its list."
7. Measured elsewhere.

Told apart: yes. The canary paper, the dark rail and the Goudy headline belong to this page alone.

Refined: yes. One thin stroke and four hollow squares in flat ink. It reads as a printed chart.

## Verdict: FAIL

1. **F1. A cautious single line, picked in advance, beats the learned lines, and the text says the opposite.** The page says "That certainty costs answers" and then "Nobody can pick that line in advance". The README says the same. The reader takes from this that a single line cannot be both safe and better. It can, and the committed file already shows it: a line aimed at 2% answers 63.4%, and at the 95th percentile 3.6% come out wrong. I counted it over all 100 halvings. The line chosen on the first half for 2% stayed within 5% in 100 of 100. It answered 63.4%, against 43.0% for the learned lines, and it answered more in every halving. In the same way, a line aimed at 5% stayed within 10% in 100 of 100 and answered 79.8% against 61.7%. A line aimed at 1% stayed within 2% in 98 of 100 and answered 48.7% against 22.0%. The plain single line holds its target only half of the time because it is given no margin, while the learned lines carry a large one. Change three things.
   - Measure it in scripts/learn.ts: for each target, a single line chosen on the first half for a stricter target. Say that this was added after the first results were seen, since the margin was not fixed beforehand.
   - On the page, replace "Nobody can pick that line in advance" with what that shows, for example: "A cautious single line can be chosen in advance too: aimed at 2%, it stayed within 5% all 100 times and answered 63.4%." Then say what the learned lines still have: they need no labelled questions to start from.
   - In the README, rewrite the bullet "The comparison favours the single threshold in one way" to match, and limit "Nothing was changed after it" to the original comparison. Update the spec. (A1, A4, F1)
2. **F2. The bound is not the paper's equation 11 as it stands.** The spec says "Its equations 8 and 11 are used as they stand". Equation 8 is. Equation 11 takes one pessimistic pair of values from a confidence band and uses the curve through that pair. The paper's own experiments move only the middle and keep the fitted steepness. The code takes the largest product of a chance and the weight of all pairs that give at least that chance. That is a sound bound of the same kind, but it is another one, and it may be more or less cautious than the one the paper ran. Say so in the spec, in the comment on `bound` in src/core/belief.ts and in the README's bullet "Two places where the paper left a choice". Add there that the same words get the stored answer at once, without the learned check, which the paper's algorithm does not do. (A1)
3. **F3. At 360 px the table and the key break badly.** "100 of 100" breaks after "of", so each cell of the learned lines has three lines: "100 of", "100", "12.0%". The two figures of a cell can no longer be told apart at a glance. "Best line afterwards" runs 2 px past the right edge of its column. In the key, "down" falls under the drawn stroke, not under its own text. Keep the count on one line, give the last two columns the room they need, for example by narrowing the first, and lay each key entry out as a mark beside a text block. (B2, E1, E2)

## Notes

- **Figures counted again.** In the first halving all 51 single lines, all four chosen lines and all eight learned runs match exactly. At 5%: 2,875 answered, 98 wrong, 3,685 compared, 774 held. The single line there is 0.75, with 5,292 answered and 326 wrong. Over all 100 halvings, the table's counts, middle shares, best lines afterwards and compared shares match for the four targets. For the average in place of the bound I counted only the first halving, and the looser reading of the labels not at all. `npm run learn:check` reproduced the whole file with a largest difference of 0, in 40 s. All 66 tests, the type check and the linter pass.
- **The comparison is otherwise sound.** Both methods meet the same questions in the same order. No kind of question is on both sides. A target means the same share for both. "Held", the middle value and the 95th percentile are right. With 100 halvings the middle is the 51st value.
- **The maths.** Equations 8 and 9 are right. The bound rounds each chance down to a step of 0.005. Without rounding, the first halving at 5% gives 2,903 and not 2,875, and at 1% 847 and not 832. It costs the learned lines a little and changes no conclusion. Dropping the floor of 0.50 changes as little.
- **The rules came first.** The files with the rules, the grid, the targets and the sorted list are the same now as in the commit pushed at 12:24, and the results were pushed at 14:27. That no earlier run was made cannot be checked.
- **The sorted list.** I read all 70 pairs and would move none with confidence. Open to argument, all now under labels: 4 ("top up my card" and "top up on my card", when the similar 15 is under detail), 26 and 38 (what is needed to verify, and how to verify) and 65 (a top up that did not go through, and one that has not yet). Pair 59 (how identity is verified, and why) asks for another thing and could go under need. With all five moved, labels would still have 56 of 70, so the sentence on the page stands.
- The page does not say that nobody read the answers counted as right. The README does. One clause on the page would be fair, since "probably wrong less often" looks at one side only.
- The paper says its second model can run after the answer is given, and that it costs little. "There is a second cost" is true, but the README could add this.
- The README's "At the same number of wrong answers" should be "With no more wrong answers", as in its table.
- "In the middle one of the 100 halvings" suggests one halving for the whole row. Each figure has its own middle. "Each figure is the middle one of the 100 halvings" is exact.
- Take both pictures again after the fixes. They still show "moved from 1.00 down", "Large:" and "most stored ones had little to learn from".
- "Read all 70 pairs" points to the main branch, so it works only after the merge.
