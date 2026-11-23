// Tohumlu, taşınabilir rastgele sayı üreteci (mulberry32). Yalnız analiz ve testler için.
export type Rng = () => number;

/** [0, 1) aralığında sayı üretir. Aynı tohum her ortamda aynı diziyi verir. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** [0, n) aralığında tam sayı. */
export function randInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}

export function pick<T>(rng: Rng, list: readonly T[]): T {
  if (list.length === 0) throw new Error('Boş listeden seçim');
  return list[randInt(rng, list.length)]!;
}
