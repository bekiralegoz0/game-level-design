# Sunum PDF'i ve Head of PM mesajı (P1 + P2) uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `npm run report:pdf` repodaki mevcut çıktılardan (levels.json, difficulty.json, üretici özetleri, analiz CSV'si, git) on bölümlük tek dosya HTML üretir, Chrome ile A4 PDF'e basar; eksik girdisi olan bölüm dürüst bir "henüz yok" yer tutucusuyla çıkar. Yanında Head of PM'e gidecek mesajın taslağı.

**Architecture:** Üç saf modül `src/report/` altında: `model.ts` girdileri tek bir `ReportModel`'e indirger (sayılar, tablolar, grafik verileri), `automation.ts` 9. bölümün sabit metnini sayılarla doldurur, `html.ts` + `sections.ts` modeli print CSS'li HTML'e çevirir. İki yeni grafik tipi (huni, önce/sonra) ve bir akış şeması `src/analysis/charts.ts`'e eklenir. `tools/report-pdf.ts` dosyaları ve git bilgisini toplar, HTML'i yazar, Chrome'u çağırır. Kart ve eğri için mevcut `src/levels/cards.ts` kullanılır.

**Tech Stack:** TypeScript, Vitest, tsx, Node `child_process` (git ve Chrome); yeni bağımlılık yok. Chrome: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.

**Spec:** `docs/superpowers/specs/2026-11-26-ghost-uretici-pdf-design.md` §1 (bağlam eki), §8 "PDF" ve "Mesaj", §11 P1/P2.

## Global Constraints

