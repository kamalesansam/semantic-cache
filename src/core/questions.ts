/** One labelled question: its text, and the position of its label in `Questions.needs`. */
export type Question = readonly [text: string, need: number];

export interface Questions {
  /** The label names. Two questions with the same label need the same answer. */
  needs: string[];
  /** What the cache already holds. */
  stored: Question[];
  /** What arrives next. */
  asked: Question[];
}
