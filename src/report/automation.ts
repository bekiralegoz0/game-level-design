// Dokuzuncu bölüm: otomasyon haritası ve sahiplik. Metin sabittir; sayılar repodan ölçülmüş girdiden gelir.
import type { ExperimentSummary } from './discrimination';
import type { RepoFacts } from './types';

export interface AutomationRow {
  step: string;
  mode: 'otomatik' | 'elle';
  command: string | null;
}

export interface ChainStep {
  title: string;
  /** Bu adımda hangi sayıya ya da kurala bakıldı. */
  evidence: string;
}

export interface NextItem {
  title: string;
  basis: string;
  measures: string;
}

/** Canlıda otomasyon haritası satırı: ne tetikler, bugün nasıl, canlıda ne olur, neyi ölçer. */
export interface ProductionItem {
  title: string;
  trigger: string;
  today: string;
  live: string;
  measure: string;
}

/** Yapılan iş ve iterasyonu: neden gerekti, ne çıktı. */
export interface IterationItem {
  title: string;
  why: string;
  result: string;
}

export interface AutomationContent {
  /** Üç büyük sayı. */
  big: { label: string; value: string }[];
  rows: AutomationRow[];
  cycle: string[];
  chain: ChainStep[];
  secondExample: string;
  production: ProductionItem[];
  iterations: IterationItem[];
  next: NextItem[];
  ownership: string;
  limits: string[];
}

