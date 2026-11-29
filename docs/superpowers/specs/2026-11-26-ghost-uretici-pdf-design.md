# Tasarım: Ghost'u zorlaştırmak, level üreticisi, yeni engeller ve sunum PDF'i

Tarih: 2026-11-26. Durum: açık sorular proje sahibiyle kararlaştırıldı (§9); dokümanın bütünü onay bekliyor.

## 1. Niyet ve neden

Proje sahibi (level tasarımcısı) Head of Product'a bu işi öğrendiğini ve level üretimine sistemle yaklaşabildiğini göstermek istiyor. Teslim, grafik ağırlıklı ve iddialı renkli bir PDF ile kısa bir mesaj; oyun ve araçlar o PDF'in kanıtı.

Bağlam (2026-11-26 eki): teslim, ürün tarafındaki bir karar vericiye yeniden değerlendirme isteyen kısa bir temasla gidecek. PDF'in iddiası dar ve somuttur: **Block Out level hattının uçtan uca sahibi** (brief'ten yayına, ölçümden ayara). Problem çözme gücü bu iddianın kanıtı olarak işlenir, ayrı bir iddia olarak değil. Level tasarımı bir retention kaldıracı olarak anlatılır (huni, "az kaldı" kayıpları, varyant testi).

Paketin "yeni engel" iddiası Ghost. Ölçümler Ghost'un bugünkü tanımıyla zorluk eklemediğini gösteriyor:

- Kurallara göre Ghost kısıt **kaldıran** bir öğe: bloklar içinden geçer, hiçbir şey engellenmez (RULES.md §9).
- `levels/difficulty.json`: Ghost olan 6 level'ın hiçbirinde en kısa çözüm yer değiştirme istemiyor; dalgın simüle oyuncu L06 (%86) dışında hepsini %100 geçiyor; L07 a/b'de Ghost hiç zorunlu değil.
- Gecko Out'taki Hollow Gecko (level ~797, "boş kısımları diğerlerini engellemez") aynı mekanik ve geç, başka mekaniklerin üstüne bindirilerek veriliyor. Ghost bir **kombinasyon** mekaniği.

Çözüm iki yönlü: Ghost'un kendi varyantları (sonradan kısıt ekleyen "sayaçlı Ghost") ve Ghost'la etkileşen birkaç bilinen engel. Level'lar artık birlikte üretilir: brief'ten aday üreten, çözücü ve simülasyonla eleyen bir üretici; son söz proje sahibinde.

## 2. Hedefler, hedef olmayanlar, kaçınılacaklar

**Hedefler**

1. `npm run levels:generate`: brief dosyasından aday level üretir, çözücü ve simülasyonla eler, en iyi K adayı kartlarıyla sunar, Sheet'e aktarılabilir JSON yazar; eleme hunisini raporlar.
2. Sayaçlı Ghost: motor, çözücü, simülasyon, görsel, tanıtım ekranı, Sheet hücre kodu, kartlar, üretici.
3. Üç kombinasyon engeli, sırayla: Arrow Block, Lock & Key, Sabit blok (Gecko Out "Tied"). Bomb yedek: süre kalırsa.
4. 16 level'lık paket üreticiyle yeniden kurulur, proje sahibi seçer ve düzeltir, Sheet'e girer, yayınlanır, telefonda oynanır.
5. PDF: sistem, Ghost bulgusu, her mekanik için önce/sonra ölçümü, üretici hunisi, paket eğrisi, gerçek veri (varsa, dürüst katmanla), sonraki adımlar.
6. Head of Product mesajı PDF'e ve üreticiye atıf yapacak şekilde güncellenir.

**Hedef olmayanlar**

- Block Out sözlüğünün tamamı; yalnız seçilen engeller.
- Booster, can, mağaza, reklam, ses, hesap (CLAUDE.md 8. kural kalanı aynen).
- Oyunun içinde bot; simüle oyuncular yalnız analiz.
- Gerçek veriyle kalibrasyon; veri gelirse rapora girer, gelmezse PDF bunu açıkça söyler.

