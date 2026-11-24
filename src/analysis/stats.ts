// Bağımlılıksız istatistik: güven aralıkları, anlamlılık testleri, örneklem hesabı.
// Saf fonksiyonlar; rastgelelik yalnız tohumlu bootstrap'ta ve dışarıdan verilen tohumla.
// Kaynaklar: Numerical Recipes 3e §6.1–6.2 (gamma), Abramowitz & Stegun 7.1.26 (erfc),
// Wilson 1927 / Newcombe 1998 (oran aralıkları), Holm 1979, Fleiss 1981 (örneklem), Fabijan 2019 (SRM).
import { mulberry32 } from '../sim/rng';

// ---- Özel fonksiyonlar ----

const LANCZOS = [
  676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** ln Γ(x), x > 0. Lanczos yaklaşımı (g = 7, n = 9). */
export function lgamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let a = 0.99999999999980993;
  const t = x + 7.5;
  for (let i = 0; i < LANCZOS.length; i++) a += LANCZOS[i]! / (x + i + 1);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Düzenlenmiş alt tamamlanmamış gamma P(a, x): seri açılımı (x < a + 1 için). */
function gammaPSeries(a: number, x: number): number {
  let sum = 1 / a;
  let term = sum;
  for (let n = 1; n < 1000; n++) {
    term *= x / (a + n);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
}

/** Düzenlenmiş üst tamamlanmamış gamma Q(a, x): sürekli kesir (x ≥ a + 1 için), Lentz yöntemi. */
function gammaQContinued(a: number, x: number): number {
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}

/** Düzenlenmiş üst tamamlanmamış gamma Q(a, x) = 1 − P(a, x). */
export function gammaQ(a: number, x: number): number {
  if (x <= 0) return 1;
  if (a <= 0) return 0;
  return x < a + 1 ? 1 - gammaPSeries(a, x) : gammaQContinued(a, x);
}

/** Ki-kare dağılımının sağ kuyruk olasılığı P(X² ≥ x). */
export function chiSquareSf(x: number, df: number): number {
  if (!(x > 0)) return 1;
  return gammaQ(df / 2, x / 2);
}

/** Tamamlayıcı hata fonksiyonu; Abramowitz & Stegun 7.1.26, mutlak hata < 1,5·10⁻⁷. */
export function erfc(x: number): number {
  if (x === 0) return 1;
  const z = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const r = poly * Math.exp(-z * z);
  return x >= 0 ? r : 2 - r;
}

/** Standart normal birikimli dağılım Φ(z). */
export function normalCdf(z: number): number {
  return 0.5 * erfc(-z / Math.SQRT2);
}

/** Standart normal ters dağılım Φ⁻¹(p); Acklam'ın rasyonel yaklaşımı, bağıl hata < 1,2·10⁻⁹. */
export function normalQuantile(p: number): number {
  if (!(p > 0 && p < 1)) throw new Error(`normalQuantile: p (0,1) aralığında olmalı, verilen ${p}`);
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let q: number;
  let r: number;
  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0]! * q + c[1]!) * q + c[2]!) * q + c[3]!) * q + c[4]!) * q + c[5]!) / ((((d[0]! * q + d[1]!) * q + d[2]!) * q + d[3]!) * q + 1);
  }
  if (p <= 1 - pLow) {
    q = p - 0.5;
    r = q * q;
    return ((((((a[0]! * r + a[1]!) * r + a[2]!) * r + a[3]!) * r + a[4]!) * r + a[5]!) * q) / (((((b[0]! * r + b[1]!) * r + b[2]!) * r + b[3]!) * r + b[4]!) * r + 1);
  }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0]! * q + c[1]!) * q + c[2]!) * q + c[3]!) * q + c[4]!) * q + c[5]!) / ((((d[0]! * q + d[1]!) * q + d[2]!) * q + d[3]!) * q + 1);
}

// ---- Oranlar ----

export interface Interval {
  lo: number;
  hi: number;
}

export interface ProportionCi extends Interval {
  p: number;
  n: number;
}

/** Wilson skor aralığı (Newcombe 1998 yöntem 3). n = 0 ise [0, 1]. */
export function wilson(k: number, n: number, confidence = 0.95): ProportionCi {
  if (n <= 0) return { p: 0, n: 0, lo: 0, hi: 1 };
  const z = normalQuantile(1 - (1 - confidence) / 2);
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { p, n, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half) };
}

