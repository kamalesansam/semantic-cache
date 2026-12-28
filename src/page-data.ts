import type { Question } from "./core/questions.ts";

/** public/data/questions.json: every question by position, and the three stored ones nearest to each test question. */
export interface PageData {
  needs: string[];
  stored: Question[];
  asked: [text: string, need: number, nearest: [id: number, similarity: number][]][];
}