- Yeni bağımlılık yok. PDF: "tek dosya HTML + print CSS, bu Mac'teki Google Chrome ile `--headless --print-to-pdf`" (spec §3).
- `src/core` ve `src/engine` değişmez. Rapor modülleri yalnız okur; `levels/`, `analysis/`, Sheet'e yazmaz.
- Dil Türkçe; kod ve tanımlayıcılar İngilizce. Kapakta Head of PM adı yok (spec §9).
- Görsel: "kendi paletimiz (`src/game/palette.ts`), koyu zemin üstüne doygun renkler, büyük sayılar, az metin. Block Out görseli kullanılmaz" (spec §8). Tahta resimleri yalnız `renderBoardSvg`'den.
- A4 dikey, her bölüm yeni sayfada başlar; `print-color-adjust: exact`.
- Eksik girdi hata değildir: bölüm "Henüz yok" başlıklı bir kutu ve ölçüm planı cümlesiyle çıkar; araç yine HTML yazar ve 0 ile çıkar. Yalnız `levels/levels.json` zorunludur.
- Sayılar repodan ölçülür (commit sayısı git'ten, test sayısı `tests/` taramasından, aday sayısı özet dosyalarından); metne elle sayı yazılmaz.
- Gerçek veri katmanı `tier()` (`src/analysis/stats.ts`): 10 altı "yalnızca betimleyici", 10–29 "ön sonuç", 30+ "tam".
- `npm run check` her görev sonunda yeşil; küçük commit'ler; Türkçe yorumlar.
- Spec §8 bölüm 4 (sayaçlı Ghost önce/sonra) `levels/difficulty-sayacsiz.json`'a dayanır; o dosya sayaçlı Ghost planının (Task 10, Step 2b) çıktısıdır. Bölüm 5'in (Arrow, Lock & Key, Sabit blok) önce/sonra grafikleri B1–B3 planlarında eklenir; bu planda bölüm 5 yalnız kural cümlesi ve durum gösterir.

## Review Focus

1. `levels/difficulty-sayacsiz.json` yokken (H1 bitmeden) bölüm 4 yer tutucu olmalı, araç 0 ile çıkmalı. Test: Task 2 "sayaçsız rapor yoksa counterGhost null".
2. `levels/generated/` boş ya da bir `.summary.json` bozuk: bölüm 6 "aday yok" demeli, bozuk dosya uyarıyla atlanmalı, diğerleri işlenmeli. Test: Task 5 araç adımı (bozuk dosya elle denenir) ve Task 2 "özet yoksa huni null".
3. `analysis/levels.csv` yok ya da 0 oyuncu: bölüm 8 "henüz yok, ölçüm planı"; 2 oyuncu: "yalnızca betimleyici" etiketi, karşılaştırma cümlesi yok. Test: Task 2 "gerçek veri katmanı".
4. Chrome yok ya da hata verdi: HTML yazılmış kalmalı, araç mesajla 1 ile çıkmalı; `--no-pdf` ile 0. Test: Task 5 Step 4 (yanlış `--chrome` yolu).
5. Brief metinleri (`intent`, `notes`) `<`, `&` içerebilir; HTML'de kaçırılmalı. Test: Task 4 "metin kaçırılır".

---

### Task 1: Üç yeni grafik (huni, önce/sonra, akış)

**Files:**
- Modify: `src/analysis/charts.ts` (sona ekle; mevcut `frame`, `axes`, `wrap`, `esc`, `FONT` yardımcıları kullanılır)
- Test: `tests/analysis/charts.test.ts` (yeni)

**Interfaces:**
- Produces:

```ts
export interface FunnelStage { label: string; count: number }
/** Huni: her aşama için giren sayısı, en altta kalan (kept). Çubuk genişliği ilk aşamaya oranlı. */
export function funnelChart(title: string, stages: FunnelStage[], kept: number): string;

export interface BeforeAfterItem { label: string; before: number | null; after: number | null }
/** Önce/sonra: her metrik için yan yana iki çubuk; null çubuk yerine "–". */
export function beforeAfterChart(title: string, items: BeforeAfterItem[], yLabel?: string): string;

/** Akış şeması: kutular soldan sağa, aralarında ok; 5'ten çok düğüm ikinci satıra sarar. */
export function flowChart(title: string, nodes: string[]): string;
```

- [ ] **Step 1: Başarısız testi yaz**

```ts
import { describe, expect, it } from 'vitest';
import { beforeAfterChart, flowChart, funnelChart } from '../../src/analysis/charts';

describe('rapor grafikleri', () => {
  it('huni: aşama etiketleri, genişlikler azalır, kalan sayı yazılır', () => {
    const svg = funnelChart('Huni', [{ label: 'Şema', count: 1255 }, { label: 'Çözülebilir', count: 1144 }, { label: 'Sim', count: 39 }], 5);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Şema');
    expect(svg).toContain('1255');
    expect(svg).toContain('Kalan 5');
    const widths = [...svg.matchAll(/<rect[^>]*class="stage"[^>]*width="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(widths).toHaveLength(3);
    expect(widths[0]).toBeGreaterThan(widths[1]!);
    expect(widths[1]).toBeGreaterThan(widths[2]!);
  });

  it('önce/sonra: iki çubuk, null yerine tire', () => {
    const svg = beforeAfterChart('Sayaç', [{ label: 'İndeks', before: 3, after: 5.2 }, { label: 'Kilit payı', before: null, after: 0.2 }]);
    expect((svg.match(/class="before"/g) ?? []).length).toBe(1);
    expect((svg.match(/class="after"/g) ?? []).length).toBe(2);
    expect(svg).toContain('–');
    expect(svg).toContain('5.2');
  });

  it('akış: düğüm sayısı kadar kutu, ok sayısı bir eksik', () => {
    const svg = flowChart('Hat', ['Sheet', 'pull', 'check', 'difficulty', 'cards', 'deploy', 'analyze']);
    expect((svg.match(/class="node"/g) ?? []).length).toBe(7);
    expect((svg.match(/class="arrow"/g) ?? []).length).toBe(6);
  });
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/analysis/charts.test.ts`
Expected: FAIL, `funnelChart is not a function` (ya da import hatası).

- [ ] **Step 3: Üç fonksiyonu `src/analysis/charts.ts`'e yaz**

Huni: her aşama bir `<rect class="stage">` (ortalanmış, genişlik `plotW × count / stages[0].count`, en az 4 px), solunda etiket, sağında sayı; en altta `Kalan N` metni. Önce/sonra: `class="before"` çubuk `#9fc5f5`, `class="after"` çubuk `#3e7bfa`; null değerde çubuk yok, taban çizgisinde "–". Akış: `class="node"` yuvarlatılmış dikdörtgen + metin, `class="arrow"` çizgi + üçgen uç; 5'ten çok düğümde ikinci satır. Mevcut `wrap` beyaz zemini korunur (rapor HTML'inde grafikler açık renkli panel içinde durur, Task 4).

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npx vitest run tests/analysis/charts.test.ts`
Expected: PASS (3 test).

- [ ] **Step 5: Commit**

```bash
git add src/analysis/charts.ts tests/analysis/charts.test.ts
git commit -m "charts: huni, önce/sonra ve akış şeması (sunum PDF'i için)"
```

---

### Task 2: Rapor modeli (`src/report/model.ts`)

**Files:**
- Create: `src/report/model.ts`
- Test: `tests/report/model.test.ts`

**Interfaces:**
- Consumes: `LevelRecord` (`src/levels/schema.ts`); `DifficultyFile`, `DifficultyLevel`, `findDifficulty` (`src/levels/difficulty.ts`); `RealLevelStats`, `realKey` (`src/analysis/csv.ts`); `tier`, `TIER_LABELS`, `Tier` (`src/analysis/stats.ts`); `buildCards`, `curvePoints`, `Card` (`src/levels/cards.ts`); `CurvePoint`, `FunnelStage` (`src/analysis/charts.ts`); `AutomationContent`, `automationContent` (Task 3).
- Produces:

```ts
export interface RepoFacts { commits: number; tests: number; srcLines: number; firstCommit: string; lastCommit: string; days: number }

export interface GeneratedSummary {
  name: string; seed: number; candidates: number; unique: number; rounds: number; elapsedMs: number; unverified: number;
  funnel: Record<string, { in: number; out: number }>;   // out = o aşamada elenen
}

export interface ReportInput {
  levels: LevelRecord[];
  difficulty: DifficultyFile | null;
  difficultyNoCounter: DifficultyFile | null;   // levels/difficulty-sayacsiz.json
  summaries: GeneratedSummary[];
  real: Map<string, RealLevelStats> | null;     // anahtar realKey(levelId, variant, version)
  repo: RepoFacts;
  gameUrl: string | null;
  generatedAt: Date;
}

