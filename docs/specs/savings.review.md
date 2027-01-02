# Round 1, 2027-01-02

Looked at live in Chromium at 360, 390, 768, 1024 x 600 and 1280 x 800, and once without script at 390. Every figure in the section and in the README's "Time and money" was worked out again with separate Python code from results/results.json, results/time.json, results/causes.json and the price table. F1 to F4 are the failures listed under the verdict.

## Checklist

- **A1. FAIL.** Rule 44: two conclusions say more than the test shows (F3, F4). No other rule is broken.
- **A2. PASS.** The new styles use only existing tokens.
- **A3. PASS.** Goudy 400, Radio Canada 400 and 600, sentence case, no italic, nothing under 12 px in the section.
- **A4. FAIL.** The arithmetic is right throughout. What the figures stand for is not fully said (F3, F4).
- **A5. PASS.** Real counts, real timings and real list prices.
- **B1. PASS.** Both pictures are there and match the live page.
- **B2. PASS.** No sideways scroll at any of the five sizes, no table cell overflows, fields are at least 48 px and the button 44 px tall.
- **B3. PASS.** No new link scheme, and nothing is stored. Not tried inside a real in-app browser.
- **B4. PASS.** The section uses no viewport height.
- **C1. PASS.** The first script is 17.0 KB gzipped, against 15.4 KB in the last review: about 1.6 KB more, in a budget of 2.
- **C2. PASS.** No images.
- **C3. PASS.** Nothing in the section animates.
- **C4.** Measured elsewhere.
- **D1. PASS.** Everything is in the page at rest.
- **D2. PASS.** By the code: there is no motion to reduce.
- **D3. FAIL.** A refused entry changes the figures on its way to being refused (F1). Without script, the fields are read only, the button is hidden and the starting figures stand.
- **D4. PASS.** Only the button reacts, in the existing text button style.
- **E1. FAIL.** F1 and F2 are open.
- **E2. PASS.** The 390 px picture reads well from fields to sentence to table.
- **E3. PASS.** Each field has its label, its error is tied to it, aria-invalid is set, and the accent focus ring shows on all three fields and the button. Tab order follows the page.
- **E4. PASS.** The page writes no data, and entries are set as text.
- **F1. FAIL.** Criteria 1 and 5 are not met.
- **F2. PASS.** No unfinished text or commented-out code.
- **G.** Measured elsewhere.

## Acceptance criteria

1. **FAIL.** At rest every figure follows from the files and the fields. After a refused entry, the figures follow from a number that is in no field (F1).
2. **PASS.** The page states the rented machine, its cores, the model and the date of its price, and which figures are round numbers. The README links the price list and the run.
3. **PASS.** "Leaves a loss of $0.08" stands in the same sentence and weight as a gain, and the table uses a minus sign.
4. **PASS.** The section, both sentences and the table kept one height in 225 states at each of the five sizes: eight sets of entries, refused ones included, across the line.
5. **FAIL.** The text stays and the error says what fits, but the figures change (F1).
6. **PASS.** Labels, 48 px or more, and a visible ring. At 768 and 1024 the heights are not equal (F2).
7. Measured elsewhere.

Told apart: yes. Beside the seven siblings, the canary paper, the olive rail and the Goudy headline belong to this page alone.

Refined: yes. A light old-style headline over quiet sans figures and hairlines. It reads as a ledger, not as a game.

## Verdict: FAIL