export function automationContent(repo: RepoFacts, realPlayers: number, mechanics: readonly string[], experiments: readonly ExperimentSummary[] = []): AutomationContent {
  void repo.srcLines;
  const pts = (v: number | null): string => (v === null ? '–' : `${Math.round(Math.abs(v) * 100)} puan`);
  const flipExp = experiments.find((e) => e.obstacle === 'flip') ?? null;
  const flipResult = flipExp
    ? `Aynı hat, ikinci fikir: Flip Door ${flipExp.pairs} tahtada ölçüldü; indeks ${flipExp.deltaIndex === null ? '–' : (flipExp.deltaIndex >= 0 ? '+' : '') + flipExp.deltaIndex.toFixed(1)}, kilit payı ${pts(flipExp.deltaLock)}, dalgın geçme ${pts(flipExp.deltaNoisyPass)} ${flipExp.deltaNoisyPass !== null && flipExp.deltaNoisyPass < 0 ? 'düştü' : 'değişti'}; ${flipExp.agents.length} simüle oyuncudan ${flipExp.discriminating}'i farkı gördü.`
    : 'Aynı hat ikinci bir engel fikrine (Flip Door: her çıkışta dönen kapı) uygulandı; önce/sonra ölçümü ve ajan karşılaştırması deney dosyaları gelince dolar.';
  const rows: AutomationRow[] = [
    { step: 'Çözülebilirlik ve en kısa çözüm', mode: 'otomatik', command: 'npm run levels:check -- --difficulty' },
    { step: 'Zorluk indeksi ve simüle oyuncu geçme oranı', mode: 'otomatik', command: 'npm run levels:difficulty' },
    { step: "Brief'ten aday üretimi ve eleme hunisi", mode: 'otomatik', command: 'npm run levels:generate' },
    { step: 'Anti-pattern uyarıları ve inceleme kartları', mode: 'otomatik', command: 'npm run levels:cards' },
    { step: 'Veri kalite kontrolü, istatistik, sürüm ve varyant karşılaştırması', mode: 'otomatik', command: 'npm run analyze' },
    { step: 'Karar günlüğü şablonu', mode: 'otomatik', command: 'docs/karar-gunlugu.md' },
    { step: "Brief'i yazmak", mode: 'elle', command: null },
    { step: "Adayı seçip Sheet'te düzeltmek", mode: 'elle', command: null },
    { step: 'Telefonda oynamak', mode: 'elle', command: null },
    { step: 'Kuralı değiştirmek (RULES.md)', mode: 'elle', command: null },
  ];
  return {
    big: [
      { label: 'otomatik kontrol (test)', value: String(repo.tests) },
      { label: 'otomatik adım', value: String(rows.filter((r) => r.mode === 'otomatik').length) },
      { label: 'elle adım', value: String(rows.filter((r) => r.mode === 'elle').length) },
    ],
    rows,
    cycle: [
      "Sheet'te çizilen level bir dakika içinde telefonda tasarımcı modunda oynanır (PLAN.md 2. aşama bitti ölçütü).",
      'Yayın tek komut: npm run deploy kontrol, derleme ve push\'u yapar.',
      'Rapor tek komut: npm run analyze veri kalitesi, istatistik ve grafikleri üretir.',
      'Block Out ölçeğinde karşılığı: haftalık level teslimatı, her level için çözücü raporu ve ilk veriyle karşılaştırma.',
    ],
    chain: [
      { title: 'Ölçüm', evidence: "Ghost olan 6 level'ın hiçbirinde en kısa çözüm yer değiştirme istemiyor; dalgın simüle oyuncu L06 dışında hepsini %100 geçiyor (levels/difficulty.json)." },
      { title: 'Teşhis', evidence: 'Ghost kısıt kaldıran bir mekanik: bloklar içinden geçer, hiçbir şey engellenmez (RULES.md §9).' },
      { title: 'Tasarım', evidence: 'Sayaçlı Ghost: sayı sıfırlanınca katılaşır (RULES.md §13).' },
      { title: 'Yan etki', evidence: "İlk kilitleyen öğe; 'yanlış sıra kilitlemez' teoremi bozuldu, kilit politikası bantlı serbest (RULES.md §5)." },
      { title: 'Sonuç', evidence: "Çözücü budamaları kilitleyen öğeli level'da kapatıldı; kilit payı metriği zorluk indeksine girdi (ağırlık 0.10)." },
    ],
    secondExample:
      'Rastgele tahta fuzz testi iki çekirdek hatası buldu: iç duvar çıkışının öbür tarafı ve aynı şeritte iki çıkış (docs/karar-gunlugu.md, 2026-11-24). Mevcut level\'larda ikisi de görünmüyordu; test olmasa yayına girerdi.',
    production: [
      {
        title: 'Yeni engel fikri aynı hatta',
        trigger: 'Tasarımcı bir engel fikri getirir (örnek: Flip Door).',
        today: 'Kural bölümü, motor, çözücü, simülasyon, hücre kodu ve üretici bandı elle eklenir; önce/sonra ölçümü --strip-* ile alınır.',
        live: 'Fikir bir brief ve kural maddesiyle girer; önce/sonra ölçümü, ajan ayırt etme tablosu ve aday turu tek komutla üretilir; karar tabloya bakılarak verilir.',
        measure: 'Fikirden ölçülmüş adaya geçen süre ve iki deneyde de farkı gören ajan sayısı.',
      },
      {
        title: 'Yayın kapısı',
        trigger: "Sheet'te bir level değişir ya da yeni level eklenir.",
        today: "Tasarımcı 'npm run levels:check -- --difficulty' çalıştırır; hata varsa yayın elle durdurulur.",
        live: 'Sheet değişince kontrol kendiliğinden koşar: çözülebilirlik, en kısa çözüm, kilit payı, bölüm bandı, anti-pattern. Hata ya da bant dışı varsa yayın kapısı kapanır ve tasarımcıya hücre adresiyle söylenir.',
        measure: 'Yayına giden hatalı level sayısı (hedef 0) ve kapının açılma süresi.',
      },
      {
        title: 'Haftalık teslimat üretimi',
        trigger: 'Yeni bölüm ya da level sırası için hedef zorluk eğrisi.',
        today: "Her level için brief dosyası elle yazılır, 'npm run levels:generate' adayları üretir, tasarımcı seçer.",
        live: 'Hedef eğriden brief dosyaları türetilir; bir komut 16 level için aday turunu koşar, kartları ve huni özetini üretir. Tasarımcı yalnız seçer ve düzeltir.',
        measure: 'Teslimat başına tasarımcı saati; seçilen aday başına üretilen aday sayısı.',
      },
      {
        title: 'Zorluk eğrisi bekçisi',
        trigger: 'Her yayın ve her haftalık rapor.',
        today: "Kartlar ('npm run levels:cards') bant dışı level'ı uyarıyla işaretler; bakmak tasarımcıya kalır.",
        live: 'Tahmini indeks ve gerçek medyan deneme bölüm bandının dışına çıkınca uyarı gider; eğri grafiği raporla birlikte güncellenir.',
        measure: 'Bant dışı level sayısı ve ne kadar süre bant dışında kaldığı.',
      },
      {
        title: 'Gerçek veriyle kalibrasyon',
        trigger: 'Bir level-sürüm 30 oyuncuya ulaşır.',
        today: "'npm run levels:difficulty -- --calibrate' elle çalıştırılır; ağırlıklar dosyaya elle yazılır.",
        live: 'Zorluk ağırlıkları ve simüle oyuncu zaman modeli gerçek medyan deneme, ilk denemede geçme ve hamle kayıtlarıyla her hafta yeniden uyarlanır; tahmin ile gerçek arasındaki fark raporlanır.',
        measure: 'Tahmini indeks ile gerçek medyan deneme arasındaki sıra korelasyonu.',
      },
      {
        title: 'Ayar gerektiren level uyarısı',
        trigger: "Günlük olay analizi ('npm run analyze').",
        today: 'Rapor üretilir; sürüm ve varyant karşılaştırması okunur, karar günlüğüne elle yazılır.',
        live: 'Veri kalitesi temizse hedef bandın dışına çıkan level, varyant kayması (SRM) ve kırılmış şema otomatik uyarı olur; karar günlüğüne taslak giriş düşer, tasarımcı onaylar.',
        measure: 'Uyarıdan ayara geçen süre; ayardan sonra bant içine dönen level payı.',
      },
      {
        title: 'Varyant testi',
        trigger: 'Bir level için konum ya da sayaç kararı (L07 a/b/c gibi).',
        today: "Varyantlar Sheet'te elle çizilir; atama ve Holm düzeltmeli karşılaştırma analizde hazır.",
        live: "Üretici aynı tahtanın varyantlarını (hayalet konumu, sayaç değeri) türetir; atama otomatik, 30 oyuncuda sonuç ve kazanan varyant raporda; kaybeden varyant yayından düşer.",
        measure: 'Varyant başına gerekli oyuncu sayısı ve karar süresi.',
      },
      {
        title: 'Takılma noktası haritası',
        trigger: 'Hamle kaydı olan her deneme.',
        today: 'Rapor boşa hamle, ilk çıkışa kadar süre ve takılma noktalarını level başına yazar; kartta ısı katmanı.',
        live: 'Her level için takılma ve dokunuş ısısı otomatik kartlanır; aynı noktada üst üste takılan level ayar listesine girer.',
        measure: 'Dondu payı (son bekleme sürenin dörtte birini aşan kayıplar) ve boşa hamle payı.',
      },
    ],
    iterations: [
      {
        title: 'Kural motoru ve Sheet hattı',
        why: "Level'lar veri olmalı: tasarımcı Sheet'te çizer, oyun ve araçlar aynı kuralı kullanır.",
        result: "Sheet'te çizilen level bir dakika içinde telefonda tasarımcı modunda oynanır; kural motoru saf, her kural maddesine test.",
      },
      {
        title: 'Olay kaydı ve veri kalitesi',
        why: 'Karar vermek için ölçüm, ölçüme güvenmek için kalite kontrolü gerekir.',
        result: "17 adlı kontrol; ilk gerçek veride L01'in sürüm artmadan değiştiği ve test cihazının gerçek sayıldığı yakalandı.",
      },
      {
        title: 'Hızlı çözücü ve sıra taraması',
        why: 'Çözülebilir mi sorusu yetmedi; en kısa çözüm, açıcı sayısı ve sıra serbestliği gerekti.',
        result: "Core ile birebir test edilen hızlı ayna; 'çıkışlar her zaman güvenlidir' teoremi; rastgele tahta testi iki çekirdek hatası buldu, yayına girmedi.",
      },
      {
        title: 'Zorluk indeksi ve simüle oyuncular',
        why: "Oyuncu verisi gelmeden level'ı sıralamak gerekti.",
        result: '12 özellikli indeks, dört simüle oyuncu, bölüm bantları ve inceleme kartları; gerçek veriyle kalibrasyon kancası hazır.',
      },
      {
        title: 'Ghost ölçümü ve Sayaçlı Ghost',
        why: 'Ghost olan hiçbir level yer değiştirme istemiyordu; mekanik kısıt kaldırıyordu, zorluk eklemiyordu.',
        result: "Sayaçlı Ghost tasarlandı (sıfırda katılaşır); ilk kilitleyen öğe olduğu için kilit politikası ve kilit payı ölçümü eklendi; L11 örneğinde dalgın oyuncu geçmesi %87'den %22'ye indi.",
      },
      {
        title: 'Üretici: dört iterasyon',
        why: "Elle çizim her mekanikte tekrar eder; brief'ten aday üretip ölçümle elemek gerekti.",
        result: "Rastgele döşeme → palete sabit şekiller → kenara yaslanan çıkış → köprü şablonu (iki bölmeyi yalnız hayalet bağlar). Her adım hunideki eleme nedeninden çıktı; 12 level için 5'er aday.",
      },
      {
        title: 'Hamle kaydı ve canlı ölçüm',
        why: 'Oyuncunun nerede takıldığı toplam sayılardan görünmüyordu.',
        result: 'Her denemede hamle kaydı; boşa hamle, ilk çıkışa kadar süre, takılma noktaları ve dokunuş ısısı raporda ve tasarımcı modunda canlı.',
      },
      {
        title: 'İkinci engel deneyi: Flip Door',
        why: 'Tek deneyle hattın yeniden kullanılabilirliği ve simüle oyuncuların engel fikirlerini ayırt etme gücü bilinemezdi.',
        result: flipResult,
      },
    ],
    next: [
      { title: 'Simüle oyuncuları gerçek hamle kayıtlarıyla kalibre etmek', basis: 'mevcut --calibrate ve moveLog (olay şeması v2)', measures: 'simüle geçme ile gerçek ilk denemede geçme arasındaki fark' },
      { title: "Hedef zorluk eğrisinden brief dosyalarını türetmek", basis: 'src/levels/sections.ts bantları ve levels/specs/*.json', measures: "16 level'ın tamamı tek komutla aday turuna girer" },
      { title: "Canlı veriden 'ayar gerektiren level' uyarısı", basis: 'npm run analyze sürüm karşılaştırması ve hedef bantlar', measures: 'hedef bandın dışına çıkan level sayısı' },
    ],
    ownership:
      "Block Out level hattını brief'ten yayına, ölçümden ayara uçtan uca üstlenmek istiyorum. Araç seti ve döngü bu repoda çalışıyor: tasarımcı brief yazar ve seçer, sistem üretir, çözer, simüle eder ve ölçer; her sürüm karar günlüğüne gerekçesiyle girer. Level tasarımı bir retention kaldıracıdır; onu ölçülebilir yönetmek istiyorum.",
    limits: [
      `Gerçek veri: ${realPlayers} oyuncu; ölçüm sistemi iddia ediliyor, ölçüm sonucu değil.`,
      'Prototip ölçeği: 5–6 × 6–9 tahta, 16 level.',
      `Block Out sözlüğünün yalnız ${mechanics.length} mekaniği: ${mechanics.join(', ')}.`,
      'Simüle oyuncular gerçek veriyle kalibre edilmedi.',
    ],
  };
}