export const MECHANICS = ['Ice Door', 'Shutter', 'Ghost', 'Sayaçlı Ghost'] as const;
export type Mechanic = (typeof MECHANICS)[number];
/** Level verisinde geçen mekanikler: Ice Door sayacı olan çıkış, Shutter listesi, ghost bloğu, ghostCounter'lı blok. Alan adları src/core/types.ts. */
export function mechanicsPresent(levels: LevelRecord[]): Mechanic[];

export interface GhostRow { label: string; index: number | null; repositions: number | null; ghostRequired: boolean | null; noisyPass: number | null }
export interface CounterPair { label: string; before: DifficultyLevel; after: DifficultyLevel }
export interface ObstaclePlan { key: 'arrow' | 'lockKey' | 'fixed'; name: string; rule: string; inEngine: boolean }
export const FUNNEL_LABELS: Record<string, string>; // schema→Şema, solvable→Çözülebilir, optimal→En kısa çözüm, locks→Kilit, bands→Bantlar, sim→Simülasyon, diversity→Çeşitlilik

export interface ReportModel {
  generatedAt: Date; gameUrl: string | null; repo: RepoFacts;
  headline: { candidates: number; liveLevels: number; draftLevels: number; mechanics: Mechanic[] };
  pipeline: string[];                       // ['Sheet', 'levels:pull', 'levels:check', 'levels:difficulty', 'levels:cards', 'deploy', 'analyze']
  generatorLoop: string[];                  // ['Brief', 'Aday üretimi', 'Çözücü', 'Simülasyon', 'Çeşitlilik', 'Seçim (tasarımcı)']
  ghost: GhostRow[];                        // ghosts > 0 olan level'lar, difficulty.json'dan
  counterGhost: { pairs: CounterPair[] } | null;   // difficultyNoCounter yoksa ya da eşleşen çift yoksa null
  obstacles: ObstaclePlan[];                // üç satır, rule spec §7'deki tanıtım cümleleri
  funnel: { summaries: GeneratedSummary[]; highlighted: GeneratedSummary | null; stages: FunnelStage[]; kept: number } | null;  // summaries boşsa null
  pack: { cards: Card[]; curve: CurvePoint[] };
  real: { players: number; tier: Tier; label: string; rows: RealLevelStats[] } | null;  // real yoksa ya da toplam oyuncu 0 ise null
  automation: AutomationContent;
}
export function buildReport(input: ReportInput): ReportModel;
```

Karar: `headline.candidates` = `summaries[].candidates` toplamı; `liveLevels` = `status === 'live'` sayısı, `draftLevels` = `'draft'` sayısı (bugün 13 draft, 0 live; PDF ikisini de yazar). `funnel.highlighted` = en çok `candidates` olan özet; `stages` onun `funnel` sırasına göre `{label, count: in}`; `kept` = son aşamanın `in − out`. `ghost` satırları `difficulty.levels` içinde `metrics.ghosts > 0` olanlar, `noisyPass = metrics.simPass.noisy25 ?? null`. `counterGhost.pairs`: `difficulty.levels` içinde `ghostCounter` taşıyan bir level'ın (levels.json'dan bakılır) `findDifficulty(difficultyNoCounter, levelId, variant)` eşi varsa çift. `real.players` = satırların `players` toplamı değil, en çok oyuncuya sahip level'ın `players` değeri (huni başı; oyuncu birimi tekrar sayılmaz).

- [ ] **Step 1: Başarısız testi yaz**

`tests/report/model.test.ts`: `tests/helpers.ts`'teki `board` ve `exit` ile üç level (biri ghost'lu, biri `ghostCounter: 2`'li), `tests/levels/cards.test.ts`'teki gibi küçük bir `DifficultyFile` (iki level, biri `metrics.ghosts: 1, repositions: 0, ghostRequired: false, simPass.noisy25: 1`), aynı iki level için `difficultyNoCounter`, bir `GeneratedSummary` (yukarıdaki L07 değerleri: candidates 1255, funnel schema in 1255/out 111 … diversity in 36/out 31), `repo = { commits: 100, tests: 402, srcLines: 12304, firstCommit: '2026-11-21', lastCommit: '2026-11-26', days: 6 }`. `row` bir `RealLevelStats` fixture'ıdır (`tests/levels/cards.test.ts`'teki gibi, `players: 12`); `m = buildReport(input)` testlerin başında bir kez kurulur.

```ts
it('başlık sayıları ve mekanikler', () => {
  const m = buildReport(input);
  expect(m.headline.candidates).toBe(1255);
  expect(m.headline.draftLevels).toBe(3);
  expect(m.headline.liveLevels).toBe(0);
  expect(m.headline.mechanics).toEqual(['Ghost', 'Sayaçlı Ghost']);
});
it('ghost tablosu yalnız ghost\'lu level\'lar', () => { expect(m.ghost.map((r) => r.label)).toEqual(['L05 a v1']); expect(m.ghost[0]!.noisyPass).toBe(1); });
it('sayaçsız rapor yoksa counterGhost null; varsa çift', () => {
  expect(buildReport({ ...input, difficultyNoCounter: null }).counterGhost).toBeNull();
  expect(m.counterGhost!.pairs.map((p) => p.label)).toEqual(['L08 a v1']);
});
it('huni: aşamalar ve kalan', () => {
  expect(m.funnel!.stages.map((s) => s.label)).toEqual(['Şema', 'Çözülebilir', 'En kısa çözüm', 'Kilit', 'Bantlar', 'Simülasyon', 'Çeşitlilik']);
  expect(m.funnel!.stages[0]!.count).toBe(1255);
  expect(m.funnel!.kept).toBe(5);
  expect(buildReport({ ...input, summaries: [] }).funnel).toBeNull();
});
it('gerçek veri katmanı', () => {
  expect(buildReport({ ...input, real: null }).real).toBeNull();
  const two = new Map([[realKey('L01', 'a', 1), { ...row, players: 2 }]]);
  expect(buildReport({ ...input, real: two }).real).toMatchObject({ players: 2, tier: 'descriptive', label: 'yalnızca betimleyici' });
  const zero = new Map([[realKey('L01', 'a', 1), { ...row, players: 0 }]]);
  expect(buildReport({ ...input, real: zero }).real).toBeNull();
});
it('paket: kartlar ve eğri', () => { expect(m.pack.cards).toHaveLength(3); expect(m.pack.curve).toHaveLength(3); });
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/report/model.test.ts`
Expected: FAIL, modül bulunamadı.

- [ ] **Step 3: `src/report/model.ts`'i yaz**

`obstacles` sabit üç satır: Arrow Block "Ok bloğu yalnız ok yönünde kayar.", Lock & Key "Anahtarlı bloklar çıkınca kilit açılır.", Sabit blok "Sabit blok yalnız çıkışa kayar."; `inEngine` false (B1–B3 planları `BlockDef` alanı eklendiğinde burayı `levels` taramasına çevirir). `automation` için Task 3'teki `automationContent(repo, real?.players ?? 0, headline.mechanics)` çağrılır; Task 3 bitene kadar bu satır geçici olarak `automation: null as never` yazılır ve Task 3'te düzeltilir.

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npx vitest run tests/report/model.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/report/model.ts tests/report/model.test.ts
git commit -m "report: rapor modeli (başlık sayıları, ghost tablosu, önce/sonra çiftleri, huni, gerçek veri katmanı)"
```

