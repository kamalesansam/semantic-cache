# Round 1, 2026-12-29

Looked at live in Chromium at 360, 390, 768, 1024 x 600 and 1280 x 800, with the line at 0.50, 0.90, 0.94, 0.97 and 1.00, by the slider, by the three buttons with the keyboard, and without script. Layout and marks were also measured at all 51 lines. The figures were counted again from public/data/questions.json with separate code. F1 to F5 are the failures listed under the verdict.

## Checklist

- **A1. FAIL.** Rule 44: three statements in the README are not true as written (F3, F4, F5). No other rule is broken.
- **A2. PASS.** The new styles use only the existing ink and paper tokens.
- **A3. PASS.** Goudy 400 and Radio Canada 400 and 600, sentence case, no italic, tabular figures, smallest text 13 px.
- **A4. FAIL.** Every number in the section is right, and so are the README's two tables. Three README sentences are not (F3, F4, F5).
- **A5. PASS.** Both strokes are the real tallies: my count equals results.json for both halves at all 51 lines.
- **B1. PASS.** Both pictures are in docs/specs/screenshots and show the section as it is live.
- **B2. PASS.** No sideways scroll at any size, gutters 16 px on a phone, each button 97 x 44 px.
- **B3. PASS.** No new links but the existing https ones, no `localStorage` in the source. Not tried inside a real in-app browser.
- **B4. PASS.** The section uses no viewport height.
- **C1. PASS.** The first script is 8.0 KB gzipped, against 6.4 KB in the last review. The budget was 2 KB more.
- **C2. PASS.** The section has no images.
- **C3. PASS.** Nothing in the section animates.
- **C4.** Measured elsewhere.
- **D1. PASS.** The drawing, the marks and the table are in the page at rest, also without script.
- **D2. PASS.** By the code: the section has no motion to reduce.
- **D3. FAIL.** The spec designs a state for two marks at one place, and it does not work (F1). Without script the figure stands at 0.90 and the buttons are disabled, as specified.
- **D4. PASS.** Only the three buttons react, with the shared text button style.
- **E1. FAIL.** F1 and F2 are open.
- **E2. FAIL.** At 390 px the hollow mark is almost gone at 0.94, the line the section is about (F1), and nothing says what the squares are (F2).
- **E3. PASS.** Headings, list, figure, buttons and table are sound, the focus ring is clear, focus stays on the pressed button, and the strokes differ by dash.
- **E4. PASS.** The section writes no data.
- **F1. FAIL.** Criteria 1 to 6 are met, but the spec's statement that both marks can be seen is not (F1). Criterion 7 is measured elsewhere.
- **F2. PASS.** No unfinished text or commented-out code in the change.
- **G.** Measured elsewhere.

## Acceptance criteria

1. **PASS.** The text says 5%, 0.94 and 4.4%. The table row says 5%, 0.94 and 4.4%, 13 of 293.
2. **PASS.** Each button set the slider, the rail, the day-book, the profile caption and both marks, at all five sizes.
3. **PASS.** Over all 51 lines no section heading, table or footer moved at any of the five sizes. Only the day-book's ruled line and rows change place, as designed.
4. **PASS.** The centre of each mark is within 0.02 px of its own stroke's point at every line.
5. **PASS.** One stroke is dashed and one is solid, and the key names both.
6. **PASS.** The text gives 3.7% at a target of 2%, and 512 of 1,000 halvings.
7. Measured elsewhere.

Told apart: yes. Beside each sibling's first screen, the canary paper, the ditto marks and the fixed dark rail belong to this page alone, and the new section keeps to them.

Refined: yes. The Goudy headline is light and bookish, the drawing is thin ink on paper, and nothing reads heavy, blocky or like a game.

## Verdict: FAIL

1. **F1. One mark hides the other where it matters most.** The hollow square has no fill and the same ink as the solid one, so on top of it, it disappears. At 1.00 only one solid square shows, at every size. The spec says both can be seen there. At 0.94, the line the section chooses, the hollow one is a 3 px sliver on a 390 px phone and looks like part of the solid one. Make the two sizes differ: for example a hollow square of 16 px with a solid one of 8 px drawn over it, so that the solid one sits inside the hollow one when they meet. Update the tokens, DESIGN.md and the spec, and look again at 0.94, 0.95 and 1.00 at 390 px. (D3, E1, E2, F1)
2. **F2. Nothing says what the squares are.** The key shows two strokes and no square. The caption says "At your line of 0.90" and does not point to the drawing. A reader who is not an expert has to guess. Put each square on its sample stroke in the key, and open the caption with it: "The squares mark your line, 0.90. The first half got ...". Check that the caption still fits its held space at 360 px. (E1, E2)
3. **F3. The README rounds the result up.** "A single threshold chosen this way keeps its promise about half of the time" is true at 5% (512 of 1,000) and at 10% (550). At 2% it is 358, about a third. Change it to "At 5% and 10%, a threshold chosen this way keeps its promise in about half of the splits. At 2% it does so in about a third, and only where the rule gave up on meaning and picked 1.00, which answers nothing but the same words." (A1, A4)
4. **F4. "The 1,000 extra seeds" are 999.** The halvings use seeds 1 to 1,000, and seed 1 is the split in the first table. Write "The seed of the first table (1), the three targets, the rule and the seeds of the 1,000 splits (1 to 1,000)". Correct "further" in the spec and in the comment in src/results.ts in the same way. (A1, A4)
5. **F5. The README gives the wrong date for its source.** It says results.json was written on 2026-12-28. The file now says 2026-12-29. Change the date. (A1, A4)

## Notes

- Counted again and equal: 1,560 and 1,520 questions, the three chosen lines, all six cells of the table, 512, 4.6%, 11.3%, and the README's 358, 550, 2.7%, 6.9%, 9.7% and 18.2%. The 1,000 splits are all different, and no kind of question is in both halves.
- The README's claim about 2% is true: all 358 splits that kept to it had picked 1.00. In 24 of those the second half got no answer from the cache at all, and the count takes that as kept. One clause in the README would be candid.
- That the seed, targets and rule were fixed before any figure was seen cannot be checked from the repo. The rule and its results came in one commit.
- The text can be followed, with three rough places. "The lowest one" does not say why lowest: add "because a lower line answers more". "Was put to it" is odd: "was then measured at that line". "In the middle one" needs an order: "Ranked from best to worst, the middle one had 4.6% wrong".
- "The promise" appears in the last paragraph without having been introduced. "The target is not a guarantee" would use the word the paragraph ends on.
- The drawing does not say that a lower line moves the squares to the right. A visitor finds out by moving it.
- "Move to 0.97" does not say which target it belongs to until the table below. At 360 px the third button wraps to a second row, which is tidy enough.
- After a button is pressed, a screen reader hears nothing new, because the caption is not a live region. The slider speaks its own value.
- The drawing is hidden from screen readers, and the figure's name is the caption for the visitor's line. The table carries the main result in text.
