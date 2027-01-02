# DESIGN.md: semantic-cache

Sources of truth, in order: the owner's design rules (45 numbered "never" rules and a review checklist, kept outside this repo), then `results/results.json`, which every number on the page comes from. If this file and a source disagree, the source wins and this file is fixed.

Add to this file first, then use. A colour, size, spacing step or radius that is not here does not exist.

## 1. Visual theme and atmosphere

An office day-book. A clerk who writes the same entry twice puts a ditto mark, and a semantic cache does the same: when a new question means what an old one meant, it writes ditto and gives the old answer. The page lives on canary paper, the yellow second sheet offices kept for carbon copies, in olive-black ink. The dark ground is one rail that never leaves the screen and holds the page's one control. A visitor will remember moving the line and watching right answers turn into wrong ones. Dry, exact, clerical, warm, candid.

## 2. Colour palette and roles

| Token | Value | Role |
| --- | --- | --- |
| `--page` | #f3eecb | the paper, and text on the rail |
| `--dark` | #30331a | the ink, and the rail |
| `--accent` | #7435c4 | primary button and focus ring only: the violet of copying pencils |
| `--on-accent` | #f3eecb | text on the primary button |
| `--skeleton` | 12% ink in paper | hairlines between rows |
| `--skeleton-dark` | 40% paper in ink | the slider's track on the rail |

Measured: ink on paper 11.09:1, button text 5.87:1, accent on paper 5.87:1, accent on the rail 1.89:1. So primary buttons sit on the paper, and the focus ring is two-tone on the rail.

Right and wrong are never a colour. Solid is right, hollow is wrong, and the verdict is in words beside it.

## 3. Typography

| Job | Family | Weight | Bytes |
| --- | --- | --- | --- |
| voice: h1, h2 | Sorts Mill Goudy | 400 | 21,960 |
| fittings: everything else | Radio Canada | 400 | 11,632 |
| | | 600 | 12,008 |

45,600 bytes in all, from Fontsource 6, latin subsets. The voice revives Goudy Old Style of 1915, from the years when offices ran on day-books. Cap height and x-height: 0.713 and 0.442 for the voice, 0.690 and 0.515 for the fittings. The voice has no tabular digits, so it never sets a number. Radio Canada's digits are tabular by default.

| Token | Phone to laptop | Leading | Use |
| --- | --- | --- | --- |
| `--fs-h1` | 38 to 68 | 1.04, tracking -0.015em | the promise |
| `--fs-h2` | 30 to 46 | 1.08, tracking -0.01em | section headlines |
| `--fs-figure` | 28 to 44 | 1, weight 400 | the line's value on the rail |
| `--fs-standfirst` | 18 to 21 | 1.4 | under the promise |
| `--fs-prose` | 17 to 18 | 1.5 | paragraphs, 34rem wide |
| `--fs-label` | 14 | 1.4 | captions, table, verdicts, the rail |
| `--fs-small` | 13 | 1.4 | axis labels, the credit |

Questions in the day-book are 16 px at 600, stored ones 16 px at 400. Fallbacks are Georgia and Arial with overrides from the owner's font_metrics.py. Only the voice is preloaded.

## 4. Component stylings

