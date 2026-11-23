// Durum tablosu: 64 bit karma üstünde açık adresleme (doğrusal yoklama, doluluk ≤ 1/2).
// Girdi başına yoğun diziler: karma, ebeveyn, hamle, derinlik, bayraklar. Durumun kendisi saklanmaz;
// gerektiğinde ebeveyn zinciri kökten oynatılır (state.ts restoreState).
import { mixHash } from './hash';

export class StateTable {
  size = 0;
  hi: Uint32Array;
  lo: Uint32Array;
  parent: Int32Array;
  move: Int32Array;
  g: Uint8Array;
  flags: Uint8Array;
  private slots: Int32Array;
  private mask: number;
  /** Test modu: karma yerine tam anahtarla eşleşme. Karma çakışmasının sonucu değiştirmediğini doğrulamak için. */
  private readonly exact: Map<string, number> | null;

  constructor(capacity = 1 << 16, exactKeys = false) {
    let entries = 1024;
    while (entries < capacity) entries *= 2;
    this.hi = new Uint32Array(entries);
    this.lo = new Uint32Array(entries);
    this.parent = new Int32Array(entries);
    this.move = new Int32Array(entries);
    this.g = new Uint8Array(entries);
    this.flags = new Uint8Array(entries);
    this.slots = new Int32Array(entries * 2).fill(-1);
    this.mask = entries * 2 - 1;
    this.exact = exactKeys ? new Map() : null;
  }

  get capacity(): number {
    return this.hi.length;
  }

  get exactKeys(): boolean {
    return this.exact !== null;
  }

  /** Girdi dizini ya da -1. */
  find(hi: number, lo: number, key?: string): number {
    if (this.exact !== null) {
      if (key === undefined) throw new Error('exactKeys modunda anahtar gerekli');
      return this.exact.get(key) ?? -1;
    }
    let i = mixHash(hi, lo) & this.mask;
    for (;;) {
      const idx = this.slots[i]!;
      if (idx < 0) return -1;
      if (this.hi[idx] === hi && this.lo[idx] === lo) return idx;
      i = (i + 1) & this.mask;
    }
  }

  /** Yeni girdi ekler (önceden yok sayılır). Dizinini döndürür. */
  insert(hi: number, lo: number, parent: number, move: number, g: number, key?: string): number {
    if (this.size === this.hi.length) this.grow();
    const idx = this.size++;
    this.hi[idx] = hi;
    this.lo[idx] = lo;
    this.parent[idx] = parent;
    this.move[idx] = move;
    this.g[idx] = g;
    this.flags[idx] = 0;
    if (this.exact !== null) {
      if (key === undefined) throw new Error('exactKeys modunda anahtar gerekli');
      this.exact.set(key, idx);
    }
    let i = mixHash(hi, lo) & this.mask;
    while (this.slots[i]! >= 0) i = (i + 1) & this.mask;
    this.slots[i] = idx;
    return idx;
  }

  private grow(): void {
    const entries = this.hi.length * 2;
    const copy = <T extends Uint32Array | Int32Array | Uint8Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(entries);
      b.set(a);
      return b;
    };
    this.hi = copy(this.hi);
    this.lo = copy(this.lo);
    this.parent = copy(this.parent);
    this.move = copy(this.move);
    this.g = copy(this.g);
    this.flags = copy(this.flags);
    this.slots = new Int32Array(entries * 2).fill(-1);
    this.mask = entries * 2 - 1;
    for (let idx = 0; idx < this.size; idx++) {
      let i = mixHash(this.hi[idx]!, this.lo[idx]!) & this.mask;
      while (this.slots[i]! >= 0) i = (i + 1) & this.mask;
      this.slots[i] = idx;
    }
  }

  /** Tüm girdileri siler; kapasite korunur. */
  clear(): void {
    this.size = 0;
    this.slots.fill(-1);
    this.exact?.clear();
  }

  /** Yaklaşık bellek (bayt). */
  get bytes(): number {
    return this.hi.length * (4 + 4 + 4 + 4 + 1 + 1) + this.slots.length * 4;
  }
}
