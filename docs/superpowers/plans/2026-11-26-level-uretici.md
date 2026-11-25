# Level üreticisi (P0 + G1 + G2) uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Brief dosyasından aday level üreten, çözücü ve simülasyonla eleyen, en iyi K adayı kartlarıyla ve huni özetiyle yazan `npm run levels:generate` aracı; önce kural ve doküman değişiklikleri (P0).

**Architecture:** Yeni `src/generate/` modülü mevcut hattı yeniden kullanır: aday = tam dolu polyomino döşeme + renk/çıkış/engel yerleşimi (`place.ts`), ölçüm = `analyzeDifficulty` (`evaluate.ts`), arama = tohumlu mutasyon turları + kanonik tekilleştirme + özellik uzayında çeşitlilik (`search.ts`), paralel ölçüm = `node:worker_threads` (`pool.ts`), çıktı = `LevelRecord[]` + kartlar + huni JSON (`output.ts`). Level kodda tanımlanmaz; çıktı `levels/generated/` altına yazılır, Sheet'e `levels:to-sheet` ile gider.

**Tech Stack:** TypeScript, Vitest, tsx, Node 26 `worker_threads`; yeni bağımlılık yok.

**Spec:** `docs/superpowers/specs/2026-11-26-ghost-uretici-pdf-design.md` (§3, §5, §8 paket, §11 fazlar P0/G1/G2). Bu plan yalnız mevcut üç engelle (Ice Door, Shutter, Ghost) çalışan üreticiyi kapsar; sayaçlı Ghost, Arrow, Lock & Key, Sabit blok ve PDF kendi planlarını alır. Bu yüzden G2'nin brief dosyaları yalnız yeni mekanik gerektirmeyen üç level içindir: L07, L13, L16 (spec §9 tablosu).

## Global Constraints

- `src/core` değişmez; `src/engine` değişmez. Üretici yalnız `src/solver`, `src/sim`, `src/difficulty`, `src/levels` arayüzlerini kullanır.
- Level'lar veridir: üretici `levels/generated/<ad>-<seed>.json|.md|.summary.json` ve `levels/generated/<ad>-<seed>/*.svg` yazar; `levels/levels.json`'a ve Sheet'e yazmaz.
- Brief dosyaları `levels/specs/<ad>.json`; motorda olmayan engel (`counterGhost`, `arrow`, `lockKey`, `fixed`) aralığı `[0, 0]` olmak zorundadır, aksi halde araç hata verip 1 ile çıkar.
- Determinizm: aynı brief ve `seed` aynı adayları üretir; rastgelelik yalnız `mulberry32` (`src/sim/rng.ts`).
- Tahta: genişlik 5–6, yükseklik 6–9 (RULES §1); şekiller RULES §2 paleti ve döndürmeleri; renkler `COLORS` (`src/levels/schema.ts`); süre blok başına 4–10 s (RULES §6).
- Huni sırası (spec §5): schema → solvable → optimal → locks → bands → sim → diversity.
- Aday başına çözücü bütçesi: `maxStates 200_000`, `timeLimitMs 2_000`; simülasyon `noisyGreedy(0.25)` ve `lookahead(2)` 50'şer koşu.
- `npm run check` her görev sonunda yeşil; küçük commit'ler; Türkçe yorumlar, İngilizce tanımlayıcılar.

## Review Focus

1. Motorda olmayan engel isteyen brief (`"arrow": [0, 1]`): araç açık hata mesajıyla durur, üretim başlamaz. Test: Task 2 `parseSpec` hata testi.
2. Çıkışların sığmadığı tahta (çok renk, küçük kenar): `buildCandidate` çökmeden `null` döner, huni "schema" sayacına girer. Test: Task 4 "sığmayan brief null döner".
3. Çözücü bütçesini aşan aday (`unverified`): elenir ama `funnel.optimal.unverified` ayrı sayılır. Test: Task 6 `maxStates: 1` ile.
4. Worker başlatılamazsa (tsx yok, `--jobs 1`): seri yol aynı sonucu verir. Test: Task 8 seri = paralel.
5. Üretilen `levelId` Sheet'teki mevcut level'la çakışır (L07 a/b/c varken yeni L07 a): araç uyarı basar, `variant` harfleri mevcut olanlardan sonra devam eder. Test: Task 9 `toRecords` mevcut varyantlardan sonra başlar.

---

### Task 1: P0 kural ve doküman değişiklikleri

**Files:**
- Modify: `CLAUDE.md` (giriş paragrafı, 3. ve 8. kural, Komutlar)
- Modify: `RULES.md` §11
- Modify: `PLAN.md` (sona "6. tur" işaretçisi)
- Modify: `docs/karar-gunlugu.md` (yeni giriş)

- [ ] **Step 1: CLAUDE.md'yi güncelle**

Giriş paragrafına "Proje sahibi level tasarımcısıdır. Kod yazmaz, komut çalıştırabilir." sonrasına: "Level'lar birlikte tasarlanır: araçlar aday üretir, proje sahibi seçer ve düzeltir; Sheet'teki son hal onundur. Tasarım dokümanı: `docs/superpowers/specs/2026-11-26-ghost-uretici-pdf-design.md`."

3. kural tam metni: "Level tasarımında son söz proje sahibinindir. Üretici (`npm run levels:generate`) yalnız `levels/generated/` altına aday yazar; `levels/levels.json` ve Sheet'e yalnız proje sahibi seçtiğini alır. Kodda level tanımı olmaz; test level'ları `tests/fixtures` altında kalır."

8. kural: "level üretici," ibaresini kapsam dışı listesinden çıkar; kalan metin aynı.

Komutlar listesine `levels:to-sheet` satırından sonra: "- `npm run levels:generate -- --spec levels/specs/<ad>.json`: brief'ten aday level üretir, çözücü ve simülasyonla eler, `levels/generated/` altına kartlı aday ve huni özeti yazar".

- [ ] **Step 2: RULES.md §11'i güncelle**

