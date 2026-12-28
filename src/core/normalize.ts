/**
 * The key for exact lookup: the same words in the same order, whatever the capitals, spacing or
 * closing punctuation. Punctuation inside the text stays, since "2.5" and "25" are two questions.
 */
export function exactKey(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\s.?!]+$/, "");
}