---

### Task 3: Dokuzuncu bölümün içeriği (`src/report/automation.ts`)

**Files:**
- Create: `src/report/automation.ts`
- Modify: `src/report/model.ts` (Task 2 Step 3'teki geçici `automation` satırı)
- Test: `tests/report/automation.test.ts`

**Interfaces:**
- Consumes: `RepoFacts`, `Mechanic` (Task 2).
- Produces:

```ts
export interface AutomationRow { step: string; mode: 'otomatik' | 'elle'; command: string | null }
export interface ChainStep { title: string; evidence: string }
export interface NextItem { title: string; basis: string; measures: string }
export interface AutomationContent {
  big: { label: string; value: string }[];     // üç büyük sayı
  rows: AutomationRow[];
  cycle: string[];                              // döngü süresi cümleleri
  chain: ChainStep[];                           // Ghost zinciri, 5 adım
  secondExample: string;                        // fuzz'ın bulduğu iki çekirdek hatası
  aiMethod: string[];                           // güvence katmanları
  next: NextItem[];                             // üç otomasyon
  ownership: string;
  limits: string[];
}
export function automationContent(repo: RepoFacts, realPlayers: number, mechanics: readonly string[]): AutomationContent;
```

Sabit metin (spec §8 bölüm 9; sayılar parametreden gelir):

- `big`: `{ label: 'commit', value: String(repo.commits) }`, `{ label: 'test', value: String(repo.tests) }`, `{ label: 'gün', value: String(repo.days) }`. (Spec'teki "0 satır elle kod" iddiası büyük sayı olarak değil, `aiMethod` ilk cümlesinde geçer.)
- `rows` (sırayla): çözülebilirlik ve en kısa çözüm → otomatik, `npm run levels:check -- --difficulty`; zorluk indeksi ve simüle oyuncu geçme → otomatik, `npm run levels:difficulty`; brief'ten aday üretimi ve eleme hunisi → otomatik, `npm run levels:generate`; anti-pattern uyarıları ve inceleme kartları → otomatik, `npm run levels:cards`; veri kalite kontrolü, istatistik, sürüm ve varyant karşılaştırması → otomatik, `npm run analyze`; karar günlüğü şablonu → otomatik, `docs/karar-gunlugu.md`; brief'i yazmak → elle, null; adayı seçip Sheet'te düzeltmek → elle, null; telefonda oynamak → elle, null; kuralı değiştirmek (RULES.md) → elle, null.
- `cycle`: "Sheet'te çizilen level bir dakika içinde telefonda tasarımcı modunda oynanır (PLAN.md 2. aşama bitti ölçütü).", "Yayın tek komut: `npm run deploy` kontrol, derleme ve push'u yapar.", "Rapor tek komut: `npm run analyze` veri kalitesi, istatistik ve grafikleri üretir.", "Block Out ölçeğinde karşılığı: haftalık level teslimatı, her level için çözücü raporu ve ilk veriyle karşılaştırma."
- `chain` (5 adım, `evidence` hangi sayıya bakıldığı): Ölçüm → "Ghost olan 6 level'ın hiçbirinde en kısa çözüm yer değiştirme istemiyor; dalgın simüle oyuncu L06 dışında hepsini %100 geçiyor (levels/difficulty.json)."; Teşhis → "Ghost kısıt kaldıran bir mekanik: bloklar içinden geçer, hiçbir şey engellenmez (RULES.md §9)."; Tasarım → "Sayaçlı Ghost: sayı sıfırlanınca katılaşır (RULES.md §13)."; Yan etki → "İlk kilitleyen öğe; 'yanlış sıra kilitlemez' teoremi bozuldu, kilit politikası bantlı serbest (RULES.md §5)."; Sonuç → "Çözücü budamaları kilitleyen öğeli level'da kapatıldı; kilit payı metriği zorluk indeksine girdi (ağırlık 0.10)."
- `secondExample`: "Rastgele tahta fuzz testi iki çekirdek hatası buldu: iç duvar çıkışının öbür tarafı ve aynı şeritte iki çıkış (docs/karar-gunlugu.md, 2026-11-24). Mevcut level'larda ikisi de görünmüyordu; test olmasa yayına girerdi."
- `aiMethod`: `` `Kod yazmadan ${repo.days} günde ${repo.commits} commit, ${repo.tests} test, ${bin} bin satır.` `` (bin = `Math.round(repo.srcLines / 1000)`); "Tek doğru kaynak: RULES.md; belirsiz madde varsayılmaz, sorulur."; "Değişmez kurallar: CLAUDE.md (tek kural motoru, level'lar veridir, son söz tasarımcıda)."; "Her kural maddesine en az bir test; motor aynasına diferansiyel fuzz (300 rastgele tahta)."; "Her iş tasarım dokümanı ve planla; her karar karar günlüğünde gerekçesiyle."; "Yapay zekanın çıktısını güvenilir kılan şey kurallar ve ölçümdür; PM'in işi bunları kurmaktır."
- `next`: "Simüle oyuncuları gerçek hamle kayıtlarıyla kalibre etmek" / "mevcut `--calibrate` ve `moveLog` (olay şeması v2)" / "simüle geçme ile gerçek ilk denemede geçme arasındaki fark"; "Hedef zorluk eğrisinden brief dosyalarını türetmek" / "`src/levels/sections.ts` bantları ve `levels/specs/*.json`" / "16 level'ın tamamı tek komutla aday turuna girer"; "Canlı veriden 'ayar gerektiren level' uyarısı" / "`npm run analyze` sürüm karşılaştırması ve hedef bantlar" / "hedef bandın dışına çıkan level sayısı".
- `ownership`: "Block Out level hattını brief'ten yayına, ölçümden ayara uçtan uca üstlenmek istiyorum. Araç seti ve döngü bu repoda çalışıyor: tasarımcı brief yazar ve seçer, sistem üretir, çözer, simüle eder ve ölçer; her sürüm karar günlüğüne gerekçesiyle girer. Level tasarımı bir retention kaldıracıdır; onu ölçülebilir yönetmek istiyorum."
- `limits`: `` `Gerçek veri: ${realPlayers} oyuncu; ölçüm sistemi iddia ediliyor, ölçüm sonucu değil.` ``; "Prototip ölçeği: 5–6 × 6–9 tahta, 16 level."; `` `Block Out sözlüğünün yalnız ${mechanics.length} mekaniği: ${mechanics.join(', ')}.` ``; "Simüle oyuncular gerçek veriyle kalibre edilmedi."

- [ ] **Step 1: Başarısız testi yaz**

```ts
it('sayılar metne girer, tablo 10 satır, sahiplik cümlesi dar', () => {
  const c = automationContent({ commits: 100, tests: 402, srcLines: 12304, firstCommit: '2026-11-21', lastCommit: '2026-11-26', days: 6 }, 2, ['Ghost', 'Sayaçlı Ghost']);
  expect(c.big.map((b) => b.value)).toEqual(['100', '402', '6']);
  expect(c.rows).toHaveLength(10);
  expect(c.rows.filter((r) => r.mode === 'otomatik')).toHaveLength(6);
  expect(c.aiMethod[0]).toBe('Kod yazmadan 6 günde 100 commit, 402 test, 12 bin satır.');
  expect(c.chain).toHaveLength(5);
  expect(c.next).toHaveLength(3);
  expect(c.ownership).toContain('Block Out level hattını');
  expect(c.limits[0]).toBe('Gerçek veri: 2 oyuncu; ölçüm sistemi iddia ediliyor, ölçüm sonucu değil.');
  expect(c.limits[2]).toBe('Block Out sözlüğünün yalnız 2 mekaniği: Ghost, Sayaçlı Ghost.');
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/report/automation.test.ts`
Expected: FAIL, modül bulunamadı.

- [ ] **Step 3: `src/report/automation.ts`'i yaz, `model.ts`'te `automation: automationContent(input.repo, real?.players ?? 0, headline.mechanics)` bağla**

- [ ] **Step 4: Testleri çalıştır**

Run: `npx vitest run tests/report`
Expected: PASS (model ve automation).

- [ ] **Step 5: Commit**

```bash
git add src/report/automation.ts src/report/model.ts tests/report/automation.test.ts
git commit -m "report: otomasyon haritası ve sahiplik bölümü içeriği"
```

---

### Task 4: HTML ve bölümler (`src/report/html.ts`, `src/report/sections.ts`)

**Files:**
- Create: `src/report/html.ts`, `src/report/sections.ts`
- Test: `tests/report/html.test.ts`

**Interfaces:**
- Consumes: `ReportModel` (Task 2); `funnelChart`, `beforeAfterChart`, `flowChart`, `curveChart` (Task 1, mevcut); `COLORS`, `BOARD_COLORS` (`src/game/palette.ts`); `Card.svg`.
- Produces:

```ts
// html.ts
export function escapeHtml(s: string): string;
/** Tek dosya: <!doctype html>, <style> (print CSS), kapak + 10 <section>. */
export function renderReportHtml(m: ReportModel): string;
// sections.ts
export const SECTION_TITLES: readonly string[];   // 10 başlık, spec §8 sırası
export function renderSections(m: ReportModel): string[];   // her biri `<section class="page" id="b1">…</section>`
export function placeholder(title: string, plan: string): string;   // "Henüz yok" kutusu
```

Tasarım kararları (yapımcıya bırakılanlardan, spec §10): sayfa zemini `BOARD_COLORS.wall` (#141729), metin `#eef1ff`, vurgu renkleri `COLORS`; büyük sayılar 64 px, bölüm başlığı 28 px, gövde 12 px; grafikler ve tahta SVG'leri beyaz `.panel` içinde (SVG'ler beyaz zeminli üretildiği için), köşe 8 px. `@page { size: A4 portrait; margin: 12mm }`, `.page { break-after: page; min-height: 100% }`, `* { -webkit-print-color-adjust: exact; print-color-adjust: exact }`. Yazı tipi `-apple-system, Segoe UI, Roboto, sans-serif` (charts.ts ile aynı). Kapak: başlık "Ghost Block: level hattı", alt başlık "Brief'ten yayına, ölçümden ayara", tarih, oyun linki (varsa), kişi adı yok.

Bölümler (`renderSections` sırası, spec §8):

1. Özet: iddia cümlesi (= `automation.ownership` ilk cümlesi), üç büyük sayı (`headline.candidates` "üretilen aday", `headline.draftLevels + liveLevels` "level (N yayında)", `headline.mechanics.length` "ölçülen mekanik"), `flowChart('Döngü', ['Fikir', 'Üretim', 'Ölçüm', 'Karar'])`.
2. Sistem: `flowChart('Level hattı', m.pipeline)` ve `flowChart('Üretici döngüsü', m.generatorLoop)`; her komut için tek satır açıklama (CLAUDE.md "Komutlar" listesindeki cümleler).
3. Ghost neden kolay: `m.ghost` tablosu (Level, İndeks, Yer değiştirme, Ghost zorunlu, Dalgın geçme %) + iki cümle: "Ghost kısıt kaldırır" ve Hollow Gecko karşılaştırması (spec §1: "Gecko Out'taki Hollow Gecko (level ~797) aynı mekanik, geç ve başka mekaniklerin üstüne bindirilerek veriliyor"). `m.ghost` boşsa `placeholder('Ghost ölçümü', 'npm run levels:difficulty çalıştırılınca dolar.')`.
4. Sayaçlı Ghost deneyi: `m.counterGhost` null ise `placeholder('Önce/sonra ölçümü', 'Sayaçlı Ghost planının 10. görevi (levels/difficulty-sayacsiz.json) bitince dolar.')`; değilse her çift için `beforeAfterChart(label, [İndeks, Yer değiştirme, Kilit payı, Dalgın geçme])` (`metrics.lockShare ?? null`, `simPass.noisy25 ?? null`).
5. Kombinasyon engelleri: `m.obstacles` üç kart: ad, kural cümlesi, durum rozeti ("motorda" / "planlı"). Önce/sonra grafikleri B1–B3 planlarında.
6. Üretici: `funnelChart(\`${highlighted.name} seed ${highlighted.seed}\`, stages, kept)`; tüm özetler tablosu (ad, seed, aday, tekil, tur, doğrulanamayan, süre s); "aynı brief ve seed aynı adayları üretir" cümlesi. `m.funnel` null ise `placeholder('Üretici hunisi', 'npm run levels:generate çıktıları levels/generated/ altına gelince dolar.')`.
7. Paket: `curveChart('Zorluk eğrisi', m.pack.curve)` ve kart galerisi (her `Card.svg` ve altında `levelId variant vN · bölüm · indeks`), 4 sütun.
8. Gerçek veri: `m.real` null ise `placeholder('Gerçek veri', 'Henüz yok. Ölçüm planı: medyan deneme, ilk denemede geçme, "az kaldı" kayıpları; 10 oyuncuda ön sonuç, 30 oyuncuda tam.')`; değilse katman rozeti (`real.label`) ve satır tablosu (Level, Oyuncu, Deneme, Medyan deneme, İlk denemede geçme); `tier === 'descriptive'` ise "karşılaştırma cümlesi kurulmaz" notu.
9. Otomasyon haritası ve sahiplik: `automation.big` üç büyük sayı; `rows` iki sütunlu tablo (adım, otomatik/elle, komut `<code>`); `cycle` liste; `chain` beş kutulu `flowChart` + altında her adımın `evidence` satırı; `secondExample`; `aiMethod` liste; `next` üç kart (başlık, neye dayanır, neyi ölçer); `ownership` vurgulu paragraf; `limits` liste. İki sayfa: `chain`'den önce `break-before: page`.
10. Sonraki adımlar: kalan engeller (`obstacles` içinde `inEngine === false` olanlar), kalibrasyon, A/B planı (L07 varyant testi ve SRM kontrolü `npm run analyze`'de hazır).

- [ ] **Step 1: Başarısız testi yaz**

`tests/report/html.test.ts`, Task 2'deki girdiyle `buildReport` sonrası:

```ts
it('kapak, 10 bölüm, print CSS, link', () => {
  const html = renderReportHtml({ ...m, gameUrl: 'https://ornek.netlify.app' });
  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect((html.match(/<section class="page"/g) ?? []).length).toBe(10);
  expect(html).toContain('@page');
  expect(html).toContain('size: A4 portrait');
  expect(html).toContain('https://ornek.netlify.app');
  expect(html).toContain('Ghost Block: level hattı');
  for (const t of SECTION_TITLES) expect(html).toContain(escapeHtml(t));
});
it('eksik veri yer tutucu', () => {
  const html = renderReportHtml(buildReport({ ...input, difficultyNoCounter: null, summaries: [], real: null }));
  expect((html.match(/class="placeholder"/g) ?? []).length).toBe(3);
  expect(html).toContain('Henüz yok');
});
it('metin kaçırılır', () => {
  const html = renderReportHtml(buildReport({ ...input, levels: [{ ...input.levels[0]!, brief: { section: 'normal', intent: 'a < b & c' } }, ...input.levels.slice(1)] }));
  expect(html).toContain('a &lt; b &amp; c');
  expect(html).not.toContain('a < b & c');
});
it('dokuzuncu bölüm: tablo, zincir, sahiplik', () => {
  const html = renderReportHtml(m);
  expect(html).toContain('id="b9"');
  expect(html).toContain('npm run levels:generate');
  expect(html).toContain('Block Out level hattını');
  expect((html.match(/class="big"/g) ?? []).length).toBeGreaterThanOrEqual(6);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/report/html.test.ts`
Expected: FAIL, modül bulunamadı.

- [ ] **Step 3: `sections.ts` ve `html.ts`'i yaz**

- [ ] **Step 4: Testleri ve tip kontrolünü çalıştır**

Run: `npm run check`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/report/html.ts src/report/sections.ts tests/report/html.test.ts
git commit -m "report: tek dosya HTML, print CSS, on bölüm ve yer tutucular"
```

---

### Task 5: Araç (`tools/report-pdf.ts`), komut, CI, README

**Files:**
- Create: `tools/report-pdf.ts`
- Modify: `package.json` (`"report:pdf": "tsx tools/report-pdf.ts"`), `CLAUDE.md` (Komutlar listesine satır), `README.md` (yeni bölüm "Sunum PDF'i"), `.github/workflows/ci.yml` (son adım `- run: npm run report:pdf -- --no-pdf`), `.gitignore` (`docs/sunum/*.pdf` hariç tutulmaz: PDF teslim dosyasıdır, commit'lenir; HTML de commit'lenir)
- Create (araç çıktısı): `docs/sunum/ghost-block.html`, `docs/sunum/ghost-block.pdf`
- Create: `docs/sunum/sunum.json` → `{ "gameUrl": null }` (proje sahibi Netlify adresini buraya yazar ya da `--url` verir)

**Interfaces:**
- Consumes: `buildReport`, `ReportInput`, `RepoFacts`, `GeneratedSummary` (Task 2); `renderReportHtml` (Task 4); `parseDifficulty` (`src/levels/difficulty.ts`); `realLevelStats` (`src/analysis/csv.ts`).
- Komut satırı (dosyanın ilk yorum satırı, mevcut araçlardaki gibi):

```
// npm run report:pdf [--out docs/sunum/ghost-block.html] [--pdf docs/sunum/ghost-block.pdf] [--no-pdf]
//   [--chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"] [--url https://…]
```

Toplama: `levels/levels.json` (yoksa hata, çıkış 1: "Önce npm run levels:pull"); `levels/difficulty.json` ve `levels/difficulty-sayacsiz.json` (`parseDifficulty`, yoksa null); `levels/generated/*.summary.json` (her biri `JSON.parse`, hata verende `console.warn` ve atla); `analysis/levels.csv` (`realLevelStats`, yoksa null); `RepoFacts`: `commits = git rev-list --count HEAD`, `firstCommit/lastCommit = git log --reverse --format=%ad --date=short` ilk ve son satır, `days` = iki tarih arası gün + 1, `tests` = `tests/**/*.ts` içinde `/^\s*(it|test)\(/m` eşleşme sayısı, `srcLines` = `src/**/*.ts` + `tools/*.ts` satır toplamı; git yoksa `commits 0`, tarihler bugün, uyarı. `gameUrl`: `--url` > `docs/sunum/sunum.json`.gameUrl > null.

PDF: `--no-pdf` yoksa Chrome yolu (`--chrome` > varsayılan) `existsSync` ile kontrol; `execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', \`--print-to-pdf=${abs(pdf)}\`, \`file://${abs(html)}\`], { stdio: 'pipe' })`; hata ya da dosya yoksa `console.error('HTML yazıldı: …; PDF üretilemedi. Chrome yolu için --chrome, yalnız HTML için --no-pdf.')` ve çıkış 1. Başarıda `Yazıldı: docs/sunum/ghost-block.html, docs/sunum/ghost-block.pdf (N sayfa bilgisi yok)`.

- [ ] **Step 1: `tools/report-pdf.ts`'i yaz, `package.json` komutunu ekle**

- [ ] **Step 2: Yalnız HTML**

Run: `npm run report:pdf -- --no-pdf`
Expected: çıkış 0; `docs/sunum/ghost-block.html` var; `grep -c 'class="page"' docs/sunum/ghost-block.html` → 10; `grep -c 'class="placeholder"'` → 1 (yalnız bölüm 4: `analysis/levels.csv` 2 oyuncuyla "yalnızca betimleyici" katmanda dolu, üretici özetleri mevcut).

- [ ] **Step 3: Bozuk özet dosyası**

`levels/generated/bozuk-9.summary.json` içine `{` yaz, `npm run report:pdf -- --no-pdf` → uyarı satırı, çıkış 0, HTML'de diğer özetler var. Dosyayı sil.

- [ ] **Step 4: Chrome hatası**

Run: `npm run report:pdf -- --chrome /yok/chrome`
Expected: HTML yazılmış, hata mesajı, çıkış 1.

- [ ] **Step 5: PDF**

Run: `npm run report:pdf`
Expected: çıkış 0; `docs/sunum/ghost-block.pdf` var; Önizleme'de açılır: koyu zemin, kapak, her bölüm yeni sayfada, grafikler beyaz panelde okunaklı, 9. bölüm iki sayfa. Taşan ya da kesilen öğe varsa `sections.ts`/`html.ts` CSS'i düzelt ve yeniden bas.

- [ ] **Step 6: README, CLAUDE.md, CI**

README'ye "Sunum PDF'i" bölümü: ne üretir, `docs/sunum/sunum.json` içine Netlify adresi, komut, Chrome yoksa `--no-pdf`, eksik bölümlerin nasıl dolduğu (difficulty-sayacsiz için sayaçlı Ghost planı, gerçek veri için `npm run analyze`). CLAUDE.md Komutlar: "- `npm run report:pdf`: sunum HTML ve PDF'i (`docs/sunum/`); `-- --no-pdf` yalnız HTML". CI'ya `--no-pdf` adımı.

Run: `npm run check`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add tools/report-pdf.ts package.json CLAUDE.md README.md .github/workflows/ci.yml docs/sunum/sunum.json docs/sunum/ghost-block.html docs/sunum/ghost-block.pdf
git commit -m "tools: npm run report:pdf (tek dosya HTML, Chrome ile PDF); README, CI"
```

---

### Task 6: Mesaj taslağı

**Files:**
- Create: `docs/sunum/mesaj.md`
- Modify: `README.md` ("Sunum PDF'i" bölümüne mesaj dosyasının yeri)

Dosya içeriği (spec §8 "Mesaj": en çok dört cümle, "beni yeniden değerlendirin" yok, demo teklifi var; `{OYUN}` ve `{PDF}` yerlerini proje sahibi doldurur):

```markdown
# Head of PM mesajı (LinkedIn)

Gönderim: PDF bittikten ve paket telefonda oynandıktan sonra. `{OYUN}` Netlify adresi, `{PDF}` PDF linki (Drive ya da repo).

---

Merhaba [ad], süreçten bu yana Block Out kurallarıyla, brief'ten yayına kadar ölçen bir level hattı kurdum: üretici aday üretiyor, çözücü ve simüle oyuncular eliyor, gerçek veri karar günlüğüne giriyor. Oyun telefonda açılıyor ({OYUN}), sistem ve bulgular PDF'te ({PDF}); özellikle Ghost'un neden zorluk eklemediği ve sayaçlı Ghost deneyi ilginizi çekebilir. Hepsi kod yazmadan, kural ve testle yönetilen yapay zekayla beş günde çıktı. On beş dakikalık bir demo için uygun bir vaktiniz olursa sevinirim.

---

Notlar

- Üçüncü cümle isteğe bağlı; mesaj uzun geliyorsa çıkar.
- Cevap gelmezse bir hafta sonra tek satır: "PDF'in 9. bölümü (otomasyon haritası) kısa bir okuma; görüşmek isterseniz buradayım."
```

- [ ] **Step 1: Dosyayı yaz, README'ye satır ekle**
- [ ] **Step 2: Commit**

```bash
git add docs/sunum/mesaj.md README.md
git commit -m "docs: Head of PM mesaj taslağı"
```

---

## Bitti ölçütleri (spec §11 P1 + P2)

- `npm run report:pdf` bu Mac'te PDF üretir; CI `--no-pdf` ile HTML üretir.
- On bölüm var; sayaçlı Ghost planı bitmeden bölüm 4, `npm run analyze` 10 oyuncuya ulaşmadan bölüm 8 yer tutucu. B1–B3 planları bölüm 5'e önce/sonra ekler.
- Dokuzuncu bölümdeki sayılar git ve `tests/` taramasından gelir; sahiplik paragrafı ve sınırlar spec §8'deki metinle aynı.
- `docs/sunum/mesaj.md` taslağı; son hal PDF ve Netlify adresiyle proje sahibinde.
