# Round 1, 2026-12-31

Looked at live in Chromium at 360, 390, 768, 1024 x 600 and 1280 x 800, with the line at 0.50, 0.80, 0.90, 0.94 and 1.00 by the slider, and once without script at 390. Layout, bars and totals were also measured at all 51 lines at the five sizes, with the slider moved by the keyboard. The figures were counted again with separate Python code from the questions and the full-precision vectors: every size and age limit at 0.90 and at ten other lines, and oldest-first at every size. F1 to F5 are the failures listed under the verdict.

## Checklist

- **A1. FAIL.** Rule 44: a sentence on the page (F1), one in the README (F2) and two in the spec and the script (F5) are not true as written. No other rule is broken.
- **A2. PASS.** The new styles use only the existing ink and quiet tokens.
- **A3. PASS.** Goudy 400 and Radio Canada 400 and 600, sentence case, no italic, tabular figures, smallest text 13 px.
- **A4. FAIL.** Every number in the section and in the README's new part is right. Two sentences are not (F1, F2).
- **A5. PASS.** The bars, totals and table are the real counts. All 14 runs I counted at 0.90, and 90 at other lines, match replay.json exactly.
- **B1. PASS.** Both pictures are in docs/specs/screenshots and show the section as it is live.
- **B2. PASS.** No sideways scroll at any size or line, gutters 16 px on a phone. The section adds no control.
- **B3. PASS.** No new link and no storage in the change. Not tried inside a real in-app browser.
- **B4. PASS.** The section uses no viewport height.
- **C1. PASS.** The first script is 15.4 KB gzipped, against 8.0 KB in the last review. The budget was 9 KB more.
- **C2. PASS.** The section has no images.
- **C3. PASS.** Nothing in the section animates.
- **C4.** Measured elsewhere.
- **D1. PASS.** Strips, table and text are in the page at rest, also without script.
- **D2. PASS.** By the code: the section has no motion to reduce.
- **D3. PASS.** At 1.00 the strips are empty but for the foot line and the totals say 0.0% or 0.1%. Without script the figures stand at 0.90.
- **D4. PASS.** Nothing in the section reacts to hover or press.
- **E1. FAIL.** F3 and F4 are open.
- **E2. FAIL.** At 390 px the table does not say what its percentages are (F3), and the line the caption points to is hard to see (F4).
- **E3. FAIL.** The faint line has 1.24:1 on the paper (F4). Headings, list, figure, table headers and caption are sound.
- **E4. PASS.** The page section writes no data. The cache refuses limits that keep nothing.
- **F1. FAIL.** Criteria 1 to 5 are met and 6 is measured elsewhere, but the spec's own text is not what shipped (F5).
- **F2. PASS.** No unfinished text or commented-out code in the change.
- **G.** Measured elsewhere.

## Acceptance criteria

1. **PASS.** The five totals equal the table's middle column at all 51 lines, at all five sizes.
2. **PASS.** Bars and table change together, and no heading, strip, cell, paragraph or footer moved by any amount over the 51 lines at the five sizes.
3. **PASS.** Each strip has 13 places, and every bar's height is its count in replay.json at all 51 lines. A count of zero draws no bar, as the spec says.
4. **PASS.** The last paragraph says that the order is a shuffle and that the good of forgetting is not shown.
5. **PASS.** By the code: both claims are checked at every line and a false one stops the build. A test covers the first. Both hold in the data.
6. Measured elsewhere.

Told apart: yes. The canary paper, the fixed dark rail and the Goudy headline belong to this page alone, and the new section answers to the rail like the others.

Refined: yes. The headline is light and bookish and the drawing is flat ink on paper. The strips are at their heaviest at 0.50, where they fill with ink, but they still read as a printed chart and not as a game.

## Verdict: FAIL

1. **F1. A sentence on the page is false at the lowest lines.** "In this run every kind of question gets stored sooner or later" follows a table that moves with the line. At 0.50, 0.51 and 0.52, with room for 300 or more or no limit, only 76 of the 77 kinds are ever stored: the last kind is always given another kind's answer. At 0.90 all 77 are stored under every limit. Tie the sentence to that line: "at 0.90 every kind of question gets stored sooner or later in this run", with the line filled by the build. The README's sentence is under a table for 0.90 and can stay. (A1, A4)
2. **F2. An answer past its time can be given.** The README says it never is. `Shelf.expire` stops at the first item still in time and relies on the items being in order of time, but the default clock is `Date.now`, which can step back. I stored one answer at 1000, set the clock to 0, stored a second, and asked at 600 with a ttl of 500: the second, 600 old, was given. Make the shelf's clock never run backwards for its order, or check every item when the clock has stepped back, and add this case as a test. If the code stays as it is, say in the README and in the comment on `now` that the clock must not go back. (A1, A4)
3. **F3. The table does not say what it counts.** A cell reads "3.0%" and "2.0% wrong". Nothing says that the first is the share of all questions answered from the cache, or that the second is a share of those answers. The caption says that questions are forgotten, when answers are. A limit on age has not been introduced before the table, and "an expiry" appears in the last paragraph with no meaning given. Change the caption to: "The same questions, with a limit on how many answers are kept, or on how long each one is. The first figure is the share answered from the cache. Under it is how many of those answers were wrong." In the last paragraph write "a limit on age only costs here". (E1, E2)
4. **F4. The faint line is too faint to be the scale.** The caption tells the reader that this line means every question answered, so it is needed to read the bars. It is 12% ink on the paper, 1.24:1, where 3:1 is the least for a part of a drawing. On a phone it also looks like a rule under the name. Draw it in the ink, thin and dashed, and change the caption to "The dashed line over each strip". Update DESIGN.md. Hairlines that only separate rows can stay quiet. (E1, E2, E3)
5. **F5. The spec and one comment say things that are not so.** The spec's text for the two last paragraphs is not the text on the page. Its sentence that a limit on age "costs more than a limit on size at every line" is false: the two are equal at 1.00 for all four limits, and at 0.98 and 0.99 for some. Copy the page's final text into the spec. The first comment in scripts/replay.ts says that every question of BANKING77 arrives once. 13,000 of the 13,083 do. (A1, F1)