export interface DiffCi extends Interval {
  diff: number;
}

/** İki oran farkı p1 − p2 için Newcombe 1998 yöntem 10 (Wilson aralıklarından hibrit). */
export function newcombeDiff(k1: number, n1: number, k2: number, n2: number, confidence = 0.95): DiffCi {
  const w1 = wilson(k1, n1, confidence);
  const w2 = wilson(k2, n2, confidence);
  const diff = w1.p - w2.p;
  const lo = diff - Math.sqrt((w1.p - w1.lo) ** 2 + (w2.hi - w2.p) ** 2);
  const hi = diff + Math.sqrt((w1.hi - w1.p) ** 2 + (w2.p - w2.lo) ** 2);
  return { diff, lo: Math.max(-1, lo), hi: Math.min(1, hi) };
}

// ---- Olasılık tabloları ----

export interface ChiSquareResult {
  chi2: number;
  df: number;
  p: number;
  /** Cramér V (0–1); 2×2'de |φ|. */
  cramerV: number;
  /** Beklenen hücre sayısı 5'in altında olan hücre var: p güvenilmez, Fisher'a geç. */
  lowExpected: boolean;
  minExpected: number;
}

/** Pearson bağımsızlık testi; satırlar gruplar, sütunlar sonuçlar. */
export function chiSquareIndependence(table: number[][]): ChiSquareResult {
  const rows = table.length;
  const cols = table[0]?.length ?? 0;
  const rowSum = table.map((r) => r.reduce((a, b) => a + b, 0));
  const colSum = Array.from({ length: cols }, (_, j) => table.reduce((a, r) => a + (r[j] ?? 0), 0));
  const total = rowSum.reduce((a, b) => a + b, 0);
  const df = Math.max(0, (rows - 1) * (cols - 1));
  if (total === 0 || df === 0) return { chi2: 0, df, p: 1, cramerV: 0, lowExpected: true, minExpected: 0 };
  let chi2 = 0;
  let minExpected = Infinity;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const expected = (rowSum[i]! * colSum[j]!) / total;
      minExpected = Math.min(minExpected, expected);
      if (expected > 0) chi2 += ((table[i]![j]! - expected) ** 2) / expected;
    }
  }
  const k = Math.min(rows, cols);
  const cramerV = k > 1 ? Math.sqrt(chi2 / (total * (k - 1))) : 0;
  return { chi2, df, p: chiSquareSf(chi2, df), cramerV, lowExpected: minExpected < 5, minExpected };
}

const lchoose = (n: number, k: number): number => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);

/**
 * Fisher kesin testi, iki yönlü; tablo [[a, b], [c, d]]. Gözlenen tablodan daha olası olmayan
 * tüm tabloların olasılık toplamı (R `fisher.test` kuralı, bağıl tolerans 1e-7).
 */
export function fisher2x2(a: number, b: number, c: number, d: number): number {
  const r1 = a + b;
  const r2 = c + d;
  const c1 = a + c;
  const n = r1 + r2;
  if (n === 0) return 1;
  const logDenom = lchoose(n, c1);
  const logProb = (x: number): number => lchoose(r1, x) + lchoose(r2, c1 - x) - logDenom;
  const observed = logProb(a);
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  let sum = 0;
  for (let x = lo; x <= hi; x++) {
    const lp = logProb(x);
    if (lp <= observed + 1e-7 * Math.abs(observed) + 1e-12) sum += Math.exp(lp);
  }
  return Math.min(1, sum);
}

// ---- Sıra tabanlı testler ----

export interface MannWhitneyResult {
  n1: number;
  n2: number;
  /** x grubunun y'ye üstün olduğu çift sayısı (bağlar yarım). */
  u1: number;
  u2: number;
  z: number;
  /** İki yönlü, normal yaklaşım (bağ düzeltmeli, süreklilik düzeltmeli). */
  p: number;
  /** Vargha-Delaney A = U1 / (n1·n2): x'ten rastgele bir değerin y'den büyük olma olasılığı. */
  a: number;
  /** Sıra çift-serili korelasyon r_rb = 2A − 1 (Cliff δ ile aynı). */
  rrb: number;
}

