# Karar günlüğü

Her level ayarı için bir kayıt. Yeni kayıt en üste. Sürümü artırmadan yerleşim değiştirme; `levels:pull` zaten durdurur.

Rapor: `npm run analyze` → `analysis/report.md`, "Sürüm karşılaştırması" bölümü.

---

## Şablon

### LXX — vN → vN+1 (tarih)

- **Ne değişti:** (örn. sağ Ice Door 3'ten 2'ye indi; sarı 1x3 blok 1x2 oldu)
- **Neden:** rapordaki hangi sayı? (örn. medyan deneme 4, hedef 2; "az kaldı" kayıpları %60: oyuncular çözümü buluyor ama süre yetmiyor)
- **Beklenti:** değişiklikten sonra hangi sayı nereye gelmeli?
- **Önceki sonuç (vN):** oyuncu, medyan deneme, ilk denemede geçme, geç oranı, az kaldı
- **Sonraki sonuç (vN+1):** aynı alanlar, veri gelince doldurulur
- **Karar:** kaldı / geri alındı / bir tur daha

---

## Kayıtlar

(henüz yok)

---

## Motor notları

### 2026-11-24 — Hızlı kural aynası (`src/engine`)

- **Karar:** Analiz araçları için `src/core`'un typed array aynası yazıldı. Durum = blok başına sol üst köşe hücresi; aynı şekil, renk ve ghost bayrağındaki bloklar bir "sınıf"tır ve değiştirilebilir; karma Zobrist toplamıdır. `src/core` değişmedi, kuralların tek tanımı olmaya devam ediyor.
- **Neden:** Core'un ayrık hamle API'si saniyede 15–40 bin durum işliyordu; en kısa çözüm ve sıra taraması için yetersiz. Motor aynı level'larda 350 bin–1 milyon durum/s (`npm run bench:engine`).
- **Sigorta:** `tests/engine` her tahtada motor ile core'un aynı hamle kümesini ürettiğini doğrular: elle yazılmış tahtalar, `levels.json` üzerinde rastgele yürüyüş ve 300 rastgele küçük tahta. Kural değişikliği önce core'a girer; bu testler kırılınca motor güncellenir.

### 2026-11-24 — Çekirdek düzeltmesi: iç duvar çıkışının öbür tarafı

- **Hata:** `findExit` çıkış kenarının ötesindeki her hücreyi çıkış alanı sayıyordu. İç duvar çıkışının (`#r>`) öbür bölmesindeki aynı renkli blok, çıkışa doğru dokunulduğunda yerinden oynamadan "çıkmış" sayılabiliyordu. L75'te kırmızı alt/üst iç çıkışların ötesinde kırmızı bloklar var; motor aynası yazılırken fark edildi.
- **Düzeltme:** Çıkış yalnızca bloğun ön kenarı çıkış kenarında ya da gerisindeyken bulunur. Test: `tests/core/exits.test.ts` "iç duvar çıkışı".
- **Etki:** 13 level'ın çözülebilirlik sonucu değişmedi.

### 2026-11-24 — Çekirdek düzeltmesi: aynı şeritte iki çıkış

- **Hata:** Aynı renk ve yönde, şeritleri çakışan iki çıkış varken (frame çıkışı ve iç duvar çıkışı aynı sütunda) `findExit` level sırasındaki ilkini seçiyordu. Blok öndeki çıkışın kenarında olsa bile sıradaki çıkış onu gölgeliyor, oyuncu oradan hiç çıkamıyordu. Rastgele tahta fuzz testi buldu; mevcut level'larda böyle bir çift yok.
- **Düzeltme:** Uyan açık çıkışlar arasında hareket yönünde en yakın olan seçilir; eşitlikte level'daki ilk. Test: `tests/core/exits.test.ts` "aynı şeritte iki çıkış".

### 2026-11-24 — Teorem: çıkışlar her zaman güvenlidir