1. **F1. A refused entry changes the figures.** Each key pressed is taken as an entry while it still fits. Type 5000 for 1,000 calls: the error appears, yet the sentence now says that $165.10 of calls are saved, which is the figure for $500. "3,20" is refused and leaves the figures at $3. "1e3" leaves them at $1. 2500 for a wrong answer leaves them at $250. Nothing on the page says which number is in use. In src/main.ts, keep the last entry that was accepted on leaving the field or on Enter, and go back to it when an entry is refused. Redraw then. Add a test that types key by key, since filling the field in one step hides this. (D3, E1, F1, criteria 1 and 5)
2. **F2. The three fields do not line up at 768 and 1024 px.** The first label breaks into two lines there. Its box starts 13 px lower than the other two and is 48 px tall, while theirs stretch to 55 px. In src/styles/page.css, keep the boxes at one height and on one line, for example with `align-content: end` on `.cost` or a shorter first label. Check that the error lines still align. (E1)
3. **F3. The section does not say that its savings belong to this test.** "Every 1,000 questions save $1.06" reads as a forecast for the reader's own app. It holds for a test in which 38 of the 77 kinds of question were kept out of the cache on purpose, and in which the cache was already full. Another share of repeated questions gives other money, another best line and another break-even time. An earlier section explains the test, but this one is where a reader puts in their own prices and takes an answer away. The sums also count the model's own answers as always right. Add both to the last paragraph and to the README's "Left out", and say "of this test" in the table's caption. Update the spec. (A1, A4)
4. **F4. "If a mistake costs you a dollar, the line that leaves the most is 1.00" hides how little it leaves.** It leaves half a cent for every 1,000 questions, from 5 hits in 3,080, and it adds 5.4 s of waiting. The README goes further: "only the exact words still pay". The honest conclusion is that at a dollar a mistake this cache is not worth running on these questions. Say so on the page and in the README, with the half cent. (A1, A4)

## Notes

- **Figures worked out again.** All five rows of the table, the 22.7 wrong answers, 14.5, $0.046, 0.94 with $0.19, 101 calls, and the README's four models all match. The four prices match OpenAI's list as read today, and 600 tokens in with 200 out at $2 and $10 a million is $3.20 for 1,000 calls.
- The break-even time is 21.2 ms. "About 22" is rounded up, which is safe after "longer than", but "about 21" is nearer. It rests on the average lookup of 7.0 ms, and the page names only the middle one, so a reader cannot repeat the sum.
- **scripts/time.ts measures what it says.** It times `lookup` of the real class from call to answer: the exact words, the embedding, the exact words again, then every stored vector. It warms up first and runs one lookup at a time. The 5 questions in the exact words of a stored one skip the embedding. They count in the whole lookup and not in its two parts, as the type says. The run was a pull request run that passed, on the commit before this one.
- "One answer in 14.5 is wrong" means answers from the cache. Two words would settle it: "one cached answer in 14.5".
- In the README's table of models, gpt-6-luna has 1.00 as its best threshold at five cents. It leaves $0.0003 for 1,000 questions. The page would say that no line leaves a cent, and the README should too.
- The README's Design paragraph lost a comma after "for the learned ones".
- The button still offers "Move to 0.94" when the line is already there.
- The sentence at the line is a live region, so a screen reader may read all of it at each step of the slider. Not tried with one.
- The dollar sentence and $0.046 are fixed text. They do not follow the fields, and only the second says so.
- After a reload the fields and figures go back to the start together. Moving the line with an error showing keeps the error and the text.
- All 77 tests, the type check, the linter and the format check pass. The tests cover the sums well, and none covers the fields.

# Round 2, 2027-01-02

Looked at live again, on the new build, at 360, 390, 768, 1024 x 600 and 1280 x 800. Entries were typed key by key into all three fields and ended with Tab or Enter.

## The four failures of round 1

1. **F1. Fixed for the figures.** 5000, "3,20", "1e3", "-5", an empty field, 601, "2,5", "abc", 2500, "0,05" and 1001 were each refused, and the figures went back to the last entry that was finished. After 12.80 was taken, a refused 5000 went back to $12.80. Moving the line in the middle of an entry uses the kept figure too. The error itself can still go missing (F5).
2. **F2. Fixed.** At 768, 1024 and 1280 px the three boxes start at the same height and are 48 px tall.
3. **F3. Fixed.** The caption says "of this test". A new paragraph says that the cache was full from the start, that about half of the kinds of question were kept out (38 of 77), and that the model is taken as always right. The README and the spec say the same.
4. **F4. Fixed.** The page says that 1.00 leaves less than a cent and adds waiting, and that the cache is then hardly worth having. My count is $0.0052 and 5.4 s, as in the README. The build stops if this is no longer so.

