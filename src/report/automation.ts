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
  void realPlayers;
  const pts = (v: number | null): string => (v === null ? '–' : `${Math.round(Math.abs(v) * 100)} puan`);
  const flipExp = experiments.find((e) => e.obstacle === 'flip') ?? null;
  const flipResult = flipExp
    ? `Flip Door'u aynı hattan geçirip ${flipExp.pairs} tahtada ölçtüm. Zorluk indeksi ${flipExp.deltaIndex === null ? 'ölçülemedi' : (flipExp.deltaIndex >= 0 ? '+' : '') + flipExp.deltaIndex.toFixed(1) + ' değişti'}, kilit payı ${flipExp.deltaLock === null ? 'ölçülemedi' : flipExp.deltaLock === 0 ? 'değişmedi' : pts(flipExp.deltaLock) + ' arttı'}, dalgın oyuncunun geçme oranı ${pts(flipExp.deltaNoisyPass)} ${flipExp.deltaNoisyPass !== null && flipExp.deltaNoisyPass < 0 ? 'düştü' : 'değişti'}. Beş simüle oyuncudan ${flipExp.discriminating}'i farkı gördü.`
    : "Flip Door'u (her çıkışta dönen kapı) aynı hattan geçirdim; önce/sonra ölçümü ve simüle oyuncu karşılaştırması deney dosyaları üretilince bu satıra girecek.";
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
      "Sheet'te çizilen bir level bir dakika içinde telefonda tasarımcı modunda oynanabiliyor.",
      'Yayın tek komut: deploy komutu testleri, derlemeyi ve push işlemini kendisi yapıyor.',
      'Rapor tek komut: analiz komutu veri kalitesini, istatistiği ve grafikleri tek seferde üretiyor.',
      'Block Out ölçeğinde bunun karşılığı haftalık bir level teslimatı, her level için bir çözücü raporu ve canlıdaki oyuncu davranışıyla karşılaştırma olur.',
    ],
    chain: [
      { title: 'Ölçüm', evidence: "Hayalet olan altı level'ın hiçbirinde en kısa çözüm yer değiştirme istemiyordu ve dalgın simüle oyuncu biri dışında hepsini yüzde yüz geçiyordu." },
      { title: 'Teşhis', evidence: 'Ghost kısıt kaldıran bir mekanikti: bloklar içinden geçiyor, hiçbir şey engellenmiyordu.' },
      { title: 'Tasarım', evidence: 'Sayaçlı Ghost tasarladım: üstündeki sayı her çıkışta azalıyor, sıfırlanınca hayalet katılaşıyor.' },
      { title: 'Yan etki', evidence: "Bu ilk kilitleyen öğe oldu. \"Yanlış sıra kilitlemez\" teoremi bozuldu; kilit politikasını bölüm bantlarına bağlı serbest bıraktım." },
      { title: 'Sonuç', evidence: "Çözücünün budamaları kilitleyen öğeli level'larda kapandı ve kilit payı zorluk indeksine yeni bir özellik olarak girdi." },
    ],
    secondExample:
      "İkinci bir örnek: rastgele tahta testi kural motorunda iki hata buldu (iç duvar çıkışının öbür tarafı ve aynı şeritte iki çıkış). Mevcut level'larda ikisi de görünmüyordu; bu test olmasaydı ikisi de yayına girecekti.",
    production: [
      {
        title: 'Yeni engel fikri aynı hatta',
        trigger: 'Tasarımcı bir engel fikri getirir (örnek: Flip Door).',
        today: 'Kural bölümünü, motoru, çözücüyü, simülasyonu, hücre kodunu ve üretici bandını elle ekliyorum; önce/sonra ölçümünü engeli söküp yeniden ölçerek alıyorum.',
        live: 'Fikir bir brief ve bir kural maddesiyle girer; önce/sonra ölçümü, simüle oyuncu tablosu ve aday turu tek komutla üretilir. Karar o tabloya bakılarak verilir.',
        measure: 'Fikirden ölçülmüş adaya geçen süre ve iki deneyde de farkı gören simüle oyuncu sayısı.',
      },
      {
        title: 'Yayın kapısı',
        trigger: "Sheet'te bir level değişir ya da yeni level eklenir.",
        today: 'Tasarımcı kontrol komutunu elle çalıştırıyor; hata varsa yayını kendisi durduruyor.',
        live: 'Sheet değişince kontrol kendiliğinden koşar: çözülebilirlik, en kısa çözüm, kilit payı, bölüm bandı ve anti-pattern uyarıları. Hata ya da bant dışı bir değer varsa yayın kapısı kapanır ve tasarımcıya hücre adresiyle söylenir.',
        measure: 'Yayına giden hatalı level sayısı (hedef sıfır) ve kapının açılma süresi.',
      },
      {
        title: 'Haftalık teslimat üretimi',
        trigger: 'Yeni bölüm ya da level sırası için hedef zorluk eğrisi.',
        today: 'Her level için brief dosyasını elle yazıyorum; üretici adayları çıkarıyor, tasarımcı seçiyor.',
        live: 'Hedef zorluk eğrisinden brief dosyaları türetilir; tek komut on altı level için aday turunu koşar, kartları ve huni özetini üretir. Tasarımcı yalnız seçer ve düzeltir.',
        measure: 'Teslimat başına harcanan tasarımcı saati ve seçilen aday başına üretilen aday sayısı.',
      },
      {
        title: 'Zorluk eğrisi bekçisi',
        trigger: 'Her yayın ve her haftalık rapor.',
        today: "Kartlar bant dışı level'ı bir uyarıyla işaretliyor; uyarıya bakmak tasarımcıya kalıyor.",
        live: 'Tahmini indeks ya da gerçek medyan deneme bölüm bandının dışına çıkınca uyarı gider; zorluk eğrisi raporla birlikte güncellenir.',
        measure: 'Bant dışı level sayısı ve bu level\'ların bant dışında ne kadar kaldığı.',
      },
      {
        title: 'Canlı oyuncu davranışıyla kalibrasyon',
        trigger: 'Bir level-sürüm 30 oyuncuya ulaşır.',
        today: 'Kalibrasyon komutunu elle çalıştırıyorum ve ağırlıkları dosyaya elle yazıyorum.',
        live: 'Zorluk ağırlıkları ve simüle oyuncuların zaman modeli her hafta gerçek medyan deneme, ilk denemede geçme ve hamle kayıtlarıyla yeniden uyarlanır; tahmin ile gerçek arasındaki fark raporlanır.',
        measure: 'Tahmini indeks ile gerçek medyan deneme arasındaki sıra korelasyonu.',
      },
      {
        title: 'Ayar gerektiren level uyarısı',
        trigger: "Günlük olay analizi ('npm run analyze').",
        today: 'Raporu üretiyor, sürüm ve varyant karşılaştırmasını okuyor, kararı günlüğe elle yazıyorum.',
        live: 'Veri kalitesi temizse hedef bandın dışına çıkan level, varyant dağılımındaki kayma ve kırılmış şema kendiliğinden uyarı olur; karar günlüğüne taslak bir giriş düşer, tasarımcı onaylar.',
        measure: 'Uyarıdan ayara geçen süre; ayardan sonra bant içine dönen level payı.',
      },
      {
        title: 'Varyant testi',
        trigger: 'Bir level için konum ya da sayaç kararı (L07 a/b/c gibi).',
        today: "Varyantları Sheet'te elle çiziyorum; oyuncu ataması ve çoklu karşılaştırma düzeltmeli analiz hazır.",
        live: 'Üretici aynı tahtanın varyantlarını (hayalet konumu, sayaç değeri) kendisi türetir; atama otomatik olur, otuz oyuncuda kazanan varyant raporda görünür ve kaybeden yayından düşer.',
        measure: 'Varyant başına gereken oyuncu sayısı ve karara kadar geçen süre.',
      },
      {
        title: 'Takılma noktası haritası',
        trigger: 'Hamle kaydı olan her deneme.',
        today: 'Rapor her level için boşa hamleyi, ilk çıkışa kadar geçen süreyi ve takılma noktalarını yazıyor; kartta bir ısı katmanı var.',
        live: 'Her level için takılma noktaları ve dokunuş ısısı kendiliğinden kartlanır; oyuncuların aynı noktada üst üste takıldığı level ayar listesine girer.',
        measure: 'Donma payı (son beklemesi sürenin dörtte birini aşan kayıplar) ve boşa hamle payı.',
      },
    ],
    iterations: [
      {
        title: 'Kural motoru ve Sheet hattı',
        why: "Level'ların veri olmasını istedim: tasarımcı Sheet'te çizsin, oyun ve araçlar aynı kural motorunu kullansın.",
        result: "Sheet'te çizilen bir level bir dakika içinde telefonda oynanabiliyor. Kural motoru saf bir modül ve her kural maddesinin bir testi var.",
      },
      {
        title: 'Olay kaydı ve veri kalitesi',
        why: 'Karar vermek için ölçüm, ölçüme güvenmek için de kalite kontrolü gerekiyordu.',
        result: "On yedi adlı veri kontrolü yazdım. İlk test oyunlarında iki şey yakaladılar: bir level sürüm numarası artmadan değişmişti ve test cihazı normal oyuncu sayılıyordu.",
      },
      {
        title: 'Hızlı çözücü ve sıra taraması',
        why: '"Çözülebilir mi" sorusu yetmedi; en kısa çözümü, açılışta çıkabilen blok sayısını ve sıra serbestliğini de bilmek istedim.',
        result: "Kural motorunun birebir test edilen hızlı bir aynasını yazdım ve \"çıkışlar her zaman güvenlidir\" teoremini kanıtladım. Rastgele tahta testi iki çekirdek hatası buldu; ikisi de yayına girmeden düzeldi.",
      },
      {
        title: 'Zorluk indeksi ve simüle oyuncular',
        why: "Level'ları daha oyuncu oynamadan zorluğa göre sıralamak istedim.",
        result: 'On iki özellikten oluşan bir zorluk indeksi, beş simüle oyuncu, bölüm bantları ve inceleme kartları çıktı. Canlıda indeksi oyuncu davranışıyla kalibre edecek komut da hazır.',
      },
      {
        title: 'Ghost ölçümü ve Sayaçlı Ghost',
        why: 'Hayalet olan hiçbir level yer değiştirme istemiyordu; mekanik kısıt kaldırıyor ama zorluk eklemiyordu.',
        result: "Sayaçlı Ghost'u tasarladım: sayı sıfırlanınca hayalet katılaşıyor. İlk kilitleyen öğe olduğu için kilit politikası ve kilit payı ölçümü eklendi. On birinci level'da dalgın oyuncunun geçme oranı yüzde 87'den yüzde 22'ye indi.",
      },
      {
        title: 'Üretici: dört iterasyon',
        why: "Her mekanik için elle level çizmek tekrar eden bir iş; brief'ten aday üretip ölçümle elemek istedim.",
        result: "Üretici dört iterasyondan geçti: rastgele döşeme, palete sabit şekiller, kenara yaslanan çıkışlar ve iki bölmeyi yalnız hayaletin bağladığı köprü şablonu. Her adım hunideki eleme nedeninden çıktı; on iki level için beşer aday üretildi.",
      },
      {
        title: 'Hamle kaydı ve canlı ölçüm',
        why: 'Oyuncunun nerede takıldığı toplam sayılardan görünmüyordu.',
        result: 'Her deneme hamle kaydı taşıyor. Boşa hamle, ilk çıkışa kadar geçen süre, takılma noktaları ve dokunuş ısısı hem raporda hem tasarımcı modunda canlı görünüyor.',
      },
      {
        title: 'İkinci engel deneyi: Flip Door',
        why: 'Tek deneyle hattın yeniden kullanılıp kullanılamayacağını ve simüle oyuncuların engel fikirlerini ayırt edip edemediğini bilemezdim.',
        result: flipResult,
      },
    ],
    next: [
      { title: 'Simüle oyuncuları gerçek hamle kayıtlarıyla kalibre etmek', basis: 'Mevcut kalibrasyon komutuna ve her denemedeki hamle kaydına dayanır.', measures: 'Başarısı, simüle geçme oranı ile gerçek ilk denemede geçme oranı arasındaki farkla ölçülür.' },
      { title: 'Hedef zorluk eğrisinden brief dosyalarını türetmek', basis: 'Bölüm bantlarına ve mevcut brief dosyalarına dayanır.', measures: "Başarısı, on altı level'ın tamamının tek komutla aday turuna girmesiyle ölçülür." },
      { title: 'Canlı veriden "ayar gerektiren level" uyarısı', basis: 'Analiz komutundaki sürüm karşılaştırmasına ve hedef bantlara dayanır.', measures: 'Başarısı, hedef bandın dışına çıkan level sayısıyla ölçülür.' },
    ],
    ownership:
      "Block Out level hattını brief'ten yayına, ölçümden ayara uçtan uca üstlenmek istiyorum. Araç seti ve döngü bu repoda çalışıyor: tasarımcı brief yazar ve seçer, sistem üretir, çözer, simüle eder ve ölçer; her sürüm karar günlüğüne gerekçesiyle girer. Level tasarımı bir retention kaldıracıdır; onu ölçülebilir yönetmek istiyorum.",
    limits: [
      'Bu dosyada iddia ettiğim şey ölçüm sistemi; sonuçlar prototipin kendi ölçümleri.',
      'Prototip küçük bir ölçekte: 5–6 sütun, 6–9 satırlık tahtalar ve on altı level.',
      `Block Out sözlüğünün yalnız ${mechanics.length} mekaniği var: ${mechanics.join(', ')}.`,
      'Simüle oyuncuların geçme oranları birer tahmin; gerçek oyuncu davranışıyla kalibre edilmesi gerekiyor.',
    ],
  };
}
