# Round 1, 2026-12-28

Looked at live in Chromium at 360, 390, 768, 1024 x 600 and 1280 x 800, with the line at 0.50, 0.80, 0.90, 0.95 and 1.00. F1 to F10 are the failures listed under the verdict.

## Checklist

- **A1. FAIL.** Rule 19: `.entry-text` has a gap of 2px that is not a step of the scale (F10). Rule 44: two statements about the data have no source (F1, F2). No other rule is broken.
- **A2. PASS.** page.css and tokens.css use only the DESIGN.md colours, and check_look.py reports only notes for this project.
- **A3. PASS.** Sorts Mill Goudy 400 and Radio Canada 400 and 600, sentence case, no italic, tabular figures, smallest text 13 px.
- **A4. FAIL.** Several sentences are untrue, unsupported or contradict each other (F1 to F6).
- **A5. PASS.** Real questions, real measurements and the real model. A typed question got three neighbours from the data.
- **B1. PASS.** Both pictures are in docs/specs/screenshots.
- **B2. PASS.** No sideways scroll at 360 or 390, gutters 16 px, every focusable control at least 44 px high.
- **B3. PASS.** Only https links, no `localStorage` in the source or the first script. Not tried inside a real in-app browser.
- **B4. PASS.** The only viewport height is `100svh` on the 404 page.
- **C1. PASS.** The first script is 6.2 KB gzipped of 30. The questions are 174 KB gzipped, as budgeted.
- **C2. PASS.** The page has no images. The 404 picture is AVIF with a WebP fallback.
- **C3. PASS.** The ditto marks animate opacity and scale, buttons transform only.
- **C4.** Not in this review.
- **D1. PASS.** Nothing waits for a scroll. The ditto marks are written in on load.
- **D2. PASS.** With reduced motion the marks have no animation and are there from the start.
- **D3. FAIL.** Every state was reached and says something useful, but an exact match moves the page (F7).
- **D4. PASS.** Hover and press only on buttons and links.
- **E1. FAIL.** This pass over the interface left F7, F8, F9 and F10 open.
- **E2. FAIL.** At 390 px a lookup shows its answer out of sight (F8), and the profile hides the rows at the line (F9).
- **E3. FAIL.** Labels, headings, lists and the table are sound, and the focus rings are clear, except that the slider's ring loses its bottom edge on a phone (F10).
- **E4. PASS.** The page writes no data, and question text is escaped. The security pass is separate.
- **F1. FAIL.** Criterion 8 is not in this review, and the fixed space for the steps that the spec promises does not hold (F7).
- **F2. PASS.** No unfinished text or commented-out code found.
- **G.** Not in this review.

## Acceptance criteria

1. **PASS.** The first screen shows the promise and three rows at 390, and the promise and five full rows at 1280.
2. **PASS.** Figures, rows, rule and captions change together. No heading, table or footer moved at 390 or 1280 at any of the five lines.
3. **PASS.** The rail gave 16.2 and 4.0, 33.0 and 6.9, 45.1 and 13.7, 57.1 and 23.1, 79.1 and 40.3 percent, equal to the table.
4. **PASS.** "How do I freeze a lost card before my holiday?" got three neighbours and 0.74 under the line once the model was in.
5. **PASS.** Empty, waiting, slow, model error and questions error were all reached, and the text stayed in the field.
6. **PASS.** The last links stand clear of the rail at all five sizes.
7. **PASS.** With 300 letters in one word the page stays 360 px wide.
8. Not in this review.

Told apart: yes. Beside the seven siblings, the canary paper, the ditto marks, the ruled line and the fixed dark rail belong to this page alone.

Refined: yes. The Goudy headlines read light and bookish, and nothing reads heavy, blocky or like a game.

## Verdict: FAIL