## Checklist lines that failed before or could have changed

- **A1. PASS.** Rule 44 is met, and nothing new is broken.
- **A2. PASS.** No new colour or spacing step.
- **A4. PASS.** The new figures are right: an average of 7.0 ms, 33.0% answered, and 21.2 ms to break even. Page, spec and README agree.
- **B1. PASS.** Both pictures were taken again and match the live page.
- **B2. PASS.** No sideways scroll at any of the five sizes.
- **C1. PASS.** The first script is 17.0 KB gzipped, still about 1.6 KB more than before the section.
- **C4.** Measured elsewhere.
- **D3. FAIL.** An entry that does not fit can stand with no error (F5).
- **E1. FAIL.** F5 is open.
- **E2. PASS.** The 390 px picture still reads well. The last text is now three short paragraphs.
- **E3. FAIL.** In the case of F5 the field also tells a screen reader that the entry is valid.
- **F1. FAIL.** Criterion 5 is not fully met.
- **G.** Measured elsewhere.

## Acceptance criteria that failed before or could have changed

1. **PASS.** The figures follow from the files and from the last accepted entries.
4. **PASS.** One height in 225 states at each of the five sizes.
5. **FAIL.** The text stays and the figures hold, but the error can be missing (F5).
6. **PASS.** All three fields are 48 px tall at every size, with labels and a visible ring.

Told apart: yes, as in round 1. Refined: yes, as in round 1.

## Verdict: FAIL

1. **F5. The same refused entry, typed a second time, gets no error.** Type 5000 for 1,000 calls and press Tab: the error shows. Go back, delete the last 0, type it again and press Tab or Enter. The field holds 5000, the error is gone, aria-invalid is "false", and the figures are for $3.20. The browser sends no `change` event when a field is left with the text it had on entering, and the error was cleared at 500. In src/main.ts, check the entry on `blur` and on the Enter key instead of on `change`. Test this at the level of the page or by hand, since tests/entry.test.ts cannot see it. (D3, E1, E3, F1, criterion 5)

## Notes

- This was there in round 1 as well, and I missed it then.
- With a dollar in the third field, the sentence says "with $0.01", while the text below says "less than a cent". Both come from $0.0052, and the first is rounded up. Not wrong, but a careful reader may stop at it.
- The other notes of round 1 are settled: the average is named, "one cached answer", gpt-6-luna's row, and the comma. The button at the best line and the live region stay as they are on purpose.
- All 80 tests, the type check, the linter and the format check pass. The three new tests cover the keys on the way to a refused entry.

# Round 3, 2027-01-02

A narrow round on the new build: F5, the changed sentence, and the heights.

1. **F5. Fixed.** In each of the three fields a refused entry was typed, left, and then typed to the same text again, leaving by Tab, by a click elsewhere and by Enter. The error, aria-invalid and the kept figures were right all 18 times. A good entry after it cleared the error and was counted. Pressing the "Move to" button with a refused entry in the field shows the error and still moves the line.

- **The changed sentence. PASS.** "It leaves about half a cent for every 1,000 questions": my count is $0.0052. Page, spec, README and the 390 px picture agree, and the build stops if it is no longer so.
- **D3, E1, E3, F1. PASS.** F5 is closed, and no other finding is open.
- **B2. PASS.** One height in 225 states at each of the five sizes, and no sideways scroll.
- **C1. PASS.** The first script is 17.1 KB gzipped, about 1.7 KB more than before the section, in a budget of 2.
- **C4 and G.** Measured elsewhere.
- **Criterion 5. PASS.** The text stays, the error says what fits, and the figures hold. Criteria 1 to 4 and 6 pass as before. Criterion 7 is measured elsewhere.

## Verdict: PASS

C4, G and criterion 7 are not part of this verdict, since they are measured elsewhere.

## Notes

- All 80 tests, the type check, the linter and the format check pass. No test covers the blur and Enter handling in src/main.ts, so a later change could bring F5 back unseen.