- **Rail.** Dark ground. Phone: along the bottom, `--bar` tall plus the safe-area inset. Wide: `--rail` wide at the left edge, the full height. It holds the line's value, two figures and the slider with its two ends named.
- **Slider.** A native range input, 44 px across, a 2 px track in the quiet tone and a square-cornered thumb in paper, 12 by 32 px, laid across the track. Focus: a paper ring inside the accent ring, both inside the 44 px.
- **Ditto mark.** Two slanted strokes, 2.5 px, drawn. Reused and right: the mark. Reused and wrong: the mark with a stroke through it. Sent to the model: no mark, an empty cell.
- **Day-book row.** Mark, the two questions, likeness, verdict. Hairlines between rows. The ruled line is a 3 px stroke across the whole book with its value at the right end.
- **Profile.** One 6 px row for each hundredth of likeness from 0.99 down to 0.35. Right is a solid bar from the axis, wrong a hollow bar that follows it. Each question has the same width. The drawing opens a 17 px gap at the line, and the ruled line lies in the gap, so it covers no row.
- **Curve.** Answers given across, the wrong share of them up, one 2 px stroke for each half of the questions: dashed for the half that chose, solid for the half that checked. `--curve` tall. A square on each stroke marks the visitor's line: hollow and 16 px on the dashed one, solid and 8 px on the other, so that the solid one lies inside the hollow one where they meet. The key shows each square on its stroke.
- **Curve of the learned lines.** The same drawing with one solid stroke for every single line and a hollow 16 px square for each target of the learned ones, its target over it in 13 px. It does not answer to the rail, since both methods set their own line.
- **Strips.** One for each size of cache, one under the other: 13 solid bars, one for each thousand questions, as tall as the share answered. `--strip` tall, on an ink hairline, with a dashed ink hairline at the top where every question would be answered. The name and the total stand over the bars on a phone and beside them in the wide layout.
- **Asked.** One sentence above the steps with the question that was looked up, at 600, two lines at most.
- **Steps.** An h3 and its result, three times, each in space held for its longest state.
- **Input.** 48 px tall, 1 px ink border, 2 px when the entry is refused. Label above.
- **Number field.** The input, for what a call and a mistake are worth: three in a row where they fit, one under the other on a phone. Each holds a line under it for its error. An entry that is refused changes nothing else. These fields say what the line is worth and never move it: the rail stays the one control for the line.
- **Worth.** A sentence at the line, then the line that leaves the most and a text button that moves there, in space held for the longest state.
- **Primary button, text button.** base.css.
- **Table.** Hairlines under rows, figures right-aligned.
- **404.** The headline, a sentence, one button, a picture of the page.

## 5. Layout principles

The spacing scale of base.css, and one step this project adds: `--s7`, 96 px, between sections. Side inset `--inset`. Content at most 58rem beside the rail; prose 34rem. Square corners everywhere, no circles.

## 6. Depth and elevation

None but the rail, which lies over the paper on a phone. Layers: page 0, the ruled line in the profile 1, the rail 2.

## 7. Do's and don'ts

Own: the rail as the page's one control, the ditto mark, the line ruled across every drawing, the profile by likeness. Do not borrow: a field of squares, boxes for characters, ticks on a time axis, mirrored bars, alternating bands. Leans on rules 5, 6, 11, 15, 18, 22, 23, 29, 34 and 40.

The ditto mark is never typed: a typed one is read out as a quotation mark and looks different in every font.

## 8. Responsive behaviour

One breakpoint: wide from 960 px across and 600 px tall. Under it the phone layout. Tested at 360, 390, 430, 768, 1024 and 1280, and at 1280 x 609 and 1024 x 600. The page ends with room for the bottom rail and the safe area. Tap targets are 44 px or more.

## 9. Agent prompt guide

Tokens: canary #f3eecb, olive black #30331a, violet #7435c4 for buttons and rings only, Sorts Mill Goudy 400, Radio Canada 400 and 600, square corners, no shadow.

- "Add a third stroke to the curve: a new dash, no new colour, its own mark and a line in the key."
- "Add a target to the choice: a row in its table and a button that moves the line."
- "Add an outcome to the day-book: a new form of the ditto mark, here and in `src/render.ts` first."

Before handing off: move the slider end to end at 360 px, and look at the last line of the page above the rail.

## 10. Motion

`--ease-standard`, `--dur-press` and `--dur-fade` from base.css.

| Moment | What moves | Reduced motion |
| --- | --- | --- |
| The page loads | the ditto marks appear one after another, 120 ms apart, opacity and scale | there from the start |
| A question is looked up | the page scrolls to the question and its steps, only if they are out of view | at once |
| Hover and press on buttons | base.css | a cut |

The line and everything it changes are cuts: they answer the visitor's own hand.