- **İddia:** Çözülebilir bir tahtada, o an çıkabilen herhangi bir bloğu hemen çıkarmak en kısa çözümü hiçbir zaman uzatmaz. Dolayısıyla en kısa çözüm = blok sayısı + en az yer değiştirme (k*), ve "yanlış sırada çıkarma" diye bir maliyet yoktur.
- **Kanıt (kurallardan):** Çıkan blok yalnız hücre boşaltır; Ice Door ve Shutter sayaçları yalnız artar, kapılar yalnız açılır; ghost'un çıkması durulamayan hücreleri durulabilir yapar. Herhangi bir en kısa çözüm dizisinin başına bu çıkışı alıp dizideki aynı bloğun hamlelerini silince kalan her hamle hâlâ geçerlidir (daha çok boş hücre, daha erken açılan kapılar) ve dizi en az bir hamle kısalır ya da aynı kalır.
- **Sonuçlar:** (1) Çözücü yalnız çıkış olmayan durumlarda dallanır; L08 açgözlüde 3,5 s, en kısa çözücüde 4 ms. (2) Karar noktası = çıkış yokken yer değiştirme adımı; rapordaki "Karar adımı" budur. (3) Plan'daki "yanlış çıkış cezası" ve "pahalı sıra taraması" (Bölüm A4) kaldırıldı; yerine karar adımlarında seçenek sayısı / en kısa çözümde kalan seçenek oranı ve sıra serbestliği (farklı çıkış sırası sayısı) ölçülür. (4) RULES §5'teki cümle ("yanlış sıra kilitlemez") daha güçlü haliyle doğru: yanlış sıra hiçbir bedel de getirmez; bedel yalnız gereksiz ya da yanlış yer değiştirmelerden ve süreden gelir.
- **Ölçüm notu:** `optimalExitOrders` blok sınıfı dizileri üstünden makro sayımdır; yer değiştirme varsa ya da aynı sınıftan birden çok blok varsa üst sınırdır, raporda "(üst sınır)" yazar.

### 2026-11-24 — Çıkış sırası grafiği ve kapı yapısı

- **Yardımcı önerme (tekdüzelik):** b bloğu S kümesi çıkmışken çıkabiliyorsa, S'yi kapsayan her kümede de çıkabilir; aynı kanıt (daha çok boş hücre, daha erken açılan kapı). Tarama bunu kullanır: üst kümelerde yalnız yeni çıkabilen bloklar aranır.
- **Tek bileşen:** Yer değiştirme tersinir olduğundan S çıkmışken ulaşılabilen tüm yerleşimler tek bileşendir ve "başlangıç eksi S" o bileşendedir. Bileşen oradan taranır; test rastgele yürüyüşle doğrular.
- **Sınır:** Bir bloğun S'den çıkamadığını kanıtlamak bileşenin tamamını (sürgülü bulmaca uzayı, 6x7 tahtada yüz binlerce durum) gerektirir; büyük level'larda olanaksız. Bu yüzden grafik adım başına en fazla R yer değiştirmeyle sınırlıdır (varsayılan 2, tamamlanamazsa 1). Ölçüm: R=1 her level'da 0,4 s altında; R=2 L07 b dışında 3 s altında. Sınırsız tam tarama yalnız testlerde (küçük tahtalar) ve teorem sağlaması için.
- **Ölü uç:** Sınırlı taramada "bu sırada R'den çok yer değiştirme gerekir" uyarısıdır; sınırsız taramada teorem ihlali sayılır ve rapor durur.
- **Kapı borcu:** Ice Door sayacı − aynı bölmeden kapı açılmadan çıkabilen blok sayısı. Borç > 0 ve kapı açılabilir ise "borçlu sayaç" deseni (L08); açılamıyorsa çözümsüz.

### 2026-11-24 — Simüle oyuncular

- **Ne:** `src/sim` altında beş ajan: açgözlü, dalgın (%25 rastgele), rastgele, ileri bakış 2, temkinli. Tohumlu üreteç; hamle listesi iki motorda da aynı kanonik sırada olduğu için core ve hızlı motor birebir aynı izi verir (test). 13 level × 5 ajan × 200 koşu ≈ 4 s.
- **Gözlem:** Çıkışlar her zaman güvenli olduğundan ve ajanlar her çıkışı anında gördüğünden açgözlü, ileri bakış ve temkinli ajanlar on level'ın hepsini %100 geçiyor; yalnız L75'te açgözlü %88. Ayrıştıran ajanlar dalgın ve rastgele. Zorluk indeksinde (D5) `f_sim` dalgın ajanın geçme oranından türetilecek; rastgele ajanın oranı "şans payı" olarak ayrıca raporlanacak.
- **Zaman modeli:** çıkış 0,9 s, yer değiştirme 1,2 s, seçenek başına 0,25 s düşünme (en çok 12), yer değiştirme kararına +0,3 s; süre ilk dokunuşla başlar, ilk hamlenin düşünmesi sayılmaz. Sınırı aşan hamle çıkışsa sayılır (RULES §12). Sabitler ilk tahmin; gerçek verinin level içi tempo eğrileriyle ayarlanacak.
- **Takılma:** aynı durum üçüncü kez görülünce takılma sayılır, o anki çıkmış küme kaydedilir ve bir kez rastgele hamle zorlanır; 300 hamle sınırı.

