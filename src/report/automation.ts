// Dokuzuncu bölüm: otomasyon haritası ve sahiplik. Metin sabittir; sayılar repodan ölçülmüş girdiden gelir.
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

export interface AutomationContent {
  /** Üç büyük sayı. */
  big: { label: string; value: string }[];
  rows: AutomationRow[];
  cycle: string[];
  chain: ChainStep[];
  secondExample: string;
  aiMethod: string[];
  next: NextItem[];
  ownership: string;
  limits: string[];
}

export function automationContent(repo: RepoFacts, realPlayers: number, mechanics: readonly string[]): AutomationContent {
  const bin = Math.round(repo.srcLines / 1000);
  return {
    big: [
      { label: 'commit', value: String(repo.commits) },
      { label: 'test', value: String(repo.tests) },
      { label: 'gün', value: String(repo.days) },
    ],
    rows: [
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
    ],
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
    aiMethod: [
      `Kod yazmadan ${repo.days} günde ${repo.commits} commit, ${repo.tests} test, ${bin} bin satır.`,
      'Tek doğru kaynak: RULES.md; belirsiz madde varsayılmaz, sorulur.',
      "Değişmez kurallar: CLAUDE.md (tek kural motoru, level'lar veridir, son söz tasarımcıda).",
      'Her kural maddesine en az bir test; motor aynasına diferansiyel fuzz (300 rastgele tahta).',
      'Her iş tasarım dokümanı ve planla; her karar karar günlüğünde gerekçesiyle.',
      "Yapay zekanın çıktısını güvenilir kılan şey kurallar ve ölçümdür; PM'in işi bunları kurmaktır.",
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