§11 metni: "Booster, can sistemi, mağaza, reklam, ses, diğer Block Out engelleri (Gem, Layer, Generator, Lift, Star, Connected, Hay). Tasarım dokümanında planlanan engeller (sayaçlı Ghost, Arrow Block, Lock & Key, Sabit blok; yedek Bomb) motora girdikçe bu dosyaya kendi bölümleriyle eklenir; eklenene kadar motorda yoktur."

- [ ] **Step 3: PLAN.md sonuna işaretçi ekle**

Başlık "## 6. tur: üretici ve yeni engeller" altında iki cümle: tasarım dokümanının yolu ve planların `docs/superpowers/plans/` altında olduğu.

- [ ] **Step 4: Karar günlüğüne giriş yaz**

`### 2026-11-26 — Birlikte tasarım, üretici ve Ghost kararı` başlığıyla: neden (Ghost kısıt kaldırır; 6 level'da 0 yer değiştirme, sim %100), üç karar (kilit bantlı serbest, Arrow tek yönlü, 16 level tablosu), kural değişiklikleri (CLAUDE.md 3 ve 8, RULES §11), üreticinin Sheet'e yazmadığı.

- [ ] **Step 5: Kontrol ve commit**

Run: `npm run check`
Expected: 363 test geçer.

```bash
git add CLAUDE.md RULES.md PLAN.md docs/karar-gunlugu.md
git commit -m "docs: birlikte tasarım kuralı, üretici kapsam içi, planlanan engeller (P0)"
```

---

### Task 2: Brief dosyası (`spec.ts`)

**Files:**
- Create: `src/generate/spec.ts`
- Test: `tests/generate/spec.test.ts`

**Interfaces:**
- Consumes: `SECTIONS`, `normalizeSection`, `SectionKey` (`src/levels/sections.ts`); `COLORS` (`src/levels/schema.ts`).
- Produces:

```ts
export type Range = [number, number];
export const OBSTACLE_KEYS = ['ghost', 'counterGhost', 'ice', 'shutter', 'arrow', 'lockKey', 'fixed'] as const;
export type ObstacleKey = (typeof OBSTACLE_KEYS)[number];
export const SUPPORTED_OBSTACLES: ReadonlySet<ObstacleKey>; // şimdilik ghost, ice, shutter
export interface GenSpec {            // dosyadaki ham biçim; eksik alanlar bölümden dolar
  name: string; section: string; levelId: string; order: number;
  width?: number; height?: number; blocks?: Range; colors?: Range;
  walls?: 'none' | 'corridor'; singleMax?: number;
  obstacles?: Partial<Record<ObstacleKey, Range>>;
  targets?: { repositions?: Range; ghostRequired?: boolean; openersMax?: number; simNoisyPass?: Range; indexBand?: Range; timeBand?: Range };
  seed?: number; candidates?: number; keep?: number; rounds?: number;
}
export interface ResolvedSpec {       // tüm alanlar dolu
  name: string; section: SectionKey; levelId: string; order: number;
  width: number; height: number; blocks: Range; colors: Range; walls: 'none' | 'corridor'; singleMax: number;
  obstacles: Record<ObstacleKey, Range>;
  targets: { repositions: Range; ghostRequired: boolean | null; openersMax: number | null; simNoisyPass: Range; indexBand: Range; timeBand: Range; attempts: Range | null };
  seed: number; candidates: number; keep: number; rounds: number;
}
export function parseSpec(input: unknown): { spec: ResolvedSpec | null; errors: string[] };
```

Varsayılanlar: `width 6`, `height 8`, `blocks [8, 12]`, `colors [3, 5]`, `walls 'none'`, `singleMax 0.25`, tüm engeller `[0, 0]` (ghost `[0, 1]`), `repositions [0, 2]`, `ghostRequired null`, `openersMax` = `SECTIONS[section].maxOpeners`, `timeBand` = `SECTIONS[section].timeBand ?? [1.8, 4]`, `attempts` = `SECTIONS[section].targetAttempts`, `simNoisyPass` bölüme göre: ısınma/tanıtım/nefes `[0.9, 1]`, normal `[0.7, 1]`, hard `[0.3, 0.8]`, superHard `[0.1, 0.5]`; `indexBand` bölüme göre: ısınma/tanıtım/nefes `[0, 2.5]`, normal `[1.5, 4]`, hard `[4, 6.5]`, superHard `[6, 10]`; `seed 1`, `candidates 300`, `keep 5`, `rounds 3`.

Hata kuralları: `name`, `levelId`, `order`, `section` zorunlu; `section` `normalizeSection` ile tanınmalı ve `reference` olamaz; `width` 5–6, `height` 6–9; her `Range` `[a, b]` tam sayı, `0 ≤ a ≤ b`; `SUPPORTED_OBSTACLES` dışındaki engelin aralığı `[0, 0]` değilse hata metni `"<key>: bu engel henüz motorda yok, aralık [0, 0] olmalı"`; `colors` üst sınırı 5; `ghost` üst sınırı 2.

- [ ] **Step 1: Testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { parseSpec } from '../../src/generate/spec';

const base = { name: 'x', section: 'hard', levelId: 'L13', order: 13 };

describe('parseSpec', () => {
  it('bölümden bantları doldurur', () => {
    const { spec, errors } = parseSpec(base);
    expect(errors).toEqual([]);
    expect(spec!.targets.openersMax).toBe(3);
    expect(spec!.targets.attempts).toEqual([3, 4]);
    expect(spec!.targets.simNoisyPass).toEqual([0.3, 0.8]);
    expect(spec!.obstacles.ghost).toEqual([0, 1]);
    expect(spec!.candidates).toBe(300);
  });
  it('motorda olmayan engel hata', () => {
    const { spec, errors } = parseSpec({ ...base, obstacles: { arrow: [0, 1] } });
    expect(spec).toBeNull();
    expect(errors).toContain('arrow: bu engel henüz motorda yok, aralık [0, 0] olmalı');
  });
  it('bozuk aralık, bilinmeyen bölüm, referans bölüm hata', () => {
    expect(parseSpec({ ...base, blocks: [5, 3] }).errors.length).toBeGreaterThan(0);
    expect(parseSpec({ ...base, section: 'yok' }).errors.length).toBeGreaterThan(0);
    expect(parseSpec({ ...base, section: 'reference' }).errors.length).toBeGreaterThan(0);
  });
  it('hedefler bölümü ezer', () => {
    const { spec } = parseSpec({ ...base, targets: { openersMax: 5, simNoisyPass: [0.5, 0.6] } });
    expect(spec!.targets.openersMax).toBe(5);
    expect(spec!.targets.simNoisyPass).toEqual([0.5, 0.6]);
  });
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/generate/spec.test.ts`
Expected: FAIL, modül bulunamadı.

- [ ] **Step 3: `src/generate/spec.ts`'i yaz**

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npx vitest run tests/generate/spec.test.ts`
Expected: 4 test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/spec.ts tests/generate/spec.test.ts
git commit -m "generate: brief dosyası şeması ve bölüm bantları (parseSpec)"
```

---

### Task 3: Tam dolu döşeme (`tiling.ts`)

**Files:**
- Create: `src/generate/tiling.ts`
- Test: `tests/generate/tiling.test.ts`

**Interfaces:**
- Consumes: `Rng`, `randInt`, `pick` (`src/sim/rng.ts`); `Cell` (`src/core/types.ts`).
- Produces:

```ts
/** RULES §2 paleti ve tüm döndürmeleri (tekilleştirilmiş): 1x1, 1x2, 2x1, 1x3, 3x1, 2x2, L'nin 4 yönü. */
export const SHAPES: readonly Cell[][];
export interface TilingOptions { singleMax: number; /** en fazla deneme */ attempts?: number }
/** floor[y][x] true = zemin. Her zemin hücresini tam bir kez kaplayan parça listesi; singleMax (1x1 payı) aşılırsa yeniden dener; attempts bitince null. */
export function tileFloor(rng: Rng, floor: boolean[][], opts: TilingOptions): Cell[][] | null;
```

Algoritma (sınırlı): en üst-sol boş zemin hücresini al, sol üst köşesi o hücre olacak şekilde sığan şekilleri (rastgele sırayla) dene, yerleştir, devam et; sığan yoksa 1x1 koy. Sonunda 1x1 payı `> singleMax` ise yeniden dene.

- [ ] **Step 1: Testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../src/sim/rng';
import { SHAPES, tileFloor } from '../../src/generate/tiling';

const full = (w: number, h: number): boolean[][] => Array.from({ length: h }, () => Array.from({ length: w }, () => true));

describe('tileFloor', () => {
  it('her zemin hücresini tam bir kez kaplar', () => {
    const floor = full(6, 8);
    const pieces = tileFloor(mulberry32(3), floor, { singleMax: 0.25 })!;
    const seen = new Set(pieces.flat().map((c) => `${c.x},${c.y}`));
    expect(seen.size).toBe(48);
    expect(pieces.flat().length).toBe(48);
  });
  it('duvarlı zemini atlar ve 1x1 payını sınırlar', () => {
    const floor = full(5, 6); floor[2]![2] = false; floor[3]![2] = false;
    const pieces = tileFloor(mulberry32(5), floor, { singleMax: 0.3 })!;
    expect(pieces.flat().length).toBe(28);
    expect(pieces.filter((p) => p.length === 1).length / pieces.length).toBeLessThanOrEqual(0.3);
  });
  it('aynı tohum aynı döşeme', () => {
    expect(tileFloor(mulberry32(9), full(6, 7), { singleMax: 0.25 })).toEqual(tileFloor(mulberry32(9), full(6, 7), { singleMax: 0.25 }));
  });
  it('palet 10 şekil, her şekil paletten', () => {
    expect(SHAPES.length).toBe(10);
    const pieces = tileFloor(mulberry32(1), full(6, 9), { singleMax: 0.25 })!;
    for (const p of pieces) {
      const mx = Math.min(...p.map((c) => c.x)), my = Math.min(...p.map((c) => c.y));
      const norm = p.map((c) => `${c.x - mx},${c.y - my}`).sort().join(' ');
      expect(SHAPES.map((s) => s.map((c) => `${c.x},${c.y}`).sort().join(' '))).toContain(norm);
    }
  });
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/generate/tiling.test.ts`
Expected: FAIL.

- [ ] **Step 3: `src/generate/tiling.ts`'i yaz**

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Expected: 4 test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/tiling.ts tests/generate/tiling.test.ts
git commit -m "generate: tam dolu polyomino döşeme (tileFloor)"
```

---

### Task 4: Aday kurulumu (`place.ts`)

**Files:**
- Create: `src/generate/place.ts`
- Test: `tests/generate/place.test.ts`

**Interfaces:**
- Consumes: `tileFloor` (Task 3); `ResolvedSpec` (Task 2); `validateLevel`, `COLORS` (`src/levels/schema.ts`); `createGame` (`src/core/board.ts`); `exitCells`, `sideDelta` (`src/core/exits.ts`).
- Produces:

```ts
export const PROVISIONAL_SEC_PER_BLOCK = 7;
/** Duvar şablonu: 'none' boş; 'corridor' tahtayı yatayda iki bölmeye ayıran, 1 hücrelik geçit bırakan duvar satırı (satır rastgele, 2..height-3). */
export function wallsFor(rng: Rng, spec: ResolvedSpec): Cell[];
/** Tam bir aday: duvar, döşeme, renk (her renkten ≥ 2 blok), her renge ≥ 1 çıkış, Ice Door, Shutter, Ghost; timeLimitSec = blok × PROVISIONAL_SEC_PER_BLOCK.
 *  validateLevel hata verirse ya da createGame fırlatırsa null (çağıran yeniden dener). */
export function buildCandidate(rng: Rng, spec: ResolvedSpec, variant = 'a'): LevelRecord | null;
```

Yerleşim kuralları: blok kimlikleri `encode.ts` ile uyumlu `${harf}${n}` (r1, b2…); çıkış uzunluğu = o renkteki blokların seçilen kenar eksenindeki en geniş izdüşümü (1–3), konumu kenar boyunca zemin hücresine bitişik rastgele (iç duvar çıkışı yok); Ice Door sayısı `obstacles.ice` aralığından, sayaç `[1, N − 1]`; Shutter `obstacles.shutter` aralığından, dikdörtgen `w,h ∈ [2, 3]`, içindeki her blok tamamen içeride (değilse başka dikdörtgen, 20 deneme), `count ∈ [1, N − içerideki blok]`; Ghost `obstacles.ghost` aralığından, rastgele bloklar; `brief = { section, targetMedianAttempts: attempts ? attempts[0] : undefined, intent: 'üretici: <name>' }`.

- [ ] **Step 1: Testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/core/board';
import { buildCandidate } from '../../src/generate/place';
import { parseSpec } from '../../src/generate/spec';
import { validateLevel } from '../../src/levels/schema';
import { mulberry32 } from '../../src/sim/rng';

const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, blocks: [8, 12], colors: [3, 4], obstacles: { ghost: [1, 1], ice: [1, 1], shutter: [1, 1] } }).spec!;

describe('buildCandidate', () => {
  it('50 tohumda geçerli, aralıklarda, her renge çıkış', () => {
    let ok = 0;
    for (let s = 1; s <= 50; s++) {
      const l = buildCandidate(mulberry32(s), spec);
      if (!l) continue;
      ok++;
      expect(validateLevel(l).errors).toEqual([]);
      expect(() => createGame(l)).not.toThrow();
      expect(l.blocks.length).toBeGreaterThanOrEqual(8);
      expect(l.blocks.length).toBeLessThanOrEqual(12);
      expect(l.blocks.filter((b) => b.ghost).length).toBe(1);
      expect(l.exits.filter((e) => (e.iceCount ?? 0) > 0).length).toBe(1);
      expect(l.shutters!.length).toBe(1);
      for (const c of new Set(l.blocks.map((b) => b.color))) expect(l.exits.some((e) => e.color === c)).toBe(true);
      expect(l.timeLimitSec).toBe(l.blocks.length * 7);
    }
    expect(ok).toBeGreaterThanOrEqual(30);
  });
  it('tam dolu: zemin hücresi boş kalmaz', () => {
    const l = buildCandidate(mulberry32(2), spec)!;
    expect(l.blocks.flatMap((b) => b.cells).length + l.walls.length).toBe(l.width * l.height);
  });
  it('koridor şablonu iki bölme kurar', () => {
    const s2 = parseSpec({ name: 't', section: 'hard', levelId: 'L13', order: 13, walls: 'corridor' }).spec!;
    const l = buildCandidate(mulberry32(4), s2)!;
    const rows = new Set(l.walls.map((w) => w.y));
    expect(rows.size).toBe(1);
    expect(l.walls.length).toBe(l.width - 1);
  });
  it('sığmayan brief null döner', () => {
    const s3 = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [28, 30], colors: [5, 5] }).spec!;
    expect(buildCandidate(mulberry32(1), s3)).toBeNull();
  });
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

- [ ] **Step 3: `src/generate/place.ts`'i yaz**

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Expected: 4 test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/place.ts tests/generate/place.test.ts
git commit -m "generate: aday kurulumu (duvar, döşeme, renk, çıkış, engel)"
```

---

### Task 5: Hatta süre kancası (`pipeline.ts`)

**Files:**
- Modify: `src/difficulty/pipeline.ts` (`PipelineOptions`, sims öncesi)
- Test: `tests/difficulty/pipeline.test.ts` (varsa genişlet, yoksa oluştur)

**Interfaces:**
- Produces: `PipelineOptions.timeLimitFor?: (level: LevelRecord, optimal: OptimalResult) => number`. Verilmişse ve `optimal.status === 'solved'` ise simülasyon ve metrikler `{ ...level, timeLimitSec: timeLimitFor(level, optimal) }` ile çalışır; `DifficultyEntry` yeni alan `timeLimitSec: number` taşır (kullanılan değer).

- [ ] **Step 1: Testi yaz**

```ts
it('timeLimitFor süreyi değiştirir ve girişe yazar', () => {
  const level = board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 99 });
  const e = analyzeDifficulty({ ...level, brief: {} }, { sim: false, timeLimitFor: () => 12 });
  expect(e.timeLimitSec).toBe(12);
  expect(e.metrics!.timeLimitSec).toBe(12);
  const e2 = analyzeDifficulty({ ...level, brief: {} }, { sim: false });
  expect(e2.timeLimitSec).toBe(99);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

- [ ] **Step 3: Kancayı ekle**

- [ ] **Step 4: Tüm testleri çalıştır**

Run: `npm run check`
Expected: tümü PASS (mevcut `toDifficultyJson` çıktısına `timeLimitSec` eklenir; `levels/difficulty.json` yeniden üretilmez, alan okuyucular için isteğe bağlıdır).

- [ ] **Step 5: Commit**

```bash
git add src/difficulty/pipeline.ts tests/difficulty/pipeline.test.ts
git commit -m "difficulty: timeLimitFor kancası (üretici süreyi en kısa çözümden türetir)"
```

---

### Task 6: Ölçüm ve huni (`evaluate.ts`)

**Files:**
- Create: `src/generate/evaluate.ts`
- Test: `tests/generate/evaluate.test.ts`

**Interfaces:**
- Consumes: `analyzeDifficulty`, `DifficultyEntry`, `PipelineOptions` (Task 5); `estimateOptimalSeconds` (`src/difficulty/metrics.ts`); `noisyGreedy`, `lookahead` (`src/sim/agents.ts`); `ResolvedSpec`.
- Produces:

```ts
export const FUNNEL_STAGES = ['schema', 'solvable', 'optimal', 'locks', 'bands', 'sim', 'diversity'] as const;
export type Stage = (typeof FUNNEL_STAGES)[number];
export interface Evaluation {
  level: LevelRecord;            // süre güncellenmiş kopya
  entry: DifficultyEntry | null; // schema aşamasında elendiyse null
  /** Elendiği aşama; 'kept' = son aşamaya kadar geçti (çeşitlilik seçimi search'te). */
  stage: Stage | 'kept';
  reasons: string[];             // "yer değiştirme 4, bant [1, 3]" gibi
  fitness: number | null;        // bantlara toplam uzaklık; 0 = hepsi içinde; kept dışında null
  unverified: boolean;
}
export interface EvaluateOptions { maxStates?: number; timeLimitMs?: number; simRuns?: number; now?: () => number }
/** timeLimitSec = round(mid(timeBand) × estimateOptimalSeconds), [4·N, 10·N] içine kırpılır. */
export function timeLimitFor(spec: ResolvedSpec): (level: LevelRecord, optimal: OptimalResult) => number;
export function bandDistance(value: number | null, band: Range): number; // içinde 0; dışında |uzaklık| / max(1, b − a); null → 1
export function evaluateCandidate(level: LevelRecord, spec: ResolvedSpec, opts?: EvaluateOptions): Evaluation;
```

Aşama kuralları: `schema` = `validateLevel` hata; `solvable` = `flags` "çözümsüz" ya da "HATALI"; `optimal` = `flags` "doğrulanamadı" (`unverified = true`); `locks` = `flags` "HATALI: kilit" ya da `gates` açılamayan kapı; `bands` = `repositions`, `openers ≤ openersMax`, `ghostRequired` (spec null değilse eşit), `timeBudgetRatio` timeBand içinde, `index` indexBand içinde, hepsi için `bandDistance` toplamı `> 0` ise elenir ve `reasons` dolar; `sim` = `simPass.noisy25` (anahtar `Agent.name`; `noisyGreedy(0.25).name === 'noisy25'`) simNoisyPass dışında; geçenler `stage: 'kept'`, `fitness` = bant uzaklıkları toplamı (hepsi içinde olduğundan 0) + `|mid(simNoisyPass) − simPass| + |mid(indexBand) − index| / 10` (bant içi sıralama için). Varsayılanlar: `maxStates 200_000`, `timeLimitMs 2_000`, `simRuns 50`; simülasyon yalnız `noisyGreedy(0.25)` ve `lookahead(2)` (pipeline `runAllAgents` tüm ajanları koşturur: `PipelineOptions.agents?: Agent[]` eklenir, varsayılan `AGENTS`).

- [ ] **Step 1: Testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { bandDistance, evaluateCandidate, timeLimitFor } from '../../src/generate/evaluate';
import { parseSpec } from '../../src/generate/spec';
import { board, exit } from '../helpers';

const easy = { ...board(['AB.', '...'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)], timeLimitSec: 14 }), brief: {} };
const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 6, height: 8, targets: { repositions: [0, 0] } }).spec!;

describe('evaluateCandidate', () => {
  it('bandDistance', () => {
    expect(bandDistance(2, [1, 3])).toBe(0);
    expect(bandDistance(5, [1, 3])).toBe(1);
    expect(bandDistance(null, [1, 3])).toBe(1);
  });
  it('kolay tahta kept, süre en kısadan türetilir', () => {
    const e = evaluateCandidate(easy, spec, { simRuns: 20 });
    expect(e.stage).toBe('kept');
    expect(e.fitness).not.toBeNull();
    expect(e.level.timeLimitSec).toBeGreaterThanOrEqual(8);
    expect(e.level.timeLimitSec).toBeLessThanOrEqual(20);
    expect(e.entry!.metrics!.simPass['noisy25']).toBeDefined();
    expect(Object.keys(e.entry!.metrics!.simPass).length).toBe(2);
  });
  it('bant dışı: yer değiştirme bandı [3, 4] eler ve nedeni yazar', () => {
    const s2 = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, targets: { repositions: [3, 4] } }).spec!;
    const e = evaluateCandidate(easy, s2, { simRuns: 10 });
    expect(e.stage).toBe('bands');
    expect(e.reasons.some((r) => r.includes('yer değiştirme'))).toBe(true);
  });
  it('bütçe aşımı optimal aşamasında, unverified işaretli', () => {
    const e = evaluateCandidate(easy, spec, { maxStates: 1, simRuns: 10 });
    expect(e.stage).toBe('optimal');
    expect(e.unverified).toBe(true);
  });
  it('şema hatası schema aşamasında', () => {
    const e = evaluateCandidate({ ...easy, blocks: [] }, spec);
    expect(e.stage).toBe('schema');
    expect(e.entry).toBeNull();
  });
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

- [ ] **Step 3: `PipelineOptions.agents` ekle, `src/generate/evaluate.ts`'i yaz**

- [ ] **Step 4: Testleri çalıştır**

Run: `npm run check`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/evaluate.ts tests/generate/evaluate.test.ts src/difficulty/pipeline.ts
git commit -m "generate: aday ölçümü ve eleme hunisi (evaluateCandidate)"
```

---

### Task 7: Arama, mutasyon, çeşitlilik (`search.ts`)

**Files:**
- Create: `src/generate/search.ts`
- Test: `tests/generate/search.test.ts`

**Interfaces:**
- Consumes: `buildCandidate` (Task 4); `Evaluation`, `Stage`, `FUNNEL_STAGES` (Task 6); `featurize`/`Features` (entry.features); `Rng`.
- Produces:

```ts
/** Aynı sınıf (şekil+renk+ghost) blokların yer değiştirmesini ve kimlikleri yok sayan anahtar: duvarlar + hücre→(renk,şekil,ghost) + çıkışlar + shutter'lar. */
export function canonicalKey(level: LevelDef): string;
export type MutationKind = 'recolor' | 'exitShift' | 'iceCount' | 'ghostMove' | 'split' | 'merge';
/** Bir mutasyon uygular; sonuç validateLevel'dan geçmezse null. */
export function mutate(rng: Rng, level: LevelRecord, spec: ResolvedSpec, kind?: MutationKind): LevelRecord | null;
/** En uzak nokta seçimi: en iyi fitness ile başlar, özellik uzayında (11 boyut, Öklid) en uzak olanı ekler. */
export function selectDiverse(kept: Evaluation[], k: number): Evaluation[];
export type Evaluator = (levels: LevelRecord[]) => Promise<Evaluation[]>;
export interface FunnelCounts { [stage: string]: { in: number; out: number } } // FUNNEL_STAGES sırasıyla; 'optimal' için ek alan unverified
export interface GenerationResult {
  spec: ResolvedSpec; candidates: number; unique: number; rounds: number;
  funnel: FunnelCounts; unverified: number;
  kept: Evaluation[];     // selectDiverse sonucu, keep adet, fitness artan
  elapsedMs: number;
}
export interface GenerateOptions { evaluate: Evaluator; now?: () => number; log?: (line: string) => void }
export async function generate(spec: ResolvedSpec, opts: GenerateOptions): Promise<GenerationResult>;
```

`generate` akışı: `rng = mulberry32(spec.seed)`; tur 0: `spec.candidates` aday `buildCandidate` ile (null'lar `schema.out`'a sayılır), kanonik tekilleştirme, ölçüm; her tur `r = 1..rounds`: en iyi `keep × 4` `kept` adayından her birine 3 mutasyon (`kind` rastgele), tekilleştir, ölçüm; en sonda `selectDiverse(keptAll, spec.keep)`. Huni sayımları her ölçümde `stage`'e göre birikir: aday `in` sayısına girer, elendiği aşamada `out`'a; `kept` olanlar tüm aşamalardan geçer; `diversity` aşaması `in = keptAll.length`, `out = keptAll.length − seçilen`.

- [ ] **Step 1: Testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { canonicalKey, generate, mutate, selectDiverse } from '../../src/generate/search';
import { evaluateCandidate, type Evaluation } from '../../src/generate/evaluate';
import { buildCandidate } from '../../src/generate/place';
import { parseSpec } from '../../src/generate/spec';
import { mulberry32 } from '../../src/sim/rng';

const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, blocks: [6, 8], colors: [2, 3], candidates: 12, keep: 2, rounds: 1 }).spec!;
const fakeEval = async (levels: Parameters<typeof evaluateCandidate>[0][]): Promise<Evaluation[]> =>
  levels.map((level, i) => ({ level, entry: null, stage: i % 3 === 0 ? 'bands' : 'kept', reasons: [], fitness: i % 3 === 0 ? null : i, unverified: false }));

describe('search', () => {
  it('canonicalKey kimlikten ve aynı sınıf takasından bağımsız', () => {
    const l = buildCandidate(mulberry32(1), spec)!;
    const renamed = { ...l, blocks: l.blocks.map((b) => ({ ...b, id: 'x' + b.id })) };
    expect(canonicalKey(renamed)).toBe(canonicalKey(l));
    const recolored = { ...l, blocks: l.blocks.map((b, i) => (i === 0 ? { ...b, color: b.color === 'red' ? 'blue' : 'red' } : b)) };
    expect(canonicalKey(recolored)).not.toBe(canonicalKey(l));
  });
  it('mutasyonlar geçerli level üretir ya da null', () => {
    const l = buildCandidate(mulberry32(2), spec)!;
    for (const kind of ['recolor', 'exitShift', 'iceCount', 'ghostMove', 'split', 'merge'] as const) {
      const m = mutate(mulberry32(3), l, spec, kind);
      if (m) expect(canonicalKey(m)).not.toBe(canonicalKey(l));
    }
  });
  it('generate determinist, huni toplamları tutar, keep kadar döner', async () => {
    const a = await generate(spec, { evaluate: fakeEval, now: () => 0 });
    const b = await generate(spec, { evaluate: fakeEval, now: () => 0 });
    expect(a.kept.map((e) => canonicalKey(e.level))).toEqual(b.kept.map((e) => canonicalKey(e.level)));
    expect(a.kept.length).toBe(2);
    expect(a.funnel['schema']!.in).toBe(a.candidates);
    expect(a.funnel['diversity']!.in - a.funnel['diversity']!.out).toBe(2);
    expect(a.unique).toBeLessThanOrEqual(a.candidates);
  });
  it('selectDiverse en iyi fitness ile başlar', () => {
    const l = buildCandidate(mulberry32(1), spec)!;
    const mk = (f: number, v: number): Evaluation => ({ level: l, entry: { features: Object.fromEntries(['moves','repo','openers','decision','options','freedom','gates','ghost','time','sim','random'].map((k) => [k, v])) } as never, stage: 'kept', reasons: [], fitness: f, unverified: false });
    const sel = selectDiverse([mk(2, 0.5), mk(0, 0.1), mk(1, 0.9)], 2);
    expect(sel[0]!.fitness).toBe(0);
    expect(sel[1]!.fitness).toBe(1);
  });
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

- [ ] **Step 3: `src/generate/search.ts`'i yaz**

- [ ] **Step 4: Testleri çalıştır**

Expected: 4 test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/search.ts tests/generate/search.test.ts
git commit -m "generate: tohumlu arama, mutasyonlar, kanonik tekilleştirme, çeşitlilik"
```

---

### Task 8: Paralel ölçüm (`pool.ts`, `worker.ts`)

**Files:**
- Create: `src/generate/pool.ts`, `src/generate/worker.ts`
- Test: `tests/generate/pool.test.ts`

**Interfaces:**
- Consumes: `evaluateCandidate`, `EvaluateOptions`, `Evaluation` (Task 6); `Evaluator` (Task 7).
- Produces:

```ts
/** jobs ≤ 1: seri (worker yok). jobs > 1: node:worker_threads, her worker { execArgv: ['--import', 'tsx'] }, iş dağıtımı sırayla (round-robin değil, kuyruk).
 *  Worker başlatılamazsa (error olayı) uyarı basılır ve kalan işler seri yapılır. Sonuç sırası giriş sırasıdır. */
export function makeEvaluator(spec: ResolvedSpec, opts: EvaluateOptions & { jobs: number; warn?: (m: string) => void }): Evaluator & { close(): Promise<void> };
```

`worker.ts`: `parentPort` üzerinden `{ id, level, spec, opts }` alır, `evaluateCandidate` çalıştırır, `{ id, evaluation }` gönderir (`DifficultyEntry` JSON'lanabilir: `Map`/`Set` yok; `sims.records` düşürülür).

- [ ] **Step 1: Testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { makeEvaluator } from '../../src/generate/pool';
import { buildCandidate } from '../../src/generate/place';
import { parseSpec } from '../../src/generate/spec';
import { mulberry32 } from '../../src/sim/rng';

const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [4, 6], colors: [2, 2] }).spec!;

describe('makeEvaluator', () => {
  it('seri ve paralel aynı sonucu verir', async () => {
    const levels = [1, 2, 3, 4].map((s) => buildCandidate(mulberry32(s), spec)).filter((l): l is NonNullable<typeof l> => l !== null);
    const serial = makeEvaluator(spec, { jobs: 1, simRuns: 10, timeLimitMs: 5000 });
    const par = makeEvaluator(spec, { jobs: 2, simRuns: 10, timeLimitMs: 5000 });
    const a = await serial(levels);
    const b = await par(levels);
    await par.close();
    expect(b.map((e) => [e.stage, e.fitness, e.level.timeLimitSec])).toEqual(a.map((e) => [e.stage, e.fitness, e.level.timeLimitSec]));
  }, 30_000);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

- [ ] **Step 3: `pool.ts` ve `worker.ts`'i yaz**

Worker dosyası `new URL('./worker.ts', import.meta.url)` ile açılır (vitest ve tsx ikisinde de çalışır; kanıt: scratchpad denemesi Node 26).

- [ ] **Step 4: Testleri çalıştır**

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/pool.ts src/generate/worker.ts tests/generate/pool.test.ts
git commit -m "generate: worker_threads ile paralel ölçüm, seri yedek"
```

---

### Task 9: Çıktı (`output.ts`)

**Files:**
- Create: `src/generate/output.ts`
- Test: `tests/generate/output.test.ts`

**Interfaces:**
- Consumes: `GenerationResult` (Task 7); `buildCards`, `renderCardsMarkdown`, `Card` (`src/levels/cards.ts`); `parseDifficulty`, `DifficultyFile` (`src/levels/difficulty.ts`); `toDifficultyJson` (`src/difficulty/report.ts`); `DEFAULT_WEIGHTS`, `DEFAULT_TIME_MODEL`.
- Produces:

```ts
/** Mevcut level'lardaki aynı levelId varyantlarından sonra harf verir (L07 a/b/c varsa d, e…); yoksa a'dan. */
export function nextVariants(existing: LevelRecord[], levelId: string, n: number): string[];
/** kept → LevelRecord[]: levelId/order spec'ten, variant nextVariants, version 1, status draft,
 *  brief: section, targetMedianAttempts (attempts[0]), intent "üretici: <name>, seed <seed>", notes "uygunluk <f>; <metrik özeti>". */
export function toRecords(result: GenerationResult, existing: LevelRecord[]): LevelRecord[];
export function difficultyFileFrom(result: GenerationResult, records: LevelRecord[]): DifficultyFile; // toDifficultyJson + parseDifficulty, entry'ler variant'a göre eşlenir
export interface Summary { name: string; seed: number; generatedAt: string; candidates: number; unique: number; rounds: number; funnel: FunnelCounts; unverified: number; kept: { variant: string; fitness: number; index: number | null; repositions: number | null; openers: number | null; simNoisy: number | null }[]; elapsedMs: number }
export function summarize(result: GenerationResult, records: LevelRecord[], generatedAt: string): Summary;
export function renderCandidatesMarkdown(records: LevelRecord[], difficulty: DifficultyFile, summary: Summary, svgDir: string): { markdown: string; svgs: { name: string; svg: string }[] };
```

Markdown: başlık, huni tablosu (aşama, giren, elenen), sonra `renderCardsMarkdown(buildCards({ levels: records, difficulty, real: null, heat: null }), { generatedAt, svgDir, curveFile: null })`.

- [ ] **Step 1: Testi yaz**

```ts
it('nextVariants mevcut varyantlardan sonra devam eder', () => {
  const ex = ['a', 'b', 'c'].map((v) => ({ ...lvl, levelId: 'L07', variant: v }));
  expect(nextVariants(ex, 'L07', 2)).toEqual(['d', 'e']);
  expect(nextVariants([], 'L13', 2)).toEqual(['a', 'b']);
});
it('toRecords, summarize ve renderCandidatesMarkdown', async () => {
  const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, blocks: [6, 8], colors: [2, 3], candidates: 8, keep: 2, rounds: 0 }).spec!;
  const result = await generate(spec, { evaluate: async (ls) => ls.map((level) => evaluateCandidate(level, spec, { simRuns: 10 })), now: () => 0 });
  const records = toRecords(result, []);
  expect(records.map((r) => r.variant)).toEqual(['a', 'b'].slice(0, records.length));
  expect(records[0]!.brief!.intent).toBe('üretici: t, seed 1');
  expect(records[0]!.brief!.notes).toContain('uygunluk');
  expect(records[0]!.status).toBe('draft');
  const summary = summarize(result, records, 'now');
  expect(summary.funnel['schema']!.in).toBe(result.candidates);
  expect(summary.kept.length).toBe(records.length);
  const difficulty = difficultyFileFrom(result, records);
  const { markdown, svgs } = renderCandidatesMarkdown(records, difficulty, summary, 't-1');
  expect(markdown).toContain('| Aşama |');
  expect(markdown).toContain('## 7. L07 a v1');
  expect(svgs.length).toBe(records.length);
});
```

Not: `rounds: 0` tur 0'dan sonra mutasyon yapmaz; `generate` bunu kabul eder (`rounds ≥ 0`).

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

- [ ] **Step 3: `src/generate/output.ts`'i yaz**

- [ ] **Step 4: Testleri çalıştır**

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/generate/output.ts tests/generate/output.test.ts
git commit -m "generate: aday kayıtları, huni özeti ve kartlı Markdown"
```

---

### Task 10: Araç, komut, README

**Files:**
- Create: `tools/levels-generate.ts`
- Modify: `package.json` (`"levels:generate": "tsx tools/levels-generate.ts"`), `README.md` (yeni "## Level üretici" bölümü "Level kartları"ndan önce; Komutlar tablosu; Klasörler), `CLAUDE.md` komut satırı Task 1'de eklendi.

**Interfaces:**
- CLI: `npm run levels:generate -- --spec levels/specs/<ad>.json [--seed N] [--count N] [--keep N] [--rounds N] [--jobs N] [--out levels/generated]`; `--jobs` varsayılanı `max(1, os.availableParallelism() − 1)`.
- Çıktılar: `levels/generated/<name>-<seed>.json` (`LevelRecord[]`), `<name>-<seed>.summary.json`, `<name>-<seed>.md`, `levels/generated/<name>-<seed>/*.svg`. Mevcut `levels/levels.json` varsa `nextVariants` için okunur ve aynı `levelId` varsa `"Uyarı: Sheet'te L07 a, b, c var; yeni adaylar d, e olarak adlandırıldı."` basılır.
- Çıkış kodu: brief hatası 1; hiç `kept` yoksa 1 ve `"Huni boş: <son aşama> aşamasında hepsi elendi; brief'i gevşet."`; aksi halde 0 ve özet satırı: `"<name> seed <seed>: <candidates> aday, <unique> tekil, <kept> seçildi (<elapsed> s). Huni: schema <out> · solvable <out> · optimal <out> (doğrulanamadı <n>) · locks <out> · bands <out> · sim <out>."`

- [ ] **Step 1: Aracı yaz, scripti ekle**

- [ ] **Step 2: Küçük bir brief ile uçtan uca çalıştır**

`levels/specs/ornek.json`: `{ "name": "ornek", "section": "normal", "levelId": "L07", "order": 7, "blocks": [6, 8], "colors": [2, 3], "obstacles": { "ghost": [0, 1], "ice": [0, 1] }, "candidates": 40, "keep": 3, "rounds": 1 }`

Run: `npm run levels:generate -- --spec levels/specs/ornek.json`
Expected: çıkış 0, dört çıktı yazılır, özet satırı ve `levels.json`'da L07 a/b/c olduğu için varyant uyarısı (d, e, f) basılır; `levels/generated/ornek-1.md` panelde kartlı görünür (kartlar sıra ≤ 16 ister, bu yüzden örnek L07).

- [ ] **Step 3: README bölümünü yaz**

"## Level üretici": brief dosyası alanları (tablo: alan, anlam, varsayılan), komut ve bayraklar, çıktı dosyaları, huni aşamalarının anlamı, "seçtiğin adayı Sheet'e alma" (`levels:to-sheet -- levels/generated/<ad>-<seed>.json`, `importLevels`, `levels:pull`), uyarı: üretici Sheet'e yazmaz, son söz sende. Komutlar tablosuna satır; Klasörler'e `levels/specs/`, `levels/generated/`.

- [ ] **Step 4: Kontrol ve commit**

Run: `npm run check`
Expected: PASS.

```bash
git add tools/levels-generate.ts package.json README.md levels/specs/ornek.json levels/generated/ornek-1.json levels/generated/ornek-1.summary.json levels/generated/ornek-1.md levels/generated/ornek-1
git commit -m "tools: npm run levels:generate (brief → aday level, huni, kartlar)"
```

---

### Task 11: G2 brief dosyaları ve ilk seçim turu

**Files:**
- Create: `levels/specs/L07.json`, `levels/specs/L13.json`, `levels/specs/L16.json`
- Create (araç çıktısı): `levels/generated/L07-*.{json,summary.json,md}` + SVG klasörleri, aynı şekilde L13 ve L16

Spec §9 tablosundan: L07 normal, hedef deneme 2, `blocks [9, 12]`, `colors [3, 4]`, `obstacles { ghost: [1, 1], ice: [0, 1], shutter: [0, 1] }`, `targets { repositions: [0, 1], ghostRequired: true }`; L13 hard, hedef 3–4, `blocks [11, 14]`, `colors [4, 5]`, `walls 'corridor'`, `obstacles { ghost: [1, 2], ice: [1, 2], shutter: [0, 1] }`, `targets { repositions: [2, 3], ghostRequired: true }`; L16 super hard, hedef 5–6, `blocks [12, 15]`, `colors [4, 5]`, `walls 'corridor'`, `obstacles { ghost: [1, 2], ice: [2, 3], shutter: [1, 1] }`, `targets { repositions: [3, 4], ghostRequired: true }`. Hepsinde `candidates 300`, `keep 5`, `rounds 3`, `seed 1`.

- [ ] **Step 1: Üç brief dosyasını yaz**

- [ ] **Step 2: Üçünü çalıştır (arka planda, süreyi not et)**

Run: `npm run levels:generate -- --spec levels/specs/L07.json` (L13, L16 aynı)
Expected: her biri çıkış 0, 5 aday; huni boş kalırsa brief'teki `blocks` üst sınırı 2 düşürülerek bir kez yinelenir ve karar günlüğüne yazılır.

- [ ] **Step 3: Commit**

```bash
git add levels/specs levels/generated
git commit -m "levels: L07, L13, L16 brief dosyaları ve ilk aday turu"
```

- [ ] **Step 4: Proje sahibine seçim adımları**

Mesaj: her level için `levels/generated/<id>-1.md` kartlarına bakıp bir aday seçmesi; seçtiği varyantı Sheet'e almak için `npm run levels:to-sheet -- levels/generated/<id>-1.json` sonrası `importLevels`, Sheet'te `variant` sütununu `a` yapıp diğer adayları silmesi (ya da varyant olarak tutması), `npm run levels:pull`, `npm run levels:cards`. Bitti ölçütü: proje sahibi en az üç yeni level'ı (L07, L13, L16) Sheet'e almış.