/** Mann-Whitney U testi: orta sıralar, bağ düzeltmeli standart sapma, 0,5 süreklilik düzeltmesi. */
export function mannWhitney(x: number[], y: number[]): MannWhitneyResult {
  const n1 = x.length;
  const n2 = y.length;
  if (n1 === 0 || n2 === 0) return { n1, n2, u1: 0, u2: 0, z: 0, p: 1, a: 0.5, rrb: 0 };
  const all = [...x.map((v) => ({ v, g: 0 })), ...y.map((v) => ({ v, g: 1 }))].sort((p, q) => p.v - q.v);
  const ranks = new Array<number>(all.length);
  let tieTerm = 0;
  for (let i = 0; i < all.length; ) {
    let j = i;
    while (j + 1 < all.length && all[j + 1]!.v === all[i]!.v) j++;
    const rank = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) ranks[k] = rank;
    const t = j - i + 1;
    if (t > 1) tieTerm += t * t * t - t;
    i = j + 1;
  }
  let r1 = 0;
  all.forEach((e, i) => {
    if (e.g === 0) r1 += ranks[i]!;
  });
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const n = n1 + n2;
  const mean = (n1 * n2) / 2;
  const variance = ((n1 * n2) / 12) * (n + 1 - tieTerm / (n * (n - 1)));
  let z = 0;
  let p = 1;
  const dev = u1 - mean;
  if (variance > 0 && dev !== 0) {
    z = (dev - Math.sign(dev) * 0.5) / Math.sqrt(variance);
    p = Math.min(1, 2 * normalCdf(-Math.abs(z)));
  }
  const a = u1 / (n1 * n2);
  return { n1, n2, u1, u2, z, p, a, rrb: 2 * a - 1 };
}