### 2026-11-24 — Zorluk indeksi (ilk sürüm)

- **Formül:** indeks = 10 × Σ ağırlık × özellik; 11 özellik, hepsi 0–1: en kısa çözüm uzunluğu, yer değiştirme, açılışta çıkabilen azlığı, karar adımı, karar adımında yanlış seçenek payı, sıra kısıtlılığı, kapı sayısı ve borcu, ghost zorunluluğu, süre baskısı, dalgın oyuncu kaybı, rastgele oyuncu kaybı. Varsayılan ağırlıklar `src/difficulty/index.ts`; ilk tahmindir.
- **Plandan sapma:** "yanlış çıkış cezası" özellikleri teorem gereği kaldırıldı; yerine karar adımındaki seçenek payı ve iki simüle oyuncu (dalgın, rastgele) girdi.
- **Kalibrasyon:** hedef 10 × log2(gerçek medyan deneme) / 3; ridge regresyon, negatifler kırpılıp toplam 1'e normalize. 30 level-sürümden az veride üç özellikli uyum önerilir. Ağırlıklar `levels/difficulty.weights.json`'da sürümlenir.
- **İlk sonuçlar (varsayılan ağırlıklar):** L01 1,0 → L04 1,7 → L05 2,9 → L06 4,0 → L07 a/b/c 1,9–2,8 → L08 3,0 → L10 2,3 → L75 6,5. Dikkat: L06 ("normal", hedef 2 deneme) L08'den ("hard", hedef 3) yüksek çıkıyor: tek sıra, dört zorunlu ghost geçişi, açılışta tek çıkabilen blok. Gerçek veri bunu doğrular ya da ağırlıkları düzeltir.

### 2026-11-24 — İstatistik politikası ve veri kalite kontrolleri

- **Gözlem birimi oyuncu:** ilk denemede geçme, çözüme kadar deneme, ilk kazançtaki süre ve hamle. Deneme düzeyinde karşılaştırma yapılmaz (aynı oyuncunun denemeleri bağımsız değildir).
- **Testler:** oranlar için Wilson aralığı, Newcombe fark aralığı, ki-kare (iki grup ve beklenen hücre 5 altında Fisher kesin testi); sıralı ölçüler için Mann-Whitney (bağ düzeltmeli), Vargha-Delaney A, Hodges-Lehmann farkı ve tohumlu yüzdelik bootstrap. Çoklu karşılaştırmada Holm. Atama dengesi (SRM) için uyum iyiliği ki-kare, bayrak p < 0.001. Hepsi `src/analysis/stats.ts`, bağımlılıksız, bilinen cevaplarla test edilmiş.
- **Katmanlar:** en küçük grupta 10 oyuncudan az ise yalnız betimleyici (aralık ve p yazılmaz), 10–29 ön sonuç, 30 ve üstü tam. Eşikler `TIER_THRESHOLDS`; ilk tahmindir.
- **Sıralı bakma:** her rapor koşusu bir test sayılır; bloklar bunu yazar ve "gerekli oyuncu sayısı" (α 0.05, güç 0.8, 10/15/20 puan ve brief hedefi) verir. Karar önceden belirlenen n'e ulaşınca.
- **Varyant karşılaştırması** her varyantın oynanan en yeni sürümünü alır (sürümler karıştırılmaz); **sürüm karşılaştırması** en eski ve en yeni sürümü, taban oran eski sürüm.
- **Veri kalite kontrolleri:** on yedi adlı kontrol (`src/analysis/checks.ts`), her biri `try/catch` içinde; yalnız `error` önemli ve sayısı sıfırdan büyük bulgu `--strict`'te engeller (çıkış kodu 2, rapor yine yazılır). CI sentetik fixture (`tests/fixtures/events-sample.json`) üzerinde `--strict` çalıştırır.
- **Şema sürümü:** `schemaVersion` eksikse v1 sayılır; desteklenenden (`SUPPORTED_SCHEMA_VERSION`) büyükse hata. Hamle kaydı (V2) bu sayıyı 2'ye çıkaracak.