1. **F1. The questions' origin is claimed without a source.** "Questions that people sent to a bank's support desk" and "real questions" say that customers sent them. The paper says only "customer service queries", and the dataset card on Hugging Face lists the language creators as expert-generated and leaves the source blank. Change to "5,035 banking support questions from a public dataset, BANKING77", and drop "real" from the day-book caption and the meta description. Correct the comment in scripts/source.ts too. (A1, A4)
2. **F2. "People who read both" did not happen.** The data labels each question by itself. Nobody compared the pairs. Change step 3 to "Both carry the same label in the data, so the stored answer is right." and "The data labels them differently, {need} and {need}, so the stored answer would be wrong." Also say once, beside the labels paragraph, that the data holds questions and labels but no answers, so "right" means that the labels match. (A1, A4)
3. **F3. The wrong share depends on how the test was built, and the page does not say so.** At 0.90, 54 of the 70 wrong answers come from questions whose need was left out of the cache. Only 16 come from the rest. Add that to the "Every second need" paragraph, filled from results.json, and say that another split would give another share. Open the paragraph in plain words: "The 77 kinds of question were split. The cache holds 39 of them and has never seen the other 38." (A4)
4. **F4. The eight rows are picked by hand, and the caption hides it.** scripts/eval.ts says so in a comment. At 0.90 one reused row in three is wrong, against 6.9% in the test. Change the caption to "Eight of the 3,080 test questions, picked to show each outcome, the most alike first." (A4)
5. **F5. The top of the slider contradicts the text.** At 1.00, labelled "the same words", the page reports 2 answers from the cache. Further down it says 5 questions had been asked in the same words, and step 1 answers those at any line. Three of the five measure 0.9999. Count exact matches as answered at every line in the eval, so that 1.00 gives 5. (A4)
6. **F6. Two captions read as mistakes.** "0.90 is over your line of 0.90" appears for any likeness from 0.90 up to 0.91, which is 77 test questions at the starting line. When the two print alike, write "0.90 reaches your line of 0.90". At 0.50 the caption says "1 right answers never given". Handle one: "1 right answer never given". (A4)
7. **F7. An exact match moves the page.** Typing "My card was stolen" leaves one row in step 2, and everything below jumps up by 122 px at 360, 390 and 768, 93 px at 1280 and 48 px at 1024. Give `#step-nearest` the height of three rows. (D3, E1, F1)
8. **F8. On a phone the answer lands out of sight.** After "Take a test question" at 390 x 844 the neighbours start at 756 px and the verdict at 1,005 px, but the rail begins at 728 px. Only the text in the field seems to change. After a lookup, scroll the steps into view when step 3 is below the rail, without animation. (E1, E2)
9. **F9. The rule hides the bars it is about.** With its paper edges it is 7 px high on rows of 6 px. At 0.90 it covers most of the two rows that touch the line, 172 questions, and looks like one more full solid bar, under a text that says every question is in the drawing. Open a gap in the drawing at the line, or draw the rule thinner between two rows and extend it past the bars. (E1, E2)
10. **F10. Two small faults.** On a phone the slider ends 1 px above the window's edge, so its focus ring loses the bottom side: leave at least 4 px under it. Replace the 2px gap in `.entry-text` with a step of the scale, or add the step to DESIGN.md. (A1, E1, E3)

## Notes

- All other figures in the copy match results.json: 3,080, 5,035, 1,520, 5, 947, 70, 528, 1,535, 961 and 1,017.
- The PIN example is true: the two questions carry different labels at 0.99. The starting line is a fixed constant, and CI does run the eval check on pull requests.
- The table's percentages have two bases: all questions, then answers given. A word in each header would help.
- "Sent to the model needlessly" is clear only to a reader who knows that the stored answer would have been right.
- The phone rail does not show what 1.00 and 0.50 mean. The upright one does.
- The profile has no scale for the length of a bar.
- After loading, "Loaded" still looks like a button and underlines on hover.
- The spec does not list the sentence "The words are the same, so the cache gives the stored answer." Add it.

# Round 2, 2026-12-28

Looked at live at 360, 390, 768, 960 x 600, 1024 x 600 and 1280 x 800, with reduced motion on and off, and with the line at nine places from 0.50 to 1.00.

## The ten failures of round 1

1. **F1. Fixed.** The page now says "banking support questions from a public dataset, BANKING77". "Real" is gone from the caption and the description, and the comment in scripts/source.ts is corrected.
2. **F2. Fixed.** Step 3 speaks of the dataset's labels, and the page says that the dataset holds questions and no answers.
3. **F3. Fixed.** The page gives 39 of 77 kinds, 1,520 questions and 54 of the 70 wrong answers. I counted the 54 again from the data and got the same.
4. **F4. Fixed.** The caption says the eight were picked to show each outcome.
5. **F5. Fixed.** At 1.00 the rail and caption count 5 answers, the same 5 the text names. My own count with exact matches included equals results.json at seven lines.
6. **F6. Fixed.** "0.90 is on your line of 0.90", "1 right answer never given" and "1 wrong one" all read correctly.
7. **F7. Fixed.** An exact match, a waiting question, a word of 300 letters and the eight longest pairs of labels left the page's height unchanged at every size tried.
8. **F8. Fixed.** After a lookup all three steps are in view above the rail at every size, with and without reduced motion.
9. **F9. Fixed.** The rule lies in its own gap. At 0.50, 0.90 and 1.00 no row is covered, and pixel checks at 1x, 2x and 3x found every solid bar drawn.
10. **F10. Fixed.** The slider ends 9 px above the window's edge and its ring shows on all four sides. The 2px gap is gone.