## Notes

- Counted again and equal at 0.90: room for 1,000 gives 2,623 and 83 wrong. No limit gives 5,311 and 150 wrong, holding 7,689. An age of 1,000 gives 2,092 and 67 wrong. Oldest-first at 1,000 gives 2,359. The README's 107 and 551, 84.7%, and the levelling off in the second thousand are right.
- `npm run replay:check` reproduced the file with a largest difference of 0, in 9.8 s here. That run also covers the 100 shuffles (2,547 to 2,736), which I did not count with my own code. All 54 tests, the type check and the linter pass.
- The cache held up otherwise. 150 random runs with 60 callers at once, small limits, short lives, failed calls and re-storing gave no wrong answer, never went over the limit, and left the rows, the index, the exact keys and the shelf in step. Storing a question again renews it and evicts nothing.
- Not new in this change: at a threshold of exactly 1, fifty askers of the same words with an embedder of uneven speed made two model calls, not one. A question compared with itself can come out just under 1, and `ask` does not look for the exact words again after embedding. A second look there would close it.
- `VectorIndex.remove` writes into the array given to the constructor, so a caller who passes one sees its rows change. The cache does not pass one. A word in the comment, or a copy, would do.
- The README says that the two check commands "compare" and "changes nothing". It should be "change nothing".
- The branch's push record fits the claim that the rules came first: they were pushed at 13:07:01 and the results were committed at 13:10:44. That no earlier run was made cannot be checked.
- With name, drawing and total in a row, the wide strips are laid out like the lanes of a sibling's drawing. Paper, bars and rail keep the two pages apart.
- The figures in the two paragraphs stay at 0.90 while the table moves. The first one says so.
- The bars are hidden from screen readers. The totals and the table carry the result in text, but not the rise over the thousands.

# Round 2, 2026-12-31

Looked at live again, on the new build, at 360, 390, 768, 1024 x 600 and 1280 x 800, with the line at 0.50, 0.80, 0.90, 0.94 and 1.00, and without script at 390. Layout, bars and totals were measured again at all 51 lines at the five sizes, by the keyboard.

## The five failures of round 1

1. **F1. Fixed.** The sentence now says "At 0.90, every kind of question gets stored sooner or later in this run". It keeps 0.90 when the slider moves, and it is true there under every limit.
2. **F2. Fixed.** The case of round 1 now gives a miss. I then ran the shelf against a simple model that checks every item, for 800,000 random steps with the clock set back 133,379 times, with and without a size limit, with use, re-storing and eviction. No step differed. The random runs with 60 callers at once also stayed clean. The new test covers the case.
3. **F3. Fixed.** The caption says what the two figures are and names both kinds of limit. "An expiry" is gone from the page's text.
4. **F4. Fixed.** The line over each strip is dashed and in the ink, 11.09:1 on the paper. It no longer looks like a rule under the name, and the caption calls it the dashed line. DESIGN.md says the same.
5. **F5. Fixed.** The page's three paragraphs and two captions were compared with the spec by script, and all five agree word for word. The comment in scripts/replay.ts says 13,000 of the 13,083.

## Checklist lines that failed before or could have changed

- **A1. PASS.** Rule 44 is met. Nothing new is broken.
- **A2. PASS.** The dashed line uses the ink token, and the caption's space is a step of the scale.
- **A3. PASS.** Families, weights and sizes are unchanged.
- **A4. PASS.** The reworded sentences are true, and the README's grammar is corrected.
- **A5. PASS.** Every bar equals its count in replay.json at all 51 lines.
- **B1. PASS.** Both pictures were taken again and show the dashed lines and the new caption.
- **B2. PASS.** No sideways scroll at any size or line.
- **C1. PASS.** The first script is 15.4 KB gzipped, as in round 1.
- **C4.** Measured elsewhere.
- **D3. PASS.** The states at 1.00 and without script are as in round 1.
- **E1. PASS.** The findings of round 1 are closed.
- **E2. PASS.** At 390 px a reader who does not know the field can tell what the bars, the dashed line and both figures in a cell mean.
- **E3. PASS.** The line that serves as the scale is now well over 3:1.
- **F1. PASS** for criteria 1 to 5. Criterion 6 is measured elsewhere.
- **F2. PASS.** No unfinished text or commented-out code.
- **G.** Measured elsewhere.

Criteria 1, 2 and 3 were measured again: the totals equal the table's middle column at all 51 lines, nothing moves at any size, and every bar has its height. Criteria 4 and 5 are unchanged. The replay is reproduced with a largest difference of 0, so the change to the shelf moved no figure. All 55 tests, the type check and the linter pass.

Told apart: yes, as in round 1. Refined: yes. The dashes are thin and add no weight.

## Verdict: PASS

## Notes

- Age is judged by the clock. An answer stored before the clock was set back lives longer in real time, by as much as the clock was set back. The new test expects this. One clause in the comment on `now` would be candid, and a clock that never goes back avoids it.
- After a clock was set back, the shelf looks at every item on each call until it has been empty once, even when the old items are long gone. With 10,000 answers that took about 0.04 ms a call here, so it is no matter at this size.
- At 1280 px the table's caption runs the full width of the table, longer than the paragraphs around it. It is two lines and reads well enough.
- The threshold of exactly 1 and `VectorIndex.remove` are filed as issue #11 and were left out of this round.
