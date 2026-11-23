// Tam sayı kuyrukları: büyüyen halka tampon (FIFO) ve öncelik kovaları.

export class IntQueue {
  private buf: Int32Array;
  private head = 0;
  private tail = 0;

  constructor(capacity = 1024) {
    this.buf = new Int32Array(Math.max(16, capacity));
  }

  get length(): number {
    return this.tail - this.head;
  }

  push(v: number): void {
    if (this.tail === this.buf.length) {
      if (this.head >= this.buf.length / 2) {
        this.buf.copyWithin(0, this.head, this.tail);
        this.tail -= this.head;
        this.head = 0;
      } else {
        const next = new Int32Array(this.buf.length * 2);
        next.set(this.buf.subarray(this.head, this.tail));
        this.tail -= this.head;
        this.head = 0;
        this.buf = next;
      }
    }
    this.buf[this.tail++] = v;
  }

  /** Boşsa -1. */
  shift(): number {
    if (this.head === this.tail) return -1;
    return this.buf[this.head++]!;
  }

  clear(): void {
    this.head = 0;
    this.tail = 0;
  }
}

/** Küçük tam sayı öncelikler için kova kuyruğu: en düşük öncelik önce, kova içinde FIFO. */
export class BucketQueue {
  private buckets: (IntQueue | undefined)[] = [];
  private min = 0;
  size = 0;
  /** Son pop'un önceliği. */
  lastPriority = 0;

  push(priority: number, v: number): void {
    if (priority < 0) throw new Error('Öncelik negatif olamaz');
    (this.buckets[priority] ??= new IntQueue()).push(v);
    this.size++;
    if (priority < this.min) this.min = priority;
  }

  /** En düşük öncelikli değer; boşsa -1. */
  pop(): number {
    while (this.min < this.buckets.length) {
      const b = this.buckets[this.min];
      if (b !== undefined && b.length > 0) {
        this.size--;
        this.lastPriority = this.min;
        return b.shift();
      }
      this.min++;
    }
    return -1;
  }

  clear(): void {
    this.buckets = [];
    this.min = 0;
    this.size = 0;
  }
}