## Checklist lines that failed before or changed

- **A1. PASS.** Rules 19 and 44 are met. Nothing new is broken.
- **A2. PASS.** The new styles use only existing colours.
- **A4. PASS.** Every figure in the copy matches results.json, and each claim about the data now has a source.
- **B1. PASS.** Both pictures were taken again.
- **B2. PASS.** No sideways scroll at 360 with 300 letters, and the last links stand clear of the taller rail.
- **C1. PASS.** The first script is 6.4 KB gzipped.
- **D2. PASS.** With reduced motion the marks do not animate, and the steps come into view at once.
- **D3. PASS.** Empty, waiting, slow, both errors and loaded were reached. The text stayed in the field and nothing moved out of place.
- **E1. PASS.** The findings of round 1 are closed.
- **E2. PASS.** At 390 px the answer is in view after a lookup, and the profile reads clearly at the line.
- **E3. PASS.** The slider's ring is whole. When the load button goes away, keyboard focus moves to the question field.
- **F1. PASS** for criteria 1 to 7. Criterion 8 is measured separately.
- **C4 and G.** Not in this review.

## Acceptance criteria touched by the changes

1. **PASS.** Two or more rows show on the first screen at 390 and 1280.
2. **PASS.** No heading, table or footer moved at any of the nine lines.
3. **PASS.** The rail equals the table at all five lines.
4. **PASS.** Typed questions got three neighbours and a verdict from the loaded model.
5. **PASS.** As D3.
6. **PASS.** As B2.
7. **PASS.** As B2.
8. Not in this review.

README: its table, 5,035, 1,520, 54 of 70, 961, 72 and the exact-text count of 5 all match results.json. Its picture shows the current page.

Told apart: yes, as in round 1. Refined: yes, as in round 1.

## Verdict: PASS

## Notes

- At 1.00 the caption counts 5 answers over the line and the drawing shows no bar there, because its top row holds everything from 0.99 up. A few words would explain it.
- On a 1x screen a faint hairline from the row above shows just under the gap at 0.90. It is not visible at 3x.
- On a phone the question itself scrolls out of view when the steps scroll in. Repeating it above the steps would help.
- When a question is waiting, "The language model is loaded." is replaced at once by the answer. The spec reads as if it stays.
- The spec writes the table header as "Wrong of those", the page as "Wrong, of those".
- The phone rail still does not say what 1.00 and 0.50 mean.

# Round 3, 2026-12-29

The changes that settle the notes of round 2, on branch 6-review-notes. Looked at live at 360 x 740, 390 x 844, 768 x 1024, 1024 x 600 and 1280 x 800, beside the branch it is built on. Questions tried: one of two lines, one of 165 letters, two exact matches and a word of 300 letters. The language model was not loaded, so what happens after it loads was read in the code. F1 to F3 are the failures listed under the verdict.

## The notes of round 2

1. **The caption at 1.00. Fixed.** It reads "Over your line: 5 right answers, all in the same words. The top row counts them." That is true. It fits its space at every size and moves nothing.
2. **The hairline under the gap. Fixed.** On a 1x screen at 390 px the old page has it at all 49 lines from 0.51 to 0.99. The new page has none at any of the five sizes, and the bars beside the gap look the same as before.
3. **The question above the steps. Fixed at the five sizes.** After a lookup the question, the three steps and the whole verdict are in view, clear of the rail. Long questions are cut with an ellipsis after two lines, and the page's height never changed.
4. **The sentence about the model status. Not settled.** It does not describe what the page does (F2).
5. **The ends of the slider on the phone rail. Named, with a new fault.** Both ends read well and stand on the right sides, but the focus ring cuts through them (F1).

## Checklist lines that changed