### 2026-11-24 — Hamle kaydı (olay şeması v2)

- **Ne:** Her `level_end` satırı `moveLog` taşır: her bırakma (hamle ya da yerinde bırakma) ve çıkış için zaman, blok, tür, başlangıç ve bitiş konumu, ghost geçişi, çıkış kimliği. Tek toplama noktası `Session` (sürükleme bitişi ve çıkış anı); `PlayFlow` yalnız olaya ekler. Tel biçimi kısa anahtarlı, giriş ≈ 40 bayt.
- **Sınırlar:** Deneme başına 200 giriş, aşınca en eski düşer (`moveLogDropped`); kayıp anına yakın hamleler daha değerli olduğu için eskiler feda edilir. Sheet hücresi 49 000 karakterde kırpılır ve `…#truncated` işaretlenir. Tarayıcı kuyruğu 300 kayda indi (≈ 2,4 MB); depolama kotası dolarsa en eski yarının hamle kaydı silinir (`moveLogDropped = -1`), olay yine gider.
- **Geriye uyum:** `schemaVersion` eksik satırlar v1; analizör ikisini birlikte okur, hamle kaydı metrikleri yalnız v2'de. Apps Script `events` başlığına eksik sütunları sona ekler ve satırları başlık sırasına göre yazar; proje sahibi yeni sürüm dağıtır.
- **Metrikler (`src/analysis/movelog.ts`):** ilk dokunulan blok (açıcı mı), boşa hamle payı (yerinde bırakma + çıkıştan uzaklaşma + geri dönüş; yanal nötr, tam dolu tahtayı cezalandırmamak için), hamle / en kısa, fazla yer değiştirme, ilk çıkışa kadar süre ve hamle, takılma noktaları (`blok@konum`, son bekleme "(son)"), dondu payı (son bekleme > sürenin %25'i), dokunuş ve park ısısı. Çıkış uzaklığı eksenel + yanal hücre, engeller yok sayılır: açıklanabilirlik seçildi.
- **Doğrulama:** Tarayıcıda bir çıkış ve bir yerinde bırakma sonrası yeniden başlatma; gönderilen gövdede `schemaVersion: 2`, iki girişli `moveLog`, `moves` = hamle + çıkış.

### 2026-11-25 — Level kartları ve anti-pattern kuralları

- **Ne:** `npm run levels:cards` her level için tahta SVG'si, brief, çözücü metrikleri, gerçek veri ve uyarılarla kart yazar; `levels/cards/zorluk-egrisi.svg` sıraya göre indeks, hedef ve gerçek denemeyi çizer. Tahta SVG'si canvas çizimiyle aynı paleti (`src/game/palette.ts`) kullanır; başka bir oyunun görselini taklit etmez.
- **Kurallar işarettir, öneri değil:** hiçbir kural level'ı değiştirmez ya da yerleşim önermez (değişmez kural 3). Bölüm bantları (`src/levels/sections.ts`) ilk tahmindir: hedef medyan deneme normal 1–2, hard 3–4, super hard 5–6; açıcı üst sınırı tanıtım 3, normal 4, hard 3, super hard 2; süre bütçesi ısınma/tanıtım/nefes 1.8–8×, diğerleri 1.8–4× (hamle başına 2.5 s; 10 ve üstü oyuncuda gerçek veriden).
- **Borçlu kapı bilgi, açılamayan kapı hata:** `gateStructure` borcu olan ama başka bölmeden açılabilen kapıyı (L08) bilgi olarak yazar; sayaç blok sayısından büyükse ya da yeterli çıkış yoksa HATA ve araç 1 ile çıkar.
- **Süs blok sezgisi kaba:** "açılışta çıkabilen ve hiçbir bloğun çıkış şeridinde değil" tanımı yalnız eksen hizalı şeritlere bakar; L10'da beş aday veriyor. Bilgi düzeyinde kalır; gerçek veri (dokunuş ısısı) gelince gözden geçirilecek.
- **İlk koşu (12 kart, 0 hata, 6 uyarı):** L07 a ve b'de `ghost.unpinned` (hayalet gerekmiyor), L07 b ve L10'da açıcı fazlalığı, L08'de 4 açıcı (hard için 3), L06 süre oranı 4.4×. Kararlar proje sahibinde.

### 2026-11-25 — Tasarımcı modu kancaları

- **Ne:** `?design=1` panelinde iki satır daha: anti-pattern uyarıları (kartlarla aynı kurallar, gömülü `difficulty.json` ve Sheet'teki kardeş varyantlarla) ve deneme sonu canlı ölçüm (`attemptStats`: hamle / en kısa, boşa hamle dökümü, ilk çıkış, en uzun bekleme ve yeri, ghost geçişi). ↻ ile yarıda kesilen deneme de özetlenir.
- **En kısa çözüm kaynağı:** worker'ın o levelde bulduğu sonuç varsa o, yoksa gömülü rapor. Olay kaydı bu modda hâlâ yok.
- **Plan tamamlandı:** D1–D5 ve V1–V4 bitti. Kalan iş proje sahibinde: Apps Script yeni sürüm, yayın, Sheet'te brief hedefleri, L11–L16 taslakları; veri gelince `analyze` → `levels:difficulty -- --calibrate` → `levels:cards`.


### 2026-11-26 — Birlikte tasarım, üretici ve Ghost kararı

- **Neden:** Ghost bugünkü tanımıyla kısıt kaldıran bir öğe (bloklar içinden geçer, hiçbir şey engellenmez). Ölçüm: Ghost olan 6 level'ın hiçbirinde en kısa çözüm yer değiştirme istemiyor; dalgın simüle oyuncu L06 (%86) dışında hepsini %100 geçiyor; L07 a/b'de Ghost zorunlu değil. Gecko Out'taki Hollow Gecko aynı mekaniği geç ve kombinasyonla veriyor. Ghost tek başına değil, sonradan kısıt ekleyen varyantı (sayaçlı Ghost) ve kombinasyon engelleriyle zorlaşır.
- **Üç karar (proje sahibi):** kilitleyen öğeler (sayaçlı Ghost, tek yönlü Arrow) yanlış sırada kilitleyebilir, kilit payı bantlı (Normal 0, Hard ≤ %30, Super Hard ≤ %60), kilitlenen oyuncu yeniden başlatır; Arrow Block tek yönlü; 16 level tablosu tasarım dokümanı §9'daki gibi.
- **Kural değişiklikleri:** CLAUDE.md 3. kural "level tasarımında son söz proje sahibinindir" (araçlar aday üretir, o seçer); 8. kuraldan "level üretici" çıktı; RULES.md §11'den Arrow ve Lock & Key çıktı, planlanan engeller motora girdikçe bölüm alır.
- **Üretici sınırı:** `npm run levels:generate` yalnız `levels/generated/` altına yazar; `levels/levels.json` ve Sheet'e yalnız proje sahibi seçtiğini alır (`levels:to-sheet` → `importLevels` → `levels:pull`).

### 2026-11-26 — Üretici: blok şekilleri sabit

- **Karar (proje sahibi):** zorluk artarken blok şekilleri paletten (1x1, 1x2, 2x1, 1x3, 3x1, 2x2, L) dışarı çıkmaz. İlk sürüm 2x2 ile 2x1'i tek bloğa birleştiriyordu; birleştirme artık yalnız sonucu paletten bir şekil olduğunda yapılır (1x1+1x1 → 1x2, L+1x1 → 2x2). Tam dolu 6x8 tahta bu yüzden en az 12 blok ister; varsayılan blok aralığı tahtadan türer.

### 2026-11-26 — Sayaçlı Ghost (RULES §13)

- **Kural:** ghost üstünde sayı; her çıkışta bir azalır; sıfırda ghost katılaşır (normal blok), geri dönmez; kendi çıkışından yine çıkar. Katılaşma `exitedCount`'un fonksiyonudur, Ice Door ve Shutter gibi: durum anahtarına alan gerekmez, core'da tek karar noktası `isGhostSolid` (`makeCtx`), motorda `generateMoves`'ta etkin ghost bayrağı.
- **Teoremin sınırı:** "çıkışlar her zaman güvenlidir" ve tekdüzelik/tek bileşen önermeleri (yukarıda) yalnız kilitleyen öğesiz level'larda geçerlidir. Sayaçlı Ghost'ta bir çıkış, hâlâ gerekli bir geçişi kapatabilir; bu yüzden kilitleyen öğeli level'larda çözücünün çıkış-önce budaması ve sıra taramasının mirası kapatılır, sıra taraması atlanır.
- **Kilit payı tanımı (tek tanım):** tohumlu 32 "dikkatsiz oyuncu" oyununun (her adımda rastgele bir çıkış; çıkış yoksa en çok 3 rastgele yer değiştirme) çözümsüz biten payı. Bütçe yeterse ulaşılabilir durum uzayı ayrıca tam taranır (ileri BFS + geri canlılık) ve kenar payı (`exactShare`: canlı durumdan ölüye götüren çıkış hamlesi payı) ek bilgi olarak raporlanır; iki ölçü aynı bantla okunmaz, bant yalnız kilit payına uygulanır. Spec'teki "yol ağırlıklı çıkış sırası payı" yerine seçildi: gerçek tahtalarda tam tarama 1 M durumu aşıyor, dikkatsiz oyun ise ucuz ve bant anlamıyla (yanlış sıranın kilitlenme olasılığı) birebir.
- **Zorluk indeksi:** yeni `lock` özelliği (kilit payı / 0.6, ağırlık 0.10, diğerleri yeniden normalize); mevcut level'ların indeksi yalnız normalizasyon kadar kayar.

### 2026-11-29 — Flip Door (RULES §14): ikinci engel deneyi

- **Neden:** Sayaçlı Ghost deneyi hattı (kural → core → engine → çözücü → simülasyon → level verisi → görsel → üretici → PDF) tek fikirle sınadı. Aynı hatta bağımsız ikinci bir fikir sokulursa hem hattın yeniden kullanılabilirliği hem de simüle oyuncuların fikirleri ayırt etme gücü ölçülebilir. Fikir proje sahibinin: Block Out'taki (L150) her çıkışta açılıp kapanan kapı.
- **Kural:** kapı kapalı başlar, her çıkışta döner; açıklık = çıkmış blok sayısı tek. Ayrı durum yok: Ice Door, Shutter ve sayaçlı Ghost gibi `exitedCount`'un fonksiyonu; core'da tek karar noktası `isExitOpen`, motorda `generateMoves`'ta parite kontrolü; durum anahtarı değişmez.
- **Kilit:** kapı yeniden kapanabildiği için tekdüzelik yardımcı önermesi (bir blok S çıkmışken çıkabiliyorsa üst kümelerde de çıkabilir) Flip Door'lu level'larda geçersizdir. Bu yüzden Flip Door da "kilitleyen öğe" sayılır: çıkış-önce budaması kapanır, sıra taraması atlanır, kilit payı dikkatsiz oyunlarla ölçülür. Kilit payı tanımı (çıkış kenarı payı / dikkatsiz oyun payı) pariteye olduğu gibi uyar: yanlış paritede çıkan son blok ölü duruma götürür.
- **Ucuz ölü testi:** `quickDead` iyimser çıkış sayısı kullanıyordu; parite kapısını yanlış paritede kapalı sayıp canlı durumu ölü ilan edebilirdi. Kalan blok ikiden azsa gerçek parite, değilse kapı açık sayılır (başka bir çıkış pariteyi döndürür). Yön korunur: "ölü değil" canlı demek değildir.
- **Kapı raporu ve indeks:** `gateStructure`'a flip türü eklenmedi (arz/borç kavramı pariteye uymuyor); yeni zorluk özelliği de eklenmedi, kilit payı ve simüle oyuncu kaybı zaten yakalıyor. Önce/sonra ölçümü sayaçlı Ghost'la aynı yöntem: `--strip-flip` kapıyı normal çıkışa çevirir.
- **Tabloda yeri:** 16'lık level tablosunda Flip Door'un sırası proje sahibinin kararıdır; üretici yalnız `levels/generated/FD-*` adayları yazar.

### 2026-11-29 — Flip Door deneyi sonucu ve simüle oyuncuların ayırt etme gücü

- **Üretici bandı:** `obstacles.flip` kapılı renk sayısıdır; seçilen rengin bütün çıkışları kapı olur. İlk sürüm çıkış başına kapı koyuyordu: rengin başka çıkışı kalınca kapı beklenmiyor, kilit ve zorluk doğmuyordu (hard brief hunisi boş). En çok bloklu renk seçilir; hayalet rengi ve Ice Door'lu renk seçilmez.
- **Ölçüm (FD-hard, 4 aday, 13 blok):** Flip Door'suz → Flip Door'lu: indeks ortalama +1.5, yer değiştirme +1.0, dalgın geçme 100% → ~16%. Kilit payı (dikkatsiz oyun) 0 → 0: kapı bloklarının kilidi dikkatsiz oyunda nadir (son kalan bloklar o renkten olmalı); tam taramada kenar payı bir adayda %12. Zorluk kilitten değil sıra ve yer değiştirmeden geliyor. Sayaçlı Ghost deneyinde (L08, L11) ise kilit payı +13 puan, dalgın geçme −32 puan.
- **Ayırt etme:** açgözlü, dalgın ve temkinli ajanlar iki deneyde de farkı görüyor (|Δ geçme| ≥ 10 puan, yön indeksle uyumlu). Rastgele ajan her iki durumda da kaybediyor (taban), 2 adım ileri bakan ajan iki durumda da doğru sırayı buluyor (tavan): bu ikisi engel kararına girdi vermez. Eşik ve tablo: `src/report/discrimination.ts`, `docs/sunum/deneyler.md`.
- **Tabloda yer:** FD-tanitim (L12 kimliği, 5 aday) ve FD-hard (L13 kimliği, 4 aday) yalnız `levels/generated/` altında; Sheet'e ne gireceği ve 16'lık tablodaki sıra proje sahibinin kararı.

### 2026-11-30 — Tek link deney turu (`?deney=1`)

- **Neden:** Head of Product'a tek link gidecek; paketi L01'den oynamak 11 level sonra engele ulaşır. Tur: açılışta seçici (Sayaçlı Ghost deneyi, Flip Door deneyi, Tüm paket); deney = o engeli içeren level'lar sırayla (veriden, kodda level yok), tanıtım ekranları turun içinde, sonunda "Deney bitti" ve seçiciye dönüş.
- **İlerleme:** her tur kendi `localStorage` anahtarında (`gb.progress.deney-<engel>.v1`), oyuncu kimliği ana depoyla ortak; ana paketin ilerlemesine dokunmaz. Bitmiş tur yeniden seçilince baştan başlar.
- **Olay şeması değişmedi:** tur oyunları normal `level_start`/`level_end`; Apps Script yeniden dağıtımı gerekmesin diye tur alanı eklenmedi. Oturum kimliği ayırır.
- **Flip Door level'ları:** üreticiden L12 a (tanıtım; uygunluk en iyi, sarının tek çıkışı kapı) ve L13 b → `L13 a` (hard; PDF'teki panel: indeks 3.2 → 6.3). `levels/drafts/flip-door.json` ve `levels/import.json` hazır; Sheet'e alma proje sahibinde. Tabloda L12/L13 sırası geçici: 16'lık tablodaki yer proje sahibinin kararı.

### 2026-11-30 — Yayın GitHub Pages'e taşındı

- **Neden:** Netlify ekip kredisi bitince production dağıtımları durdu; canlı site eski derlemede kaldı. GitHub Pages ücretsiz ve repo zaten GitHub'da.
- **Nasıl:** `.github/workflows/pages.yml` main'e push'ta kontrol + derleme + `dist/` yayını. Vite tabanı `./` olduğu için alt yol (`/game-level-design/`) sorun çıkarmaz; olay kaydı (Apps Script) ve Sheet bağlantısı sunucudan bağımsız. `netlify.toml` yedek olarak kaldı.
- **Adres:** `https://bekiralegoz0.github.io/game-level-design/` (deney turu `?deney=1`, PDF `/block-out-level-hatti.pdf`). Mesaj, `docs/sunum/sunum.json` ve README buna göre güncellendi.
- **Dosya adı (2026-12-01):** PDF `block-out-level-hatti.pdf` oldu; kapak başlığıyla aynı şeyi söylüyor. Eski `ghost-block.*` dosyaları kaldırıldı.