**Kaçınılacaklar (teknik olarak çalışsa bile başarısızlık sayılır)**

- Block Out görsellerini taklit eden tahta, blok ya da ekran düzeni (RULES.md §10 aynen). Alınan şey kural, görsel değil.
- Çözücüden geçen ama telefonda oynanmamış level yayınlamak. Her yayın öncesi proje sahibi paketi telefonda oynar.
- Nedenini açıklamayan üretici: her seçilen aday "neden bu bantta" diyen metrik satırıyla gelir (kart).
- Mekanik sayısıyla etkilemeye çalışan PDF. Hikâye "fikir → üretim → ölçüm → karar" döngüsü.

## 3. Kısıtlar

- `src/core` saf ve tek kural kaynağı; `src/engine` doğrulanmış ayna. Her yeni engel önce core'a girer, `tests/engine` diferansiyel testi geçmeden engine değişmez. Oyun engine'i kullanmaz.
- Level'lar veridir. Üretici kodda level tanımlamaz; `levels/generated/` altına JSON yazar, Sheet'e `levels:to-sheet` ile gider, oyun `levels:pull` ile Sheet'ten okur. Üretici brief dosyaları (`levels/specs/*.json`) proje sahibinin verisidir.
- Yeni bağımlılık yok. PDF: tek dosya HTML + print CSS, bu Mac'teki Google Chrome ile `--headless --print-to-pdf`.
- Kural değişiklikleri (proje sahibinin kararıyla, bu tasarımla birlikte commit'lenir):
  - CLAUDE.md 3. kural: "Level tasarımı proje sahibine aittir" yerine "Level'lar birlikte tasarlanır: araçlar aday üretir, proje sahibi seçer ve düzeltir, Sheet'teki son hal onundur."
  - CLAUDE.md 8. kural: "level üretici" kapsam dışı listesinden çıkar; "RULES.md'de olmayan engeller" kalır (yeni engeller RULES.md'ye girer).
  - RULES.md §11: Arrow, Lock & Key ve (yedek) Bomb listeden çıkar; Gem, Layer, Generator, Lift, Star, Connected, Hay kalır.
  - RULES.md'ye yeni bölümler: §13 Sayaçlı Ghost, §14 Arrow Block, §15 Lock & Key, §16 Sabit blok, (§17 Bomb).
  - RULES.md §5 "yanlış sıra kilitlemez": sayaçlı Ghost'la çelişir, karar proje sahibinin (bkz. §9 açık sorular). Varsayılan öneri aşağıda.
- Süre: iki hafta. Sıra A seçeneği: önce üretici mevcut kurallarla, sonra mekanikler.
- Mobil öncelik: yeni engellerin tanıtım ekranı (RULES.md §6) ve dokunma davranışı telefonda doğrulanır.
- Olay şeması: yeni alan gerekmez; `moveLog` ve mevcut alanlar yeter. Yeni engel oyuncuya görünür hale gelince level sürümü artar.

## 4. Yaklaşımlar

**Nasıl birlikte tasarlanır**

- Elle taslak: her level için bir iki aday yazıp çözücü sonucunu yanına koymak. Hızlı başlar, her engelde el işi tekrar eder. Elendi.
- Üretici: brief girdisi, aday üretimi, ölçümle eleme, kartlı seçim. Seçildi; sebep: gösterilmek istenen şey tam bu döngü.

**Hangi sırayla**

- A. Önce üretici (mevcut üç engelle), sonra mekanikler sırayla; PDF birinci haftada iskelet. Seçildi; döngü bilinen kurallarda doğrulanır, erken somut çıktı, her mekanik PDF'te bir "deney" olur.
- B. Önce mekanikler, sonra üretici tam sözlükle. Elendi; ilk hafta görünür çıktı yok, PDF sona sıkışır.
- Paralel oturumlar: elendi; mekanikler aynı dosyalara (core, engine, solver, sim, render) dokunur.

## 5. Üretici (G)

**Girdi: brief dosyası** `levels/specs/<ad>.json`

```json
{
  "name": "hard-ghost-1",
  "section": "hard",
  "width": 6, "height": 8,
  "blocks": [10, 14],
  "colors": [3, 5],
  "obstacles": { "ghost": [1, 1], "counterGhost": [0, 1], "ice": [0, 2], "shutter": [0, 1], "arrow": [0, 2], "lockKey": [0, 1], "fixed": [0, 2] },
  "targets": { "repositions": [1, 3], "ghostRequired": true, "openersMax": 3, "simNoisyPass": [0.4, 0.8], "indexBand": [4, 6] },
  "seed": 7, "candidates": 300, "keep": 5
}
```

Bölüm verildiğinde `openersMax`, deneme bandı ve süre bandı `src/levels/sections.ts`'ten gelir; `targets` onları ezer. Henüz motorda olmayan engel sayısı 0 olmak zorundadır (araç hata verir).

**Üretim: üç katman**

1. **Tam dolu döşeme.** RULES.md §1: tahtalar varsayılan tam doludur. Zemin hücreleri paletteki şekillerle (1x1, 1x2, 2x1, 1x3, 3x1, 2x2, L ve döndürülmüşleri) rastgele döşenir; 1x1 payı üst sınırlı (brief'te `singleMax`, varsayılan %25). Duvarlar isteğe bağlı: bölme ve koridor şablonları (iki bölme + 1 hücrelik koridor) brief'te `walls: "none" | "corridor"`. Renkler: her renkten en az iki blok, renk sayısı brief aralığında.
2. **Çıkışlar ve engeller.** Her renk için en az bir çıkış, uzunluk o renkteki en geniş bloğun kenarına yeter; kenar ve konum rastgele. Ice Door: sayaç `[1, blok sayısı − 1]`; Shutter: 2 ve daha çok bloğu tamamen kaplayan dikdörtgen; Ghost: rastgele blok işaretlenir; sayaçlı Ghost: sayaç `[1, blok sayısı − 2]`; Arrow/Lock/Sabit: rastgele bloklar. Hepsi brief aralıklarında.
3. **Yerel arama.** Her aday ölçülür (aşağıda). Hedefe uzaklık (uygunluk) hesaplanır. En iyi K aday üzerinde mutasyon turları: iki bloğun rengini değiştir, bir bloğu komşu şekle böl/birleştir, bir çıkışı kaydır, Ice sayacını değiştir, ghost işaretini taşı, engel ekle/çıkar. Tur sayısı brief'te `rounds` (varsayılan 3). Aynı tahta (kanonik hash) iki kez ölçülmez.

**Ölçüm ve eleme (huni, sırayla)**

1. Şema geçerli (`validateLevel`), hamle motoru kabul ediyor.
2. Çözülebilir (açgözlü çözücü).
3. En kısa çözüm bulunabildi (`solveOptimal`, bütçe aday başına 200 bin durum / 2 s); `unverified` adaylar elenir.
4. Kilit yok ya da kilit payı bantta (`scanOrders`; bkz. sayaçlı Ghost kararı).
5. Bant filtreleri: yer değiştirme, açıcı, ghostRequired, süre oranı (süre `timeLimitSec` = hedef bandın ortasına göre `estimatedOptimalSec`'ten türetilir, blok başına 4–10 s sınırı içinde), zorluk indeksi.
6. Simülasyon: `noisyGreedy(0.25)` ve `lookahead(2)` 50'şer koşu; geçme bantta.
7. Çeşitlilik: kalanlar özellik vektörüne göre ayrıştırılır, en uzak K seçilir.

Her katmanın giren/çıkan sayısı `levels/generated/<ad>-<seed>.summary.json`'a yazılır: PDF'teki huni grafiği budur.

**Çıktı**

- `levels/generated/<ad>-<seed>.json`: K aday, `LevelRecord[]`; `levelId` brief'ten (`L11`), `variant` a, b, c…, `version` 1, `status` draft, `brief.section`, hedefler, `brief.intent` "üretici: <ad>, seed <n>", `brief.notes` uygunluk ve hangi filtreden kaç puanla geçtiği.
- `levels/generated/<ad>-<seed>.md` ve SVG'ler: mevcut kart üreticisiyle (`src/levels/cards.ts`), her kartta metrik satırı ve "neden bu bantta" cümlesi.
- Seçim: proje sahibi adayı Sheet'e `npm run levels:to-sheet -- levels/generated/<ad>-<seed>.json` ile alır, `importLevels` çalıştırır, Sheet'te düzeltir, `levels:pull`. Üretici Sheet'e kendisi yazmaz.

**Hız bütçesi**: aday başına ortalama 0.5–3 s (motor ~200 bin durum/s). 300 aday 5–15 dk. Yeterli gelmezse `node:worker_threads` ile paralel (bağımlılık yok); yapımcıya bırakıldı.

**Determinizm**: aynı brief ve seed aynı adayları üretir (`mulberry32`); PDF'te atıf için seed yazılır.

## 6. Sayaçlı Ghost (H1)

Kural (RULES.md §13 taslağı):

- Ghost'un üzerinde bir sayı vardır. Tahtadan her blok çıktığında sayı bir azalır (Ice Door ve Shutter gibi tüm çıkışlar sayılır).
- Sayı sıfır olunca ghost **katılaşır**: artık normal bir bloktur, içinden geçilmez, hücreleri doludur. Kendi rengindeki çıkıştan yine çıkar.
- Katılaşma geri dönmez. Katılaşma anında hiçbir blok ghost'un içinde olamaz (bloklar zaten ghost içinde duramaz), çakışma doğmaz. Sürükleme sırasında katılaşırsa (çıkış tamamlanınca) sürüklenen blok en yakın geçerli konuma oturur.
- Sayaçsız ghost bugünkü gibi kalır (`counter` yok).
- Tanıtım cümlesi: "Sayı sıfırlanınca hayalet katılaşır."

Veri: `BlockDef.ghostCounter?: number`. Sheet hücre kodu: `g1*3` (yıldızdan sonra sayı). Görsel: yarı saydam + kesik çizgi + sayı; katılaşınca tam opak ve düz çizgi, kısa geçiş animasyonu.

Önemli sonuç: bu, sırayı **kilitleyebilen** ilk öğedir. Bugünkü teorem ("hiçbir şey kapanmaz, yanlış sıra kilitlemez") sayaçlı Ghost'ta bozulur: geçişe bağımlı bir blok ghost katılaşınca çıkamayabilir. Aynı şey tek yönlü Arrow Block için de geçerlidir (bkz. §7). Bu yüzden "kilit" motor ve çözücü için genel bir kavram olur, yalnız Ghost'a bağlı değil.

**Kilit payı (yapımcı kararı, tanım).** Bugünkü `scanOrders` kilit ölçmez; `deadEnds` "bu sırada R'den çok yer değiştirme gerekir" uyarısıdır, kilit değildir. Yeni tanım:

- Bir makro durum (çıkmış küme S) **kilitli**dir: bileşeni tümüyle tarandığında kalan blokların hepsinin çıkabileceği bir sıra yoksa. Katılaşma ve ok yönü `exitedCount` ve konumun fonksiyonu olduğu için bileşen sonludur; tarama bileşen başına bütçelidir, bütçe aşılırsa sonuç `unverified` olur ve aday elenir.
- **Kilit payı** = kilitli bir duruma giren ulaşılabilir çıkış sıralarının, tüm ulaşılabilir çıkış sıralarına oranı (yol ağırlıklı; düğüm sayısı değil). "R'den çok yer değiştirme gerekir" kilit sayılmaz.
- Kilitleyen öğe içermeyen level'larda kilit payı tanım gereği 0'dır; mevcut level'lar değişmez.
- Kilit payı zorluk indeksine yeni özellik olarak girer (`lock`, ağırlık 0.10, diğerleri yeniden normalize edilir). Mevcut level'ların indeksi yalnız normalizasyon kadar kayar; rapor üretildiğinde karar günlüğüne not düşülür. Bu olmadan sayaçlı Ghost'un ana etkisi indekse yansımaz ve önce/sonra grafiği düz çıkar.

**Çözücü budaması ve bütçe (yapımcı kararı).** `solveOptimal` bugün "çıkış her zaman zararsız" teoremiyle çıkış olan durumlarda yalnız ilk çıkışı dallandırıyor; `scanOrders` tekdüzelik varsayımıyla alt kümeden kenar miras alıyor. Kilitleyen öğe içeren level'larda (sayaçlı Ghost, tek yönlü Arrow) bu iki budama kapatılır; içermeyenlerde aynen kalır (hız korunur). Sonuçlar: (a) kilitleyen öğeli adaylarda aday başına bütçe 1 milyon durum / 5 s; (b) `unverified` adaylar yine elenir, ama huni özetinde ayrı sayılır ("doğrulanamadı"), huni boş kalırsa brief'teki blok aralığı düşürülür; (c) `node:worker_threads` ile paralel koşu G1'de zorunlu, isteğe bağlı değil (bağımlılık yok); (d) her blok tam bir kez çıktığı için `moves = N + repositions` tanımı korunur, önce/sonra grafiğindeki yer değiştirme ekseni anlamını yitirmez.

## 7. Kombinasyon engelleri (B)

Her engel şu zinciri geçer: RULES.md bölümü → `src/core` (tip, hamle, çıkış) → `src/engine` aynası + diferansiyel fuzz → çözücü (optimal, orders, gates) → simülasyon motoru → `src/levels` (schema, parse/encode hücre kodu, antipattern) → render + tanıtım ekranı → `board-svg` → kartlar → üretici mutasyonları → `Code.gs` README sekmesi kod listesi. Her biri ayrı commit dizisi, her biri sonunda `npm run check`, telefonda bir deneme.

**B1 Arrow Block** (RULES.md §14). Blok bir yön taşır; yalnız o yönde hareket eder, köşe dönemez, yalnız o yöndeki kenardan çıkar. Yön **tek yönlüdür** (Block Out'taki gibi: geri çekilemez), proje sahibi onaylarsa; bu Arrow'u ikinci kilit kaynağı yapar ve §6'daki kilit tanımı ve bantları ona da uygulanır. Alternatif (eksende iki yönlü, yalnız köşe dönemez) çok daha hafif bir kısıttır ve kilit üretmez; etkisi zayıf olduğu için önerilmez. Veri `BlockDef.arrow?: Side`. Hücre kodu `r1>` (yön işareti). Ghost'la etkileşim: oku ghost'a bakan blok ancak ghost'un içinden geçerek ilerler; geçiş zorunlu hale gelir. Tanıtım: "Ok bloğu yalnız ok yönünde kayar."

**B2 Lock & Key** (RULES.md §15). Kilitli blok, anahtar blokların hepsi çıkana kadar hareket etmez. Anahtar bloklar üzerinde anahtar simgesi taşır. Veri: `BlockDef.lock?: string` (kilit kimliği), `BlockDef.key?: string` (hangi kilidi açar). Bir level'da en fazla iki kilit. Hücre kodu `b2!k1` (kilitli, kilit k1) ve `y1?k1` (anahtar, k1). Ghost'la etkileşim: anahtar bloğun yolu ghost'tan geçer. Tanıtım: "Anahtarlı bloklar çıkınca kilit açılır."

**B3 Sabit blok** (Gecko Out "Tied"; RULES.md §16). Yer değiştiremez; yalnız çıkış hamlesi yapabilir. Tanım (yapımcı kararı): sabit blok ancak tek sürüklemede kendi rengindeki çıkışa ulaşıp çıkabiliyorsa hareket eder; yol boş hücrelerden ve ghost içinden geçebilir, köşe dönebilir; çıkışla bitmeyen sürükleme bloğu yerine döndürür. Motor tarafında: sabit blok için hamle listesinden yalnız çıkış hamleleri tutulur, yeni hamle türü gerekmez. Veri `BlockDef.fixed?: true`. Hücre kodu `g1=`. Etkileşim: sabit blok yolu tıkar, ancak sırası gelince gider; ghost'la birlikte "önce şunu çıkar" zinciri kurar. Tanıtım: "Sabit blok yalnız çıkışa kayar."

**B4 Bomb (yedek)** (RULES.md §17). Bloğun kendi süresi vardır; ilk dokunuşla başlar; bitmeden çıkmazsa level kaybedilir (RULES.md §5'e ikinci kaybetme nedeni). Veri `BlockDef.bombSec?: number`. Çözücü süreyi bilmez; simülasyon zaman modeliyle ölçer. Yalnız B1–B3 ve paket bittikten sonra süre kalırsa.

Gecko Out'tan değerlendirilip alınmayanlar: Twin Hole (iki renkli çıkış; Star Block'a yakın, Ghost'la etkileşmiyor), Energy Hole (yolu temizlenince açılan çıkış; Ice Door'un yakını), Worker Gecko (aktif engel; sayaçlı Ghost aynı sınıfı karşılıyor), Mother/Medic/Rope (toplama sayaçları; Ice Door sınıfı).

## 8. Paket, PDF ve mesaj

**Paket.** 16 level, mevcut bölüm yapısı korunur (ısınma, tanıtım, nefes, normal, hard, super hard). Brief dosyalarını (JSON) yapımcı yazar: proje sahibi sohbette onayladığı tek satırlık level tablosundan (sıra, bölüm, tanıtılan mekanik, hedef deneme) türetilir; proje sahibi JSON yazmaz. Üretici her level için brief dosyasıyla çalışır; proje sahibi K adaydan birini seçer, Sheet'te düzeltir. Hangi mevcut level'ların kalacağı ve mekaniklerin hangi sırada tanıtılacağı §9'daki tabloyla kararlaştırılır. Mevcut 10 level'dan tutulanlar kalır (sürüm artar), eksik 6 ve yeni mekaniklerin tanıtım level'ları üreticiden. Yayın öncesi proje sahibi tüm paketi telefonda oynar; `levels:check -- --difficulty`, `levels:cards` temiz.

**PDF.** `tools/report-pdf.ts` → `docs/sunum/ghost-block.html` (tek dosya, gömülü SVG, print CSS, A4 dikey) → `docs/sunum/ghost-block.pdf` (Chrome headless). Dil Türkçe (bkz. açık sorular). Bölümler:

1. Tek sayfa özet: iddia, üç sayı (üretilen aday, yayınlanan level, ölçülen mekanik), döngü şeması.
2. Sistem: Sheet → pull → check → difficulty → cards → deploy → analyze hattı; üretici döngüsü.
3. Ghost neden kolay: metrik tablosu, Hollow Gecko karşılaştırması.
4. Sayaçlı Ghost deneyi: aynı tahtada sayaçsız/sayaçlı önce-sonra (indeks, yer değiştirme, kilit payı, sim geçme).
5. Kombinasyon engelleri: her biri için kural, tanıtım ekranı görüntüsü, önce-sonra grafiği.
6. Üretici: huni grafiği, çeşitlilik, seed'li tekrar üretilebilirlik.
7. Paket: zorluk eğrisi (`curveChart`), kart galerisi.
8. Gerçek veri: varsa katmanıyla (betimleyici / ön sonuç / tam), yoksa "henüz yok, ölçüm planı".
9. Otomasyon haritası ve sahiplik (tek bölüm, iki sayfa). Alt parçalar:
   - **Bugün otomatik / elle.** Tek tablo; her satırda repo komutu. Otomatik: çözülebilirlik ve en kısa çözüm (`levels:check`), zorluk indeksi ve simüle oyuncu geçme (`levels:difficulty`), brief'ten aday üretimi ve huni (`levels:generate`), anti-pattern uyarıları ve kartlar (`levels:cards`), veri kalite kontrolü, istatistik, sürüm ve varyant karşılaştırması (`analyze`), karar günlüğü şablonu. Elle: brief'i yazmak, adayı seçip düzeltmek, telefonda oynamak, kuralı değiştirmek.
   - **Döngü süresi.** Sheet'te çizilen level bir dakikada telefonda; yayın tek komut; rapor tek komut. Block Out ölçeğinde "haftalık level teslimatı" iddiasına çevrilir; sayı repodan ölçülür, uydurulmaz.
   - **Bir problem çözme zinciri.** Ghost bulgusu: ölçüm (6 level'da 0 yer değiştirme, sim %100) → teşhis (kısıt kaldıran mekanik) → tasarım (sayaçlı Ghost) → yan etki (ilk kilitleyen öğe, "yanlış sıra kilitlemez" teoremi bozuldu) → çözücü budamaları kapatıldı, kilit payı metriği indekse girdi. İkinci kısa örnek: fuzz testinin bulduğu iki çekirdek hatası (`docs/karar-gunlugu.md`). Her adımda hangi sayıya bakıldığı yazılır.
   - **Yapay zekayla çalışma biçimi.** Kod yazmadan beş günde 100 commit, 402 test, 12 bin satır. Güvence katmanları: `RULES.md` tek doğru kaynak, `CLAUDE.md` değişmez kurallar, her kural maddesine test, `src/core`–`src/engine` diferansiyel fuzz, tasarım dokümanı ve plan, karar günlüğü. Mesaj: yapay zekanın çıktısını güvenilir kılan şey kurallar ve ölçümdür; PM'in işi bunları kurmaktır.
   - **Sıradaki üç otomasyon.** Gerçek `moveLog` ile simüle oyuncu kalibrasyonu (mevcut `--calibrate` ve hamle kaydı üzerine); hedef zorluk eğrisinden brief dosyalarını otomatik türetme (`sections.ts` bantları üzerine); canlı veriden "ayar gerektiren level" uyarısı (`analyze` karşılaştırma bölümü üzerine). Her biri için neye dayandığı ve neyi ölçeceği.
   - **Sahiplik cümlesi.** Tek paragraf: Block Out level hattını brief'ten yayına, ölçümden ayara uçtan uca üstlenmek; araç seti ve döngü bu repoda çalışıyor; ekipte tasarımcı seçer, sistem üretir ve ölçer.
   - **Dürüst sınırlar.** İki oyunculuk gerçek veri; prototip ölçeği; Block Out sözlüğünün yalnız seçilen engelleri; simüle oyuncular kalibre edilmedi.
10. Sonraki adımlar: kalibrasyon, kalan engeller, A/B planı (9. bölümün "sıradaki üç otomasyon" parçasıyla çakışan satırlar oraya taşınır).

Görsel dil: kendi paletimiz (`src/game/palette.ts`), koyu zemin üstüne doygun renkler, büyük sayılar, az metin. Block Out görseli kullanılmaz. Grafikler `src/analysis/charts.ts`'ten, iki yeni tip: huni ve önce-sonra çubukları.

**Mesaj.** LinkedIn üzerinden, Türkçe, en çok dört cümle: süreçten bu yana ne yapıldığını söyleyen bir cümle ("Block Out kurallarıyla, brief'ten yayına ölçen bir level hattı kurdum"), PDF ve oyun linki, on beş dakikalık demo teklifi, isteğe bağlı tek cümle yapay zekayla çalışma biçimi. "Beni yeniden değerlendirin" doğrudan yazılmaz; demo teklifi o isteği taşır. Mesaj PDF bittikten sonra son halini alır; oyun linki Netlify adresidir (proje sahibinden alınır).

## 9. Proje sahibinin kararları (2026-11-26)

Aşağıdaki üç soru proje sahibine soruldu; üçünde de öneri kabul edildi: kilit bantlı olarak serbest, Arrow tek yönlü, level tablosu olduğu gibi.

1. **Kilit politikası (RULES.md §5).** Kilitleyen öğeler (sayaçlı Ghost, tek yönlü Arrow) yanlış sırada oyuncuyu kilitleyebilsin mi? Öneri: evet; kilit payı bantları Normal 0, Hard en çok %30, Super Hard en çok %60; kilitlenen oyuncu yeniden başlatır. Alternatif: §5 aynen kalır, üretici kilit payı 0 olan adayları seçer (sayaç ve ok yalnız yer değiştirme bedeli ekler, etkisi zayıf).
2. **Arrow Block yönü.** Tek yönlü (Block Out gibi, geri çekilemez; kilit üretir) mi, eksende iki yönlü (yalnız köşe dönemez; hafif) mi? Öneri: tek yönlü.
3. **Level tablosu.** Mevcut 10 level'dan hangileri kalıyor, mekanikler hangi sırada tanıtılıyor, 16'ya tamamlayan level'lar hangi bölümde? Öneri aşağıda; proje sahibi satırları değiştirir, yapımcı brief dosyalarını bu tablodan yazar.

| Sıra | Bölüm | Kaynak | Tanıtılan | Hedef deneme |
|---|---|---|---|---|
| 1–4 | ısınma / tanıtım / normal | mevcut L01–L04 (L01 sürüm 2) | Ice Door (L02), Shutter (L03/L04 mevcut düzen) | 1 |
| 5 | tanıtım | mevcut L05 | Ghost | 1 |
| 6 | normal | mevcut L06 | – | 1–2 |
| 7 | normal | üretici (L07 a/b/c yerine tek level) | – | 2 |
| 8 | tanıtım | üretici | Sayaçlı Ghost | 1 |
| 9 | normal | mevcut L09 | – | 2 |
| 10 | tanıtım | üretici (L10 yerine) | Arrow Block | 1 |
| 11 | hard | üretici | – (Ghost + sayaç + ok) | 3 |
| 12 | tanıtım | üretici | Sabit blok | 1 |
| 13 | hard | üretici | – | 3–4 |
| 14 | tanıtım | üretici | Lock & Key | 1–2 |
| 15 | hard | üretici | – (hepsi) | 4 |
| 16 | super hard | üretici | – | 5–6 |

Yapımcı kararı olarak kabul edilenler (itiraz yoksa): Bomb yedek; PDF Türkçe, kapakta Head of Product'ın adı yok (proje sahibi isterse ekler).

## 10. Yapımcıya bırakılanlar

- Döşeme algoritmasının ayrıntısı, mutasyon kümesi ve uygunluk ağırlıkları; paralelleştirme.
- Hücre kodlarının tam dilbilgisi (`parse.ts`/`encode.ts`), geriye uyumlu kalmak şartıyla.
- Yeni engellerin tanıtım ekranı çizimleri ve animasyonlar (sade, özgün).
- Huni ve önce-sonra grafik biçimleri, PDF sayfa düzeni.
- Test düzeni: her engel için `tests/core`, `tests/engine` fuzz'a dahil, `tests/solver`, `tests/levels` (parse/encode gidiş dönüş), üretici için determinizm ve huni testleri.

## 11. Teslim fazları (iki hafta)

| Faz | İçerik | Bitti ölçütü |
|---|---|---|
| P0 | Kural ve doküman değişiklikleri (CLAUDE.md 3 ve 8, RULES.md §11, karar günlüğü) | Commit; onaylı tasarım dokümanı repo'da |
| G1 | Üretici çekirdeği: brief, döşeme, engel yerleşimi, ölçüm hunisi, çıktı JSON + kartlar + summary | Mevcut kurallarla 300 adaydan K seçer; determinist; `npm run check` yeşil |
| G2 | Yerel arama, çeşitlilik, `levels:to-sheet` akışı; 16 level için brief dosyaları; ilk seçim turu | Proje sahibi en az 6 yeni level'ı Sheet'e almış |
| H1 | Sayaçlı Ghost tüm zincir | Telefonda tanıtım + katılaşma görülür; üretici sayaçlı Ghost üretir; önce-sonra ölçümü hazır |
| P1 | PDF iskeleti: bölüm 1, 2, 3, 6 | HTML → PDF üretimi çalışır |
| B1–B3 | Arrow, Lock & Key, Sabit blok | Her biri telefonda; fuzz geçer; üretici kullanır |
| G3 | Paketi yeniden üret, seç, Sheet, pull, check, cards, deploy, telefon turu | 16 level live; kartlar temiz |
| P2 | PDF bölüm 4, 5, 7, 8, 9 (otomasyon haritası ve sahiplik), 10; mesaj | PDF teslim; mesaj taslağı |
| B4 | Bomb (yalnız süre kalırsa) | — |