function medianOf(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** Hodges-Lehmann kaydırma tahmini: tüm x_i − y_j farklarının medyanı. Typed array ile sıralanır (bootstrap için hızlı). */
export function hodgesLehmann(x: number[], y: number[]): number | null {
  if (x.length === 0 || y.length === 0) return null;
  const diffs = new Float64Array(x.length * y.length);
  let k = 0;
  for (const a of x) for (const b of y) diffs[k++] = a - b;
  diffs.sort();
  const mid = Math.floor(diffs.length / 2);
  return diffs.length % 2 === 1 ? diffs[mid]! : (diffs[mid - 1]! + diffs[mid]!) / 2;
}

/** Medyan farkı medyan(x) − medyan(y). */
export function medianDiff(x: number[], y: number[]): number | null {
  if (x.length === 0 || y.length === 0) return null;
  return medianOf(x) - medianOf(y);
}

export interface BootstrapOptions {
  /** Yeniden örnekleme sayısı; verilmezse 2000, büyük gruplarda n1·n2 çarpımına göre 200'e kadar düşer. */
  iterations?: number;
  seed?: number;
  confidence?: number;
}

/** Bootstrap'ta toplam çift sayısı bütçesi (iterasyon × n1 · n2). */
const BOOTSTRAP_BUDGET = 1e7;

/**
 * İki örneklem istatistiği için yüzdelik bootstrap güven aralığı. Her grup kendi içinde
 * yerine koyarak yeniden örneklenir. Tohum aynıysa sonuç aynıdır.
 */
export function bootstrapCi(x: number[], y: number[], stat: (a: number[], b: number[]) => number | null, opts: BootstrapOptions = {}): Interval | null {
  if (x.length === 0 || y.length === 0) return null;
  const iterations = opts.iterations ?? Math.min(2000, Math.max(200, Math.floor(BOOTSTRAP_BUDGET / (x.length * y.length))));
  const confidence = opts.confidence ?? 0.95;
  const rng = mulberry32(opts.seed ?? 1);
  const values: number[] = [];
  const xs = new Array<number>(x.length);
  const ys = new Array<number>(y.length);
  for (let i = 0; i < iterations; i++) {
    for (let j = 0; j < x.length; j++) xs[j] = x[Math.floor(rng() * x.length)]!;
    for (let j = 0; j < y.length; j++) ys[j] = y[Math.floor(rng() * y.length)]!;
    const v = stat(xs, ys);
    if (v !== null && Number.isFinite(v)) values.push(v);
  }
  if (values.length === 0) return null;
  values.sort((a, b) => a - b);
  const alpha = (1 - confidence) / 2;
  const at = (q: number): number => values[Math.min(values.length - 1, Math.max(0, Math.round(q * (values.length - 1))))]!;
  return { lo: at(alpha), hi: at(1 - alpha) };
}

// ---- Çoklu karşılaştırma ----

/** Holm-Bonferroni düzeltilmiş p değerleri (aynı sırada döner; tekdüze ve 1 ile sınırlı). */
export function holm(ps: number[]): number[] {
  const m = ps.length;
  const order = ps.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
  const out = new Array<number>(m);
  let running = 0;
  order.forEach((e, rank) => {
    const adjusted = Math.min(1, (m - rank) * e.p);
    running = Math.max(running, adjusted);
    out[e.i] = running;
  });
  return out;
}

// ---- Örneklem ve güç ----

/**
 * İki oranı ayırt etmek için grup başına gerekli oyuncu sayısı (iki yönlü α, güç 1 − β; Fleiss 1981,
 * süreklilik düzeltmesiz). p1 = p2 ise Infinity.
 */
export function sampleSizeTwoProp(p1: number, p2: number, alpha = 0.05, power = 0.8): number {
  const delta = Math.abs(p1 - p2);
  if (delta === 0) return Infinity;
  const za = normalQuantile(1 - alpha / 2);
  const zb = normalQuantile(power);
  const pBar = (p1 + p2) / 2;
  const num = za * Math.sqrt(2 * pBar * (1 - pBar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  return Math.ceil((num * num) / (delta * delta));
}

/** Grup başına n oyuncuyla, p1 taban oranında saptanabilir en küçük mutlak fark (ikiye bölme). */
export function mde(p1: number, n: number, alpha = 0.05, power = 0.8): number | null {
  if (!(n > 0)) return null;
  const direction = p1 <= 0.5 ? 1 : -1;
  let lo = 0;
  let hi = direction > 0 ? 1 - p1 : p1;
  if (hi <= 0) return null;
  if (sampleSizeTwoProp(p1, p1 + direction * hi, alpha, power) > n) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (sampleSizeTwoProp(p1, p1 + direction * mid, alpha, power) <= n) hi = mid;
    else lo = mid;
  }
  return hi;
}

// ---- Atama dengesi ----

export interface SrmResult {
  counts: number[];
  expected: number[];
  chi2: number;
  df: number;
  p: number;
  /** p < 0,001: atama bozuk olabilir, varyant sonuçlarına güvenme. */
  flagged: boolean;
}

/** Örneklem oranı uyuşmazlığı (SRM): gruplara düşen oyuncu sayıları beklenen paylara uyuyor mu. */
export function srm(counts: number[], shares?: number[]): SrmResult {
  const total = counts.reduce((a, b) => a + b, 0);
  const k = counts.length;
  const weights = shares ?? counts.map(() => 1 / k);
  const wSum = weights.reduce((a, b) => a + b, 0);
  const expected = weights.map((w) => (total * w) / wSum);
  let chi2 = 0;
  counts.forEach((c, i) => {
    const e = expected[i]!;
    if (e > 0) chi2 += ((c - e) ** 2) / e;
  });
  const df = Math.max(0, k - 1);
  const p = df === 0 || total === 0 ? 1 : chiSquareSf(chi2, df);
  return { counts, expected, chi2, df, p, flagged: p < 0.001 };
}

// ---- Örneklem katmanı ----

export type Tier = 'descriptive' | 'preliminary' | 'full';

export const TIER_THRESHOLDS = { preliminary: 10, full: 30 } as const;

/** Oyuncu sayısına göre sonuç katmanı: 10 altı yalnız betimleyici, 10–29 ön sonuç, 30 ve üstü tam. */
export function tier(n: number): Tier {
  if (n >= TIER_THRESHOLDS.full) return 'full';
  if (n >= TIER_THRESHOLDS.preliminary) return 'preliminary';
  return 'descriptive';
}

export const TIER_LABELS: Record<Tier, string> = {
  descriptive: 'yalnızca betimleyici',
  preliminary: 'ön sonuç',
  full: 'tam',
};
