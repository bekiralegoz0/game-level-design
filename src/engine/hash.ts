// Zobrist toplam karması. Her (sınıf, konum) çifti için rastgele 64 bit (iki 32 bit yarı).
// XOR yerine mod 2^32 toplam kullanılır: aynı sınıftan iki çıkmış blok birbirini sıfırlamaz,
// aynı sınıftan blokların yer değişimi aynı karmayı verir (bloklar değiştirilebilir).

/** Tohumlu 32 bit üreteç (splitmix32). Tablo her çalıştırmada aynı olsun diye sabit tohumla kullanılır. */
export function splitmix32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x9e3779b9) >>> 0;
    let t = a ^ (a >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t ^= t >>> 15;
    t = Math.imul(t, 0x735a2d97);
    return (t ^ (t >>> 15)) >>> 0;
  };
}

export interface ZobristTable {
  hi: Uint32Array;
  lo: Uint32Array;
  /** Sınıf başına giriş sayısı (konum sayısı + 1, sonuncusu "çıkmış"). */
  stride: number;
}

export function makeZobrist(classCount: number, positions: number, seed = 0x5eed1234): ZobristTable {
  const n = classCount * positions;
  const hi = new Uint32Array(n);
  const lo = new Uint32Array(n);
  const rnd = splitmix32(seed);
  for (let i = 0; i < n; i++) {
    hi[i] = rnd();
    lo[i] = rnd();
  }
  return { hi, lo, stride: positions };
}

export const addHash = (h: number, v: number): number => (h + v) >>> 0;
export const subHash = (h: number, v: number): number => (h - v) >>> 0;

/** İki yarıyı tablo dizini için tek 32 bit değere karıştırır. */
export function mixHash(hi: number, lo: number): number {
  return (hi ^ Math.imul(lo, 0x9e3779b1)) >>> 0;
}