- **A1. PASS.** No rule is broken by the change.
- **A2. PASS.** No new colour.
- **A3. PASS.** The ends of the slider are 13 px, the question 16 px.
- **A4. PASS.** The new caption and labels are true.
- **B1. FAIL.** Both page pictures are from 2026-12-28 and show the old rail and no "Asked" line (F3).
- **B2. PASS.** No sideways scroll with 300 letters, every control at least 44 px, and the last links end 32 px above the rail.
- **C1. PASS.** The first script is 8.1 KB gzipped of 30.
- **C3. PASS.** No new animation.
- **D2. PASS.** With reduced motion the answer comes into view at once.
- **D3. PASS.** Example, waiting, found and exact match keep the same space.
- **E1. FAIL.** F1 is open.
- **E2. PASS.** At 390 px the question and its verdict are in view together.
- **E3. FAIL.** The slider's ring is whole, but it covers the top of the two labels (F1).
- **F1. FAIL.** The spec's sentence on the status is not what happens (F2).
- **C4 and G.** Not in this review.

## Acceptance criteria touched by the changes

1. **PASS.** With the taller rail the first screen still shows the promise and three rows at 390, and five at 1280.
2. **PASS.** The table and the page's height stayed in place at 1.00, 0.99, 0.90 and 0.50.
4. Not tried again, because the model was not loaded.
6. **PASS.** The rail covers nothing at the end of the page at any of the five sizes.
7. **PASS.** The page stays 360 px wide with 300 letters in the field and above the steps.

Told apart: yes, as in round 1. Refined: yes, as in round 1.

## Verdict: FAIL

1. **F1. The focus ring cuts the new labels on the phone rail.** The labels start where the slider ends, and the ring reaches 4 px further. With keyboard focus, the tops of "0.50 anything goes" and "1.00 the same words" are gone at 360, 390 and 768. Leave at least 4 px between the slider and its labels, or draw the ring inside the slider's box. If the rail grows, measure again that the answer still fits above it at 360 x 740, where it now fits exactly. (E1, E3)
2. **F2. The spec's new sentence is not what the page does.** It says of the status "The language model is loaded." that, when a question is waiting, "its answer takes that place at once". The code empties the status line and writes the answer in the three steps. Change it to "When a question is waiting, it is looked up at once, so the status is empty again and the answer stands in the three steps." (F1)
3. **F3. The pictures of the page are out of date.** Take day-book-page-390.jpg and day-book-page-1280.jpg again. (B1)

## Notes

- On a shorter phone screen, 360 x 640, the last line of the verdict now lies under the rail after a lookup. Before this change it was just in view. At 375 x 667 it is still in view. The 24 px of empty space under a one-line question is where room could be found.
- The upright slider's ring touches its two labels lightly as well. It did so before this change.
- DESIGN.md does not describe the "Asked" line, and its motion table still says that the page scrolls to the steps. One line for each would keep it complete.
- The issue also asks that the page probe still passes. It was not run in this review.

# Round 4, 2026-12-29

Looked at live at 360 x 740, 390 x 844, 768 x 1024, 1024 x 600 and 1280 x 800, with keyboard focus on the slider at 0.50, 0.70 and 1.00.

## The three failures of round 3

1. **F1. Fixed.** Both rings now lie inside the slider's 44 px, so they end where the labels begin. Both labels are whole at every size, on the phone rail and beside the upright slider. At either end the thumb covers a short piece of the ring, and the rest of it stays clear.
2. **F2. Fixed.** The spec says that the status is emptied at once and the answer is written in the steps, which is what the code does.
3. **F3. Fixed.** Both pictures show the page as it is live, with the named ends, the "Asked" line and the section on choosing the line.

DESIGN.md now describes the ring inside the 44 px, the "Asked" line and the scroll to the question and its steps. All three match the page.

Nothing else changed: the only code in the difference is the two ring offsets. The rail's size, the page's height, the place of the answer after a lookup and the end of the page measure the same as in round 3.

## Checklist lines that failed before

- **B1. PASS.** Both pictures were taken again.
- **E1. PASS.** The findings of round 3 are closed.
- **E3. PASS.** The ring is visible in two tones and covers no text.
- **F1. PASS** for criteria 1, 2, 6 and 7, which the changes touch. The builder reports that the page probe passes at all five widths with the model loaded at 390, which covers criterion 4. I did not run it.
- **C4 and G.** Not in this review.

Told apart: yes, as in round 1. Refined: yes, as in round 1.

## Verdict: PASS

## Notes

- At 360 x 640 the last line of the verdict still lies under the rail after a lookup.
- DESIGN.md calls "Asked" "one line" and then "two lines at most". "One sentence" would read better.
