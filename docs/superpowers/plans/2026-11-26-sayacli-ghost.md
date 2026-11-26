# Sayaçlı Ghost (H1) uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Üzerinde sayaç taşıyan, sayaç sıfırlanınca katılaşan Ghost: kural, motor, hızlı ayna, çözücü (kilit payı), zorluk indeksi, oyun görseli ve tanıtım ekranı, Sheet hücre kodu, kartlar ve üretici; sonunda L08 brief'i sayaçlı Ghost'la aday üretir.

**Architecture:** Katılaşma `exitedCount`'un fonksiyonudur (Ice Door ve Shutter gibi): core'da `isGhostSolid(state, block)` tek karar noktası (`makeCtx`), engine'de blok başına `ghostCounter` ve `generateMoves`'ta etkin ghost bayrağı; durum anahtarına alan gerekmez. Kilitleyen öğe içeren level'larda çözücü budamaları kapanır ve yeni `scanLocks` (hızlı motor üstünde ileri BFS + geri "canlı" yayılımı) kilit payını ölçer; diğer level'larda kilit payı tanım gereği 0 ve hiçbir şey değişmez.

**Tech Stack:** TypeScript, Vitest, canvas çizimi (`src/game/render.ts`), tsx; yeni bağımlılık yok.

**Spec:** `docs/superpowers/specs/2026-11-26-ghost-uretici-pdf-design.md` §6 (kural, veri, görsel, kilit payı, çözücü bütçesi), §9 kararlar (kilit bantlı serbest), §11 H1 bitti ölçütü. Kaynak satırları: `.superpowers/sdd/…` keşif raporu bu planın Interfaces bloklarına işlendi.

## Global Constraints

