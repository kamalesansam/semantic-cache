export interface ShelfOptions {
  /** The most items kept. When it is full, the least recently used one makes room. */
  maxEntries?: number | undefined;
  /** How long an item is kept after it was stored, in the unit of the clock. Using it does not renew it. */
  ttl?: number | undefined;
}

/**
 * Decides what a cache still holds: how many items, and for how long. It knows nothing about the
 * items, so the cache and the replay that measures it forget by the same rules.
 *
 * Both collections keep the order in which things were added, so the next item to go is the first
 * one, and nothing is searched. Only a clock that was set back makes it look at every item's time.
 */
export class Shelf<Item> {
  private readonly maxEntries: number;
  private readonly ttl: number;
  /** The least recently used first. */
  private readonly used = new Set<Item>();
  /** When each item was stored, in the order they came. */
  private readonly storedAt = new Map<Item, number>();
  private latest = -Infinity;
  /** The order they came is the order of their times, until a clock is set back. */
  private inOrder = true;

  constructor({ maxEntries = Infinity, ttl = Infinity }: ShelfOptions = {}) {
    if (maxEntries !== Infinity && !(Number.isInteger(maxEntries) && maxEntries > 0))
      throw new Error(`maxEntries must be a whole number above 0, got ${maxEntries}`);
    if (!(ttl > 0)) throw new Error(`ttl must be above 0, got ${ttl}`);
    this.maxEntries = maxEntries;
    this.ttl = ttl;
  }

  get size(): number {
    return this.used.size;
  }

  /** Marks an item as the most recently used. */
  use(item: Item): void {
    if (this.used.delete(item)) this.used.add(item);
  }

  /** Puts an item on the shelf, or renews it, and returns the one that had to make room. */
  add(item: Item, now: number): Item | undefined {
    this.remove(item);
    let evicted: Item | undefined;
    if (this.used.size >= this.maxEntries) {
      [evicted] = this.used;
      this.remove(evicted!);
    }
    if (this.used.size === 0) this.inOrder = true;
    else if (now < this.latest) this.inOrder = false;
    this.latest = now;
    this.used.add(item);
    this.storedAt.set(item, now);
    return evicted;
  }

  /** Takes every item that is older than the time to live off the shelf and returns them. */
  expire(now: number): Item[] {
    const gone: Item[] = [];
    for (const [item, at] of this.storedAt) {
      if (now - at > this.ttl) gone.push(item);
      else if (this.inOrder) break;
    }
    for (const item of gone) this.remove(item);
    return gone;
  }

  private remove(item: Item): void {
    this.used.delete(item);
    this.storedAt.delete(item);
  }
}
