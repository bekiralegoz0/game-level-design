// Bölüm sözlüğü: brief'teki `section` metnini normalize eder ve bölüm başına hedef bantlarını verir.
// Bantlar ilk tahmindir; karar günlüğünde gerekçeli.

export type SectionKey = 'isinma' | 'tanitim' | 'nefes' | 'normal' | 'hard' | 'superHard' | 'reference';

export interface SectionSpec {
  key: SectionKey;
  label: string;
  /** Hedef medyan deneme bandı [en az, en çok]; referans için null. */
  targetAttempts: [number, number] | null;
  /** Açılışta çıkabilen blok üst sınırı; null = sınır yok. */
  maxOpeners: number | null;
  /** Süre sınırı / tahmini en kısa çözüm süresi bandı. */
  timeBand: [number, number] | null;
  /** Kilit payı bandı (RULES §5): kilitleyen öğeli level'da izin verilen en çok pay. */
  lockBand: [number, number] | null;
}

export const SECTIONS: Record<SectionKey, SectionSpec> = {
  isinma: { key: 'isinma', label: 'Isınma', targetAttempts: [1, 1], maxOpeners: null, timeBand: [1.8, 8], lockBand: [0, 0] },
  tanitim: { key: 'tanitim', label: 'Tanıtım', targetAttempts: [1, 1], maxOpeners: 3, timeBand: [1.8, 8], lockBand: [0, 0] },
  nefes: { key: 'nefes', label: 'Nefes', targetAttempts: [1, 1], maxOpeners: null, timeBand: [1.8, 8], lockBand: [0, 0] },
  normal: { key: 'normal', label: 'Normal', targetAttempts: [1, 2], maxOpeners: 4, timeBand: [1.8, 4], lockBand: [0, 0] },
  hard: { key: 'hard', label: 'Hard', targetAttempts: [3, 4], maxOpeners: 3, timeBand: [1.8, 4], lockBand: [0, 0.3] },
  superHard: { key: 'superHard', label: 'Super Hard', targetAttempts: [5, 6], maxOpeners: 2, timeBand: [1.8, 4], lockBand: [0, 0.6] },
  reference: { key: 'reference', label: 'Referans', targetAttempts: null, maxOpeners: null, timeBand: null, lockBand: null },
};

export const SECTION_ORDER: SectionKey[] = ['isinma', 'tanitim', 'nefes', 'normal', 'hard', 'superHard', 'reference'];

const fold = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z]/g, '');

const ALIASES: Record<string, SectionKey> = {
  isinma: 'isinma',
  warmup: 'isinma',
  tanitim: 'tanitim',
  intro: 'tanitim',
  nefes: 'nefes',
  breather: 'nefes',
  normal: 'normal',
  hard: 'hard',
  zor: 'hard',
  superhard: 'superHard',
  cokzor: 'superHard',
  reference: 'reference',
  referans: 'reference',
  ref: 'reference',
};

/** "Süper Hard", "ısınma", "super_hard" gibi yazımları tek anahtara indirger; tanınmazsa null. */
export function normalizeSection(raw: string | undefined | null): SectionKey | null {
  if (!raw) return null;
  return ALIASES[fold(raw)] ?? null;
}

export function sectionSpec(raw: string | undefined | null): SectionSpec | null {
  const key = normalizeSection(raw);
  return key ? SECTIONS[key] : null;
}
