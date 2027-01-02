/** A plain number from 0 to `most`, or null. No sign, comma or exponent, which readers mean in different ways. */
export function parseEntry(text: string, most: number): number | null {
  const trimmed = text.trim();
  const value = Number(trimmed);
  return /^(\d+\.?\d*|\.\d+)$/.test(trimmed) && value <= most ? value : null;
}

/**
 * The value behind a number field. It follows what is typed, and only an entry that is finished is
 * kept: when 5000 is refused, the 500 on the way to it does not count.
 */
export class Entry {
  private kept: number;
  private readonly most: number;

  constructor(start: number, most: number) {
    this.kept = start;
    this.most = most;
  }

  /** The value to count with while the field holds this text. */
  typed(text: string): number {
    return parseEntry(text, this.most) ?? this.kept;
  }

  /** The field is left, or Enter is pressed. False when the entry is refused. */
  finish(text: string): boolean {
    const value = parseEntry(text, this.most);
    if (value === null) return false;
    this.kept = value;
    return true;
  }
}