- RULES.md §13 yazılmadan motor değişmez (CLAUDE.md 1. kural: kural önce `src/core`'a, `tests/engine` kırılmadan `src/engine`'e).
- Kural: sayaç her çıkışta 1 azalır (Ice Door/Shutter gibi tüm çıkışlar sayılır); sıfırda ghost katılaşır (içinden geçilmez, hücreleri doludur), kendi rengindeki çıkıştan yine çıkar; geri dönmez; sayaçsız ghost bugünkü gibi. Tanıtım cümlesi: "Sayı sıfırlanınca hayalet katılaşır."
- Veri: `BlockDef.ghostCounter?: number` (≥ 1, yalnız `ghost: true` blokta). Sheet hücre kodu `g1*3` (yıldızdan sonra sayı; bloğun her hücresinde aynı).
- Katılaşma anında hiçbir blok ghost içinde olamaz (bloklar ghost içinde duramaz; çıkış sürüklemeyi bitirir). Sürükleme sırasında katılaşırsa sürüklenen blok en yakın geçerli konuma oturur (mevcut `snapPosition`).
- Kilit politikası (proje sahibi kararı): kilitleyen öğeli level'larda yanlış sıra kilitleyebilir; kilit payı bantları Normal 0, Hard ≤ 0.30, Super Hard ≤ 0.60; ısınma/tanıtım/nefes 0. Kilitlenen oyuncu yeniden başlatır (geri alma yok).
- Kilit payı tanımı (bu planın kararı, spec §6'nın uygulanabilir hali): ulaşılabilir durum uzayında, canlı (kazanılabilir) bir durumdan yapılan çıkış hamlelerinin ölü (kazanılamaz) duruma götürenlerinin payı. Kilitleyen öğe yoksa 0. Bütçe aşılırsa `null` ("doğrulanamadı").
- `src/engine` ile `src/core` diferansiyel fuzz'ı (300 tahta) sayaçlı ghost'lu tahtalarla da geçer.
- Her görev sonunda `npm run check` yeşil; küçük commit'ler; Türkçe yorum, İngilizce tanımlayıcı.
- Oyun görseli özgün (RULES §10): sayı ghost'un üstünde, katılaşınca kesik çizgi düz çizgiye, yarı saydamlık tam opaklığa döner.

## Review Focus

1. Sürükleme sırasında başka bloğun çıkışıyla ghost katılaşır ve sürüklenen blok ghost hücrelerinin üstündedir: blok en yakın geçerli konuma oturmalı, çakışma kalmamalı. Test: Task 2 "sürükleme ortasında katılaşma".
2. Sayaç blok sayısından büyükse ghost hiç katılaşmaz; `validateLevel` bunu uyarı (hata değil) olarak söylemeli. Test: Task 8 şema.
3. İki sayaçlı ghost aynı anda katılaşırsa (aynı sayaç) ikisi de katı olur, üst üste değillerdir (zaten duramazlar). Test: Task 2.
4. Eski `levels.json` ve Sheet verisi (`ghostCounter` yok) birebir aynı davranır; `levels:pull` sürüm parmak izi sayaç değişince değişir. Test: Task 8 pull fingerprint.
5. Kilit taraması bütçeyi aşarsa aday elenir ve "doğrulanamadı" sayılır; araç asılı kalmaz. Test: Task 5 `maxStates: 1`.

---

### Task 1: RULES.md §13, §5 ve karar günlüğü

**Files:**
- Modify: `RULES.md` (§5 satır 39, §9 sonuna not, §11, yeni §13), `docs/karar-gunlugu.md`

- [ ] **Step 1: RULES.md'yi güncelle**

§5 "Yanlış sıra oyunu kilitlemez, yalnızca yolu uzatır." → "Sayaçlı Ghost ve (planlanan) tek yönlü Arrow dışında yanlış sıra oyunu kilitlemez, yalnızca yolu uzatır. Kilitleyen öğeli level'larda çözücü kilit payını ölçer (Normal 0, Hard en çok %30, Super Hard en çok %60); kilitlenen oyuncu yeniden başlatır."

§11: "sayaçlı Ghost" planlanan listesinden çıkar.

Yeni bölüm "## 13. Sayaçlı Ghost" (§12'den sonra): Global Constraints'teki kural maddeleri birebir; hücre kodu; tanıtım cümlesi; "Bir tahtada en fazla iki ghost" sınırı sayaçlı için de geçerli.

- [ ] **Step 2: Karar günlüğü girişi** `### 2026-11-26 — Sayaçlı Ghost`: kural, kilit payı tanımı ve neden (yol ağırlıklı sıra sayımı yerine çıkış kenarı payı: tek BFS ile ölçülebilir), çözücü budamalarının kilitleyen öğeli level'da kapanması, teorem notunun (satır 47-52) artık yalnız kilitleyen öğesiz level'lar için geçerli olduğu.

- [ ] **Step 3: Commit**

```bash
git add RULES.md docs/karar-gunlugu.md
git commit -m "rules: §13 Sayaçlı Ghost, §5 kilit politikası"
```

---

### Task 2: Core kuralı

**Files:**
- Modify: `src/core/types.ts` (`BlockDef.ghostCounter?`, `BlockState.ghostCounter?`), `src/core/board.ts` (`toBlockState`, `createGame` doğrulama), `src/core/drag.ts` (`makeCtx` satır 65), yeni `src/core/ghost.ts`
- Test: `tests/core/ghost.test.ts` (yeni `describe('Sayaçlı Ghost (RULES 13)')`)

**Interfaces:**
- Produces (`src/core/ghost.ts`):

```ts
/** Sayaçlı ghost ve sayaç dolmuşsa katı: içinden geçilmez. Sayaçsız ghost hiç katılaşmaz. */
export function isGhostSolid(state: GameState, block: BlockState): boolean; // block.ghost && block.ghostCounter !== undefined && state.exitedCount >= block.ghostCounter
/** Üstünde gösterilecek kalan sayı; sayaçsız ghost için null. */
export function ghostRemaining(state: GameState, block: BlockState): number | null; // max(0, counter − exitedCount)
/** Level'da kilitleyebilen öğe var mı (sayaçlı ghost; ileride tek yönlü Arrow). */
export function hasLockingElements(level: LevelDef): boolean;
```
- `createGame`: `ghostCounter` varsa `ghost` true ve tam sayı ≥ 1 olmalı, aksi halde `Error("Blok X: ghostCounter yalnız ghost blokta ve en az 1")`.
- `makeCtx` (drag.ts:65): `const target = b.ghost && !isGhostSolid(state, b) ? ghost : solid;`

- [ ] **Step 1: Testleri yaz** (tests/core/ghost.test.ts, `board()` + `ghosts` seçeneği; sayaç için `opts.ghostCounters?: Record<string, number>` helper'a eklenir)

```ts
describe('Sayaçlı Ghost (RULES 13)', () => {
  // G ghost, sayaç 1; A kırmızı solda, çıkış sağda G'nin ardında; B mavi üstte kendi çıkışına komşu.
  const lvl = board(['AG.', 'B..'], { A: 'red', G: 'green', B: 'blue' }, { ghosts: ['G'], ghostCounters: { G: 1 }, exits: [exit('ea', 'red', 'right', 2, 0), exit('eb', 'blue', 'left', 0, 1), exit('eg', 'green', 'bottom', 1, 1)] });
  it('sayaç dolmadan ghost geçilir, dolunca katıdır', () => {
    const s0 = createGame(lvl);
    expect(blockMoves(s0, 'A').exits.length).toBe(1);          // G'nin içinden geçip çıkar
    const s1 = applyExit(s0, 'B');                              // sayaç 1 → katı
    expect(isGhostSolid(s1, getBlock(s1, 'G'))).toBe(true);
    expect(blockMoves(s1, 'A').exits.length).toBe(0);
    expect(ghostRemaining(s0, getBlock(s0, 'G'))).toBe(1);
    expect(ghostRemaining(s1, getBlock(s1, 'G'))).toBe(0);
  });
  it('katı ghost yine kendi çıkışından çıkar ve çıkışı sayılır', () => { /* applyExit(s1,'G') exitedCount 2 */ });
  it('sayaçsız ghost hiç katılaşmaz', () => { /* ghostCounters yok: 5 çıkıştan sonra da isGhostSolid false */ });
  it('sürükleme ortasında katılaşma: ghost üstündeki blok en yakın geçerli konuma oturur', () => { /* startDrag A ghost üstüne; applyExit(B) ile yeni state; endDrag → A ghost hücresinde değil */ });
  it('iki sayaçlı ghost aynı anda katılaşır', () => { /* iki ghost sayaç 1; bir çıkış → ikisi de katı */ });
  it('createGame: sayaç ghost olmayan blokta ya da 0 ise hata', () => { /* expect(() => createGame(...)).toThrow(/ghostCounter/) */ });
});
```

- [ ] **Step 2: Çalıştır, başarısız olduğunu gör** — Run: `npx vitest run tests/core/ghost.test.ts` Expected: FAIL (`isGhostSolid` yok).
- [ ] **Step 3: `src/core/ghost.ts`'i yaz, types/board/drag'ı güncelle, `tests/helpers.ts` `board()`'a `ghostCounters` ekle**
- [ ] **Step 4: Tüm core testleri** — Run: `npx vitest run tests/core` Expected: PASS (mevcut 14 ghost testi dahil).
- [ ] **Step 5: Commit** `core: sayaçlı ghost (isGhostSolid, ghostRemaining); makeCtx etkin ghost`

---

### Task 3: Hızlı ayna (engine) ve diferansiyel fuzz

**Files:**
- Modify: `src/engine/compile.ts` (sınıf anahtarı satır 221 `|g3`; `CompiledLevel.ghostCounter: Int16Array` blok başına, 0 = sayaçsız; `hasLocking: boolean`), `src/engine/moves.ts` (satır 113-116 ve 201: etkin ghost = `ghost[b] === 1 && (ghostCounter[b] === 0 || s.exitedCount < ghostCounter[b])`), `tests/helpers.ts` `RandomBoardOptions.ghostCounters?: boolean` (ghost'ların yarısına sayaç `[1, blok−1]`)
- Test: `tests/engine/compile.test.ts` ("sayaçlı ghost ayrı sınıf, ghostCounter derlenir"), `tests/engine/moves.test.ts` ("sayaç dolunca generateMoves ghost'u katı sayar: core ile aynı küme"), `tests/engine/fuzz.test.ts` (fuzz `ghostCounters: true`; `boardsWithCounter > 20` iddiası)

**Interfaces:** `cl.ghostCounter[b]`, `cl.hasLocking` sonraki görevlerde okunur. Hash değişmez (katılık `pos`'tan türer).

- [ ] **Step 1: Testleri yaz, başarısız gör** (compile: iki ghost farklı sayaçla farklı `classOf`; moves: Task 2'deki tahta, bir çıkıştan sonra `generateMoves` = `blockMoves`).
- [ ] **Step 2: Uygula.** - [ ] **Step 3:** `npx vitest run tests/engine` PASS; `npm run bench:engine` hız ≥ eskisinin %90'ı. - [ ] **Step 4: Commit** `engine: sayaçlı ghost aynası, fuzz`

---

### Task 4: Çözücü budamaları ve durum anahtarı

**Files:**
- Modify: `src/solver/solve.ts` (`stateKey` satır 39-47: `g` yerine `g3`), `src/solver/optimal.ts` (satır 398: `exitFirst: !cl.hasLocking`; sonuç alanı `pruned: boolean`), `src/solver/orders.ts` (kilitleyen öğeli level'da `scanOrders` `status: 'skipped'` döner ve `deadEnds` boş; neden alanı `skippedReason: 'locking'`), `src/difficulty/pipeline.ts` satır 151 (`HATALI: kilit` yalnız `!hasLocking`)
- Test: `tests/solver/optimal.test.ts` ("sayaçlı ghost: çıkış-önce budaması kapalı; kaba kuvvet BFS ile aynı uzunluk" 20 rastgele sayaçlı tahta; "sayaçsız tahtada pruned true"), `tests/solver/orders.test.ts` (kilitleyen level'da `status === 'skipped'`; mevcut teorem testleri `ghostCounters: false` ile aynen)

- [ ] **Step 1: Testler RED** - [ ] **Step 2: Uygula** - [ ] **Step 3:** `npx vitest run tests/solver tests/difficulty` PASS - [ ] **Step 4: Commit** `solver: kilitleyen öğede çıkış-önce budaması ve sıra mirası kapalı`

---

### Task 5: Kilit taraması (`scanLocks`)

**Files:**
- Create: `src/solver/locks.ts`
- Test: `tests/solver/locks.test.ts`

**Interfaces:**

```ts
export interface LockOptions { maxStates?: number /* 200_000 */; timeLimitMs?: number /* 10_000 */; now?: () => number }
export interface LockExample { exits: string[] /* kilide götüren çıkış sırası, blok kimlikleri */ }
export interface LockReport {
  status: 'complete' | 'partial' | 'none';  // none: kilitleyen öğe yok (payı 0)
  states: number; deadStates: number;
  exitEdges: number; deadExitEdges: number;   // canlı durumlardan çıkan çıkış hamleleri ve ölüye götürenleri
  lockShare: number | null;                  // deadExitEdges / exitEdges; partial → null
  examples: LockExample[];                   // en fazla 3, en kısa
  elapsedMs: number;
}
export function scanLocks(level: LevelDef, opts?: LockOptions): LockReport;
```

Algoritma: hızlı motorla ileri BFS (StateTable + CSR ardıl listeleri, `maxStates` aşılırsa `partial`); kazanılmış durumlar canlı; ters kenarlarla geriye yayılım; canlı durumlardan çıkan `EXITED` hamleleri say, hedefi ölü olanları say; örnek: ölü duruma ilk giren çıkış hamlesinin kök yolundaki çıkış dizisi.

- [ ] **Step 1: Testler**: Task 2 tahtası → `lockShare` > 0 ve örnek `['B']`; aynı tahta sayaçsız → `status 'none'`, `lockShare 0`; sayaç = blok sayısı (hiç katılaşmaz) → 0; `maxStates: 1` → `partial`, `null`.
- [ ] **Step 2: RED** - [ ] **Step 3: Uygula** - [ ] **Step 4: PASS** - [ ] **Step 5: Commit** `solver: scanLocks (kilit payı)`

---

### Task 6: Zorluk metriği ve özelliği

**Files:**
- Modify: `src/difficulty/metrics.ts` (`LevelMetrics.lockShare: number | null`, `locksStatus`), `src/difficulty/features.ts` (`FEATURE_NAMES` + `'lock'`, etiket "Kilit payı", formül `clamp01(lockShare / 0.6)`), `src/difficulty/index.ts` (`DEFAULT_WEIGHTS.lock: 0.10`, diğerleri yeniden normalize), `src/difficulty/pipeline.ts` (`hasLocking` ise `scanLocks` çağrısı; `EngineInfo.locksMs`; flag `'kilit payı doğrulanamadı'`), `src/difficulty/report.ts` (sütun "Kilit payı"), `src/levels/difficulty.ts` (tip), `src/levels/cards.ts` (satır: "Kilit payı %x"), `src/levels/sections.ts` (`lockBand: [0, 0] | [0, 0.3] | [0, 0.6]`), `src/levels/antipatterns.ts` (`lock.offBand` uyarısı; `order.deadEnd` kilitleyen level'da susar)
- Test: `tests/difficulty/pipeline.test.ts` (sayaçlı tahtada `metrics.lockShare` > 0, `features.lock` > 0; sayaçsızda 0), `tests/levels/antipatterns.test.ts` (`lock.offBand`), `tests/difficulty/calibrate.test.ts` ağırlık toplamı 1

- [ ] RED → uygula → `npm run check` PASS → Commit `difficulty: kilit payı metriği ve lock özelliği`

Not: `levels/difficulty.json` yeniden üretilir (`npm run levels:difficulty`), mevcut level'ların indeksi yalnız normalizasyon kadar kayar; commit'e dahil.

---

### Task 7: Oyun görseli, tanıtım ekranı, canlı sayaç

**Files:**
- Modify: `src/game/render.ts` (`drawBlock` imzasına `ghostSolid: boolean` ve `counter: number | null`; katı ghost normal blok gibi; sayı Ice Door sayısı gibi `text()`; `gateRects` sayaçlı ghost `counter === n` için parıltı), `src/game/app.ts` (satır 198-204 katılaşma parıltısı aynı yoldan), `src/game/flow.ts` (`Obstacle` + `'counterGhost'`; `levelObstacles`: `ghostCounter` varsa), `src/game/intro.ts` (`INTROS.counterGhost`: başlık "Sayaçlı Ghost", cümle "Sayı sıfırlanınca hayalet katılaşır.", resim: kesik çizgili blok + sayı → düz blok), `src/game/designer.ts` (uyarılar zaten kartlardan gelir; "kilit payı" satırı), `src/analysis/board-svg.ts` (`ghost-count` metni, `data-counter`)
- Test: `tests/game/flow.test.ts` (`levelObstacles` `counterGhost` döner, sayaçsız ghost'ta dönmez), `tests/analysis/board-svg.test.ts` (`class="ghost-count"`), `tests/game/progress.test.ts` değişmez

- [ ] RED → uygula → PASS → tarayıcıda (`npm run dev`, `?design=1`, test fixture'ı `tests/fixtures/counter-ghost.json`) ekran görüntüsü: sayı görünür, bir çıkıştan sonra ghost düz çizgiye döner → Commit `game: sayaçlı ghost çizimi, tanıtım ekranı`

---

### Task 8: Sheet hücre kodu, şema, parmak izi, Apps Script README

**Files:**
- Modify: `src/levels/parse.ts` (`BLOCK_RE = /^([rbgyp])(\d+)(?:\*(\d*))?$/`; hücreler arası sayaç tutarlılığı; satır 93 taşma kontrolü), `src/levels/encode.ts` (`*3`), `src/levels/schema.ts` (`ghostCounter` tam sayı ≥ 1 ve `ghost` true; blok sayısından büyükse uyarı "hiç katılaşmaz"), `src/levels/pull.ts` (`layoutFingerprint` + `ghostCounter`), `src/levels/antipatterns.ts` (`variantsDifferOnlyByGhost` strip sayaç), `tools/sheets/Code.gs` README satırı `['g1*3', 'sayaçlı ghost: yıldızdan sonra sayı (her hücrede aynı)']`, `tools/levels-to-sheet.ts` Draft tipi `ghostCounter?`
- Test: `tests/levels/parse.test.ts` (`g1*3` → `ghostCounter 3`; hücreler farklı sayaçta hata; `r1*` eski davranış), `tests/levels/encode.test.ts` gidiş dönüş, `tests/levels/schema.test.ts` (uyarı), `tests/levels/pull.test.ts` (parmak izi değişir)

- [ ] RED → uygula → PASS → Commit `levels: g1*3 hücre kodu, şema ve parmak izi`

---

### Task 9: Üretici: sayaçlı ghost

**Files:**
- Modify: `src/generate/spec.ts` (`SUPPORTED_OBSTACLES` + `counterGhost`; `targets.lockShare?: Range` varsayılan bölümden `lockBand`), `src/generate/place.ts` (`obstacles.counterGhost` kadar ghost'a sayaç `[1, N − 2]`), `src/generate/search.ts` (mutasyon `ghostCounter`: ±1 / ekle / kaldır; `canonicalKey` `/g3`), `src/generate/evaluate.ts` (`locks` aşaması: `lockShare` bandı; `null` → 'optimal' gibi doğrulanamadı; kilitleyen öğeli adayda bütçe `spec.maxStates` için `scanLocks`), `src/generate/output.ts` (özet `lockShare`), README tablo
- Test: `tests/generate/spec.test.ts`, `tests/generate/place.test.ts` (sayaç aralığı), `tests/generate/search.test.ts` (mutasyon), `tests/generate/evaluate.test.ts` (Task 2 tahtası normal bölümde `locks` aşamasında elenir, hard bölümde geçer)

- [ ] RED → uygula → PASS → Commit `generate: sayaçlı ghost üretimi ve kilit payı bandı`

---

### Task 10: L08 brief'i ve doğrulama

**Files:**
- Modify: `levels/specs/L08.json` (`obstacles.counterGhost: [1, 1]`, `targets.lockShare: [0.05, 0.3]`), `tests/fixtures/counter-ghost.json` (Task 7'de yazıldı)
- Create (araç çıktısı): `levels/generated/L08-1.*`

- [ ] **Step 1:** `npm run levels:generate -- --spec levels/specs/L08.json` → 5 aday, özet `lockShare` 0.05–0.3.
- [ ] **Step 2:** `npm run levels:difficulty` ve `npm run levels:cards` (mevcut level'lar değişmemeli; kartlarda "Kilit payı" satırı).
- [ ] **Step 2b (önce/sonra ölçümü, spec §11 H1 ölçütü):** `tools/levels-difficulty.ts`'e `--strip-counter` bayrağı: level'ların `ghostCounter` alanını atıp aynı raporu `levels/difficulty-sayacsiz.{md,json}`'a yazar. L08 adayları için iki rapor yan yana: indeks, yer değiştirme, kilit payı, dalgın geçme. Test: `tests/difficulty/report.test.ts` içinde strip fonksiyonu (`stripCounters(levels)`) sayaçları siler, başka alanı değiştirmez.
- [ ] **Step 3:** Tarayıcıda `?design=1` ile bir L08 adayı (geçici `--source` değil: fixture) oynanır, katılaşma görülür; ekran görüntüsü.
- [ ] **Step 4: Commit** `levels: L08 sayaçlı ghost adayları; difficulty ve kartlar yenilendi`
- [ ] **Step 5: Proje sahibine:** `npm run deploy`, telefonda fixture yerine Sheet'e aldığı L08 adayıyla deneme; Apps Script değişmedi (olay şeması aynı).
