# Ghost Block prototipi

Telefonda linkle açılan blok kaydırma bulmacası ve level ölçüm araçları. Kurallar `RULES.md`, plan `PLAN.md`, çalışma kuralları `CLAUDE.md` dosyasındadır.

## Gereksinimler

- Node.js 20 ya da üstü (`node --version` ile bak)
- npm (Node ile gelir)

## Kurulum

Proje klasöründe bir kez:

```bash
npm install
```

## Yerelde çalıştırma

```bash
npm run dev
```

Terminalde iki adres görünür:

- `Local: http://localhost:5173/` bilgisayarda açmak için.
- `Network: http://192.168.x.x:5173/` aynı Wi-Fi'daki telefonda açmak için. Bu adresi telefonun tarayıcısına yaz.

Durdurmak için terminalde `Ctrl+C`.

## Testler ve tip kontrolü

```bash
npm test
```

```bash
npm run typecheck
```

İkisini birden çalıştırmak için:

```bash
npm run check
```

Analiz araçları `src/engine` altındaki hızlı motoru kullanır. Bu motor `src/core`'un aynasıdır; `tests/engine` ikisinin her tahtada aynı hamleleri ürettiğini doğrular (300 rastgele tahta dahil). Hızını ölçmek ve eşitliği level'lar üzerinde görmek için:

```bash
npm run bench:engine
```

## Yayın (GitHub Pages)

Yayın GitHub Pages ile yapılır: `main` dalına her push'ta `.github/workflows/pages.yml` kontrol ve derlemeyi çalıştırıp `dist/` klasörünü yayınlar. Adres: `https://bekiralegoz0.github.io/game-level-design/` (deney turu: `https://bekiralegoz0.github.io/game-level-design/?deney=1`, PDF: `https://bekiralegoz0.github.io/game-level-design/block-out-level-hatti.pdf`).

1. İlk kez: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**. İş akışı bunu kendisi açmayı dener; açamazsa bu ayarı yap ve **Actions** sekmesinden "Yayın (GitHub Pages)" iş akışını yeniden çalıştır.
2. Sonraki her yayın için push yeterlidir; durum **Actions** sekmesinde görünür, yayın 1–2 dakika sürer.

Netlify (`netlify.toml`) yedek olarak duruyor; ücretsiz kredi bitince dağıtımları durdurduğu için ana yayın GitHub Pages'e taşındı (2026-11-30).

Sonraki her yayın için yalnızca push yeterlidir. Kod değişikliklerini commit'ledikten sonra:

```bash
npm run deploy
```

Komut önce `levels:check`, testleri ve derlemeyi çalıştırır, `levels/` değişikliklerini commit'ler ve push eder; GitHub Pages yayınlar. Testler ya da çözücü hata verirse push olmaz.

Oyun linkinin sonuna `?test=1` ekleyerek kendi denemelerini test olarak işaretleyebilirsin.

## Sunum PDF'i

Repodaki mevcut çıktılardan on bölümlük bir sunum üretir: `docs/sunum/block-out-level-hatti.html` ve `docs/sunum/block-out-level-hatti.pdf`. Hiçbir veri dosyasını değiştirmez.

1. Oyunun adresini `docs/sunum/sunum.json` içine yaz (`"gameUrl": "https://…"`), ya da komuta `-- --url https://…` ekle.
2. Çalıştır:

```bash
npm run report:pdf
```

PDF bu Mac'teki Google Chrome ile basılır. Chrome yoksa ya da başka yerdeyse `-- --chrome "/yol/Google Chrome"` ver; yalnız HTML için `-- --no-pdf`.

Bölümler verisini şu dosyalardan alır; dosya yoksa bölüm "Henüz yok" kutusuyla çıkar:

- Ghost tablosu ve paket eğrisi: `levels/difficulty.json` (`npm run levels:difficulty`).
- Sayaçlı Ghost önce/sonra: `levels/difficulty-sayacsiz.json` (`npm run levels:difficulty -- --strip-counter`).
- Diğer engel deneyleri (Flip Door): `docs/sunum/sunum.json` içindeki `experiments` listesi; her girdi bir ad, engel anahtarı (`flip`) ve aynı tahtaların engelli (`with`) ve engelsiz (`without`) zorluk dosyası. Dosya yoksa bölüm yer tutucu kalır. Aynı tablolar `docs/sunum/deneyler.md` olarak da yazılır.
- Üretici hunisi: `levels/generated/*.summary.json` (`npm run levels:generate`).
- Gerçek veri: `analysis/levels.csv` (`npm run analyze`); 10 oyuncu altı "yalnızca betimleyici", 30 ve üstü "tam".
- Commit, test ve gün sayıları git'ten ve `tests/` taramasından ölçülür.

Mesaj taslağı `docs/sunum/mesaj.md` yalnız yerelde tutulur (`.gitignore`); repoya girmez.

## Google Sheet ve Apps Script

Level'lar tek bir Google Sheet'te tutulur. Sheet'e bağlı bir Apps Script web uygulaması level'ları JSON olarak verir ve olay satırlarını yazar. Bu adımları kendi Google hesabında bir kez yaparsın.

### 1. Sheet'i oluştur

1. Google Drive'da yeni bir Google Sheet aç, adını ver (örn. "Ghost Block levels").
2. Menüden **Uzantılar → Apps Script**'i aç.
3. Açılan editörde `Code.gs` içeriğini sil, bu repodaki `tools/sheets/Code.gs` dosyasının tamamını yapıştır, kaydet.
4. Editörün üstündeki fonksiyon listesinden `setupTemplate` seç ve **Çalıştır**'a bas. İlk çalıştırmada izin ister; kendi hesabınla onayla.
5. Sheet'e dön: `index`, `events` ve `README` sekmeleri oluşmuş olmalı. `README` sekmesi hücre kodlarını anlatır.

### 2. Web uygulaması olarak dağıt

1. Apps Script editöründe **Dağıt → Yeni dağıtım**.
2. Tür olarak **Web uygulaması** seç.
3. "Şu kullanıcı olarak çalıştır": **Ben**. "Erişimi olanlar": **Herkes**.
4. **Dağıt**'a bas, çıkan **Web uygulaması URL'sini** kopyala (`https://script.google.com/macros/s/.../exec` biçiminde).
5. Repodaki `levels/source.json` dosyasını aç, `url` değerine bu adresi yaz.

Kodu sonradan değiştirirsen **Dağıt → Dağıtımları yönet → kalem simgesi → Sürüm: Yeni sürüm → Dağıt** ile güncelle. URL değişmez. `events` sekmesinin başlığına yeni sütunlar (`schemaVersion`, `moveLog`, `moveLogDropped`) ilk olayda kendiliğinden eklenir; elle düzeltme gerekmez.

Kontrol: tarayıcıda `URL?action=levels` adresini aç; `{"index":[],"sheets":{}...}` gibi bir JSON görmelisin.

### 3. Level çizme

- `index` sekmesine her level ve varyant için bir satır yaz. Zorunlu sütunlar: `levelId`, `order`, `variant`, `version`, `status` (draft ya da live), `sheet` (ızgara sekmesinin adı), `width`, `height`, `timeLimitSec`. Brief sütunları: `section`, `targetMedianAttempts`, `targetFirstTryPass`, `predictedIndex`, `intent`, `notes`.
- Her level için `sheet` sütununda yazdığın adla bir sekme aç (`L01`, `L07b` gibi). Tahta **B2** hücresinden başlar; A sütunu, 1. satır, tahtanın sağındaki sütun ve altındaki satır çerçevedir. Çıkışlar çerçeveye yazılır.

Hücre kodları:

| Kod | Anlam |
|---|---|
| boş ya da `.` | zemin |
| `#` | duvar |
| `r1`, `b2`, `g3`, `y1`, `p2` | blok: renk harfi (r kırmızı, b mavi, g yeşil, y sarı, p mor) + numara. Aynı kodlu hücreler tek bloktur |
| `r1*` | ghost: blok koduna yıldız, bloğun her hücresinde |
| `r` | çerçevede kırmızı çıkış. Bitişik aynı kodlu çerçeve hücreleri tek çıkıştır |
| `r3` | Ice Door: çıkış rengi + sayı |
| `r~` | Flip Door: çıkış rengi + `~`. Kapalı başlar, her blok çıkışında açılır ya da kapanır (RULES §14) |
| `#r>` | iç duvarda çıkış: `#` + renk (+ Ice Door sayısı ya da `~`) + yön oku (`^` `v` `<` `>`, bloğun gidiş yönü) |
| `S2` | Shutter: hücreye ikinci kelime olarak, örn. `g3 S2`. Aynı kodlu hücreler bölgeyi oluşturur, dikdörtgen olmalı. Aynı sayılı iki örtü: `S2a`, `S2b` |

### 3b. Hazır level dosyasını Sheet'e aktarma

Elinde proje biçiminde (`levels.json` gibi) ya da `draft-1` şemasında bir level dosyası varsa elle çizmek yerine içe aktarabilirsin:

```bash
npm run levels:to-sheet -- levels/drafts/levels_draft.json
```

Komut `levels/import.json` yazar (draft-1 dosyalarında önce çözücü sonucunu dosyadaki `check` alanıyla karşılaştırır, uyuşmazsa durur). Sonra:

1. Sheet'te `import` adlı bir sekme aç, `levels/import.json` içeriğinin tamamını A1 hücresine yapıştır.
2. Apps Script editöründe `Code.gs` içeriğinin repodaki `tools/sheets/Code.gs` ile aynı olduğundan emin ol (fonksiyon listesinde `importLevels` görünmeli; görünmüyorsa dosyayı yeniden yapıştırıp kaydet).
3. Fonksiyon listesinden `importLevels` seç ve **Çalıştır**. `index` satırları güncellenir ya da eklenir, level sekmeleri yazılır. Aynı adlı sekme varsa içeriği değiştirilir.
4. `?design=1` ile kontrol et, sonra `npm run levels:pull`.

### 4. Tasarımcı modunda dene

Oyunu `?design=1` ile aç (yerelde `http://localhost:5173/?design=1`, yayında `.../?design=1`). Sayfa level'ları doğrudan Sheet'ten okur, üstte level seçici ve brief alanları, altında çözücü sonucu ve bir satır sonra en kısa çözüm (hamle, yer değiştirme, karar adımı, zorunlu hamle payı, en az ghost geçişi, çıkış sırası sayısı) görünür; en kısa çözüm için 5 saniyelik bütçe vardır, aşılırsa "doğrulanamadı" yazar. Hatalı çizim varsa hücre adresiyle listelenir (örn. `L07b!C4: 'x9' bilinmeyen kod`). Sheet'i değiştirdikten sonra **Yenile**'ye bas. Bu modda olay kaydı yapılmaz.

Panelde ayrıca üç satır daha vardır:

- **Zorluk indeksi** (`levels/difficulty.json` gömülü; level sürümü rapordan yeniyse "eski veri" notu).
- **Uyarılar**: level kartlarındaki anti-pattern kuralları (kapı, hayalet, açıcı, süre bütçesi, varyant farkı, brief) canlı level üzerinde; "Uyarı yok." temiz demektir. Kurallar `README` "Level kartları" bölümünde.
- **Canlı ölçüm**: tahtada bir deneme oynayıp bitirince (ya da ↻ ile yarıda kesince) hamle sayısı ve en kısa çözüme oranı, boşa hamle payı (yerinde bırakma, uzaklaşma, geri dönüş), ilk çıkışa kadar süre, en uzun bekleme ve hangi bloğu bıraktıktan sonra olduğu yazılır. Kendi oynayışını çözücüyle karşılaştırmak için.

### 5. Level'ları projeye çek

```bash
npm run levels:pull
```

Sheet'i okur, doğrular ve `levels/levels.json` dosyasını yazar. Yayındaki (`live`) bir level'ın yerleşimi değişmiş ama `version` artmamışsa durur ve hangi level olduğunu söyler. Yayınlanan her sürümün kopyası `levels/history/` altına yazılır.

```bash
npm run levels:check
```

En kısa çözüm ve karar adımlarını da görmek için:

```bash
npm run levels:check -- --difficulty
```

Rapordaki "Karar adımı" sütunu, çözüm boyunca hiçbir bloğun çıkamadığı ve oyuncunun doğru yer değiştirmeyi bulması gereken an sayısıdır. Kurallar gereği mevcut bir çıkışı almak çözümü hiçbir zaman uzatmaz; zorluk yalnız bu yer değiştirme anlarından, seçeneklerin çokluğundan ve süreden gelir.

"Sim geçme" sütunu beş simüle oyuncunun 200 koşudaki geçme oranıdır: açgözlü (çıkış varsa alır, yoksa rastgele yer değiştirir), dalgın (dörtte bir olasılıkla rastgele hamle), rastgele, ileri bakış 2 (yer değiştirme gerekince iki hamle ileriyi tarar), temkinli (çıkabilen blok sayısını düşürmeyen yer değiştirmeyi seçer). Kusursuz ajanlar çoğu level'ı %100 geçer; ayrıştıran sütunlar dalgın ve rastgeledir. Süre modeli (çıkış 0,9 s, yer değiştirme 1,2 s, seçenek başına 0,25 s düşünme) ilk tahmindir ve gerçek veriyle ayarlanır. Level bölümünde ajan başına medyan hamle, en kısadan fazlası, medyan süre, süre aşımı, takılma noktaları ve ilk dokunulan blok dağılımı yazar.

"Sıra serbestliği" tüm oyun boyunca mümkün farklı çıkış sırası sayısının logaritmik oranıdır: %0 tek bir sıra var demektir, %100 her sıra mümkün. Tarama adım başına en fazla 2 yer değiştirme varsayar (tamamlanamazsa 1); "Ölü uç" bu sınır içinde hiçbir bloğun çıkamadığı durum sayısıdır, bir uyarıdır. Level bölümünde "Zorunlu öncelikler" (a → b: a her sırada b'den önce çıkar), "En erken çıkış" ve "Kapılar" listelenir. Kapı satırındaki **borç**, sayacın aynı bölmeden karşılanamayan kısmıdır: borç varsa sayaç başka bölmenin çıkışlarına muhtaçtır (L08 deseni); "açılabilir: HAYIR" ise level çözümsüzdür.

`levels/levels.json` içindeki her level'ı çözer ve `levels/report.md` raporunu yazar. Çözülemeyen ya da hatalı level varsa durur.

## Oyun akışı ve olay kaydı

- Normal mod (`/`): açılışta tek cümle ve "Block Out ya da benzeri bir oyun oynadınız mı?" sorusu, sonra level'lar `order` sırasıyla. Kaybedince aynı level yeniden başlar; 5 başarısız denemeden sonra "Geç" düğmesi çıkar. Her engel ilk göründüğü level'ın başında tanıtım ekranıyla sunulur. İlerleme tarayıcıda saklanır.
- Sheet'te `status` değeri `live` olan level varsa yalnızca onlar oynatılır; hiç `live` yoksa tüm level'lar (geliştirme için).
- 7. level gibi birden fazla varyantı olan sıralarda oyuncu kimliğinden deterministik bir varyant seçilir; aynı oyuncu hep aynı varyantı görür.
- Her deneme Sheet'in `events` sekmesine bir satır olarak gider (`level_start`, `level_end`, `session_start`). Gönderim başarısız olursa kuyruk tarayıcıda saklanır ve yeniden denenir. Sayfa kapanırken açık deneme `quit` olarak gönderilir.
- `?test=1`: olaylar `isTest=true` ile yazılır, ekranın köşesinde TEST yazar. Kendi denemelerin için bunu kullan.
- `?design=1`: tasarımcı modu, olay kaydı yapmaz.
- `?deney=1`: deney turu (tek link, Head of Product için). Açılışta seçici: "Sayaçlı Ghost deneyi" (o engeli içeren level'lar sırayla, bugün L08 → L11), "Flip Door deneyi" (L12 → L13; Sheet'e girince görünür) ve "Tüm paket". Her deney kendi ilerlemesini tutar (ana paketi etkilemez), tanıtım ekranları turun içinde yeniden gösterilir, sonunda "Deney bitti" ekranı ve seçiciye dönüş. Olaylar normal kayıt (`isTest` yok).
- Olaydaki `build` alanı yayın kimliğidir (git commit + tarih); hangi sürümde oynandığını gösterir.
- Her `level_end` satırı hamle kaydı taşır (`moveLog`): oyuncunun hangi bloğu ne zaman nereye bıraktığı ve çıkardığı. Deneme başına en çok 200 giriş; alan listesi `docs/olay-semasi.md`.

### Hamle kaydı için Apps Script'i yeniden dağıt

Hamle kaydı Sheet'e üç yeni sütunla gider. `tools/sheets/Code.gs` içeriğini Apps Script editörüne yapıştırıp **Dağıt → Dağıtımları yönet → kalem → Sürüm: Yeni sürüm → Dağıt** yap (URL değişmez). İlk olay geldiğinde `events` başlığına `schemaVersion`, `moveLog`, `moveLogDropped` sütunları sona eklenir. Eski dağıtım çalışmaya devam eder ama yeni sütunları yazmaz; eski satırlar analizde v1 olarak geçerli kalır.

## Yayınlama

```bash
npm run deploy
```

Sırayla `levels:check -- --difficulty`, tip kontrolü ve testler, derleme çalışır; `levels/` altındaki değişiklikler commit'lenir ve `main` dalı GitHub'a gönderilir. Yayını GitHub Pages yapar (1–2 dakika). Kod değişikliği commit'lenmemişse komut durur.

## Analiz

```bash
npm run analyze
```

Sheet'teki `events` sekmesini çeker, veri kalite kontrollerini çalıştırır, `isTest` satırlarını ayırır ve şunları yazar:

- `analysis/report.md`: önce **Veri kalitesi** (aşağıda), sonra level, sürüm ve varyant bazında tablo (medyan deneme, ilk denemede geçme, kazanırken kalan süre, orta faz payı, "az kaldı" kayıpları, ghost kullanımı, inceleme süresi, geç oranı), deneyimli / yeni oyuncu kesitleri, varyantlar yan yana, `predictedIndex` ile medyan deneme, **Varyant karşılaştırması** ve **Sürüm karşılaştırması** (istatistik blokları, aşağıda), huni ve level içi tempo. Oyuncu sayısı 10'un altındaki satırlar `*` ile işaretlenir.
- `analysis/stats.json`: karşılaştırma bloklarının sayısal hali; `analysis/checks.json`: veri kalite bulguları; `analysis/analysis.json`: grup başına metrikler ve hamle kaydı özetleri.
- `analysis/levels.csv` ve `analysis/events.csv`.
- `analysis/charts/*.svg`: medyan deneme, huni, tahmini zorluk, level başına tempo eğrisi.

Kendi test oyunlarını görmek için `npm run analyze -- --test` (yalnızca `isTest=true` satırları). Yerel bir JSON dosyasından çalıştırmak için `npm run analyze -- --source dosya.json`.

### Veri kalitesi

Raporun ilk bölümü on yedi kontrolün tablosudur: zorunlu alanlar, sabit değerler, sayısal aralıklar (süre sınırı, blok sayısı, `win` ise `blocksLeft` 0), çıkış zamanları, şema sürümü, deneme numaralarının ardışıklığı, başlangıcı olmayan bitiş, bitişi olmayan başlangıç, `session_start` olmayan oturum, yinelenen satır oranı, `levels.json` ve `levels/history` dışındaki level sürümleri, oyuncu başına tek varyant, zaman damgaları, gönderim gecikmesi, hem test hem gerçek görünen oyuncu, `dev` derlemesinden gelen gerçek satır, derleme dağılımı. Her satır durum (temiz, bilgi, uyarı, HATA), sayı ve en fazla beş örnek verir; örnek biçimi oyuncu kimliğinin ilk sekiz hanesi, level ve deneme numarası, zaman damgasıdır.

HATA satırları analizi bozar: önce Sheet'te o satırları bul ve düzelt ya da sil (çoğu zaman eski bir derlemeden gelen ya da elle girilmiş satırlardır). Uyarılar eksik ya da şüpheli veridir; bilgi satırları yalnız sayımdır.

```bash
npm run analyze -- --strict
```

`--strict` ile rapor yine yazılır ama HATA varsa komut 2 ile çıkar. CI aynı komutu `tests/fixtures/events-sample.json` üzerinde çalıştırır; o dosya gerçek veri değil, sentetik ve temiz bir örnektir.

### Varyant ve sürüm karşılaştırması

Gözlem birimi oyuncudur: ilk denemede geçme, çözüme kadar deneme, ilk kazançtaki süre ve hamle. Her blokta:

- Grup tablosu: oyuncu sayısı, ilk denemede geçme oranı ve %95 güven aralığı (Wilson), medyanlar.
- İlk denemede geçme için gruplar arası test (ki-kare; iki grup ve seyrek hücrede Fisher kesin testi), ikili farklar (Newcombe aralığı, Fisher p, Holm düzeltmesi).
- Deneme, süre ve hamle için Mann-Whitney testi: A (ilk gruptan rastgele bir oyuncunun ikinciden büyük değer alma olasılığı; 0.5 fark yok), Hodges-Lehmann farkı ve bootstrap aralığı, Holm düzeltmeli p.
- Varyantlarda atama dengesi (SRM): oyuncu sayıları eşit paylara uymuyorsa (p < 0.001) kayıt hattında kayıp vardır, karşılaştırmaya güvenme.
- Gerekli oyuncu sayısı: bugünkü oyuncu sayısıyla saptanabilir en küçük fark; 10, 15 ve 20 puanlık fark ve brief'teki hedef için grup başına gereken oyuncu.

Katmanlar: en küçük grupta 10 oyuncudan azsa yalnız betimleyici değerler yazılır (aralık ve p yok); 10–29 "ön sonuç"; 30 ve üstü tam. Varyant karşılaştırması her varyantın oynanan en yeni sürümünü alır; sürüm karşılaştırması en eski ve en yeni sürümü. Her blok sıralı bakma uyarısıyla biter: p değerine her bakış bir testtir, kararı önceden belirlenen oyuncu sayısına ulaşınca ver.

### Hamle günlüğü

Raporun "Hamle günlüğü" bölümü hamle kaydı olan denemelerden (olay şeması v2) level başına şunları verir:

- İlk dokunulan blok dağılımı ve açıcı olup olmadığı (açılışta çıkabilen bloklar `src/core` ile hesaplanır).
- Boşa hamle payı (yerinde bırakma, çıkıştan uzaklaşan hamle, daha önce durulan hücreye dönüş; yanal hamle nötr), kazanan ve kaybedenlerde ayrı.
- Hamle / en kısa çözüm ve fazla yer değiştirme (`levels/difficulty.json` varsa).
- İlk çıkışa kadar süre ve yer değiştirme sayısı.
- Takılma noktaları: kayıplarda bir bloğu bıraktıktan sonraki en uzun beklemeler (`blok@konum`, "(son)" süre bitene kadar) ve "dondu" payı.
- Blok başına deneme başına dokunuş.

Kırpılmış kayıtlar (200 giriş sınırı) yalnız sayılır, hamle dizisi metriklerine girmez.

## Zorluk raporu

```bash
npm run levels:difficulty
```

Yaklaşık yarım dakika sürer ve `levels/difficulty.md` yazar. Özet tabloda her level için tahmini zorluk indeksi (0–10), hedef ve varsa gerçek medyan deneme, en kısa çözüm, açılışta çıkabilen blok, sıra serbestliği, karar adımı, ghost zorunluluğu, süre oranı ve simüle oyuncuların geçme oranı bulunur. Level bölümlerinde özelliklerin katkıları, en kısa yol, karar adımları, kapılar, simülasyon özeti ve gerçek veri yazar.

İndeks on bir özelliğin ağırlıklı toplamıdır; ağırlıklar ilk tahmindir. Gerçek veri geldikçe (`npm run analyze` → `analysis/levels.csv`) şu komut ağırlıkları gerçek medyan denemeye uydurur ve sıra korelasyonunu basar:

```bash
npm run levels:difficulty -- --calibrate
```

Sonuç ikna ediciyse `-- --write-weights` ile kaydedilir; 30 level-sürümden az veride yalnız üç özellikli (dalgın oyuncu, yer değiştirme, açılışta çıkabilen) uyum önerilir. Tasarımcı modunda (`?design=1`) seçili level'ın indeksi ve en büyük üç katkısı görünür; level sürümü rapordan yeniyse "eski veri" uyarısı çıkar.

## Level üretici

```bash
npm run levels:generate -- --spec levels/specs/<ad>.json
```

Brief dosyasından aday level üretir, çözücü ve simülasyonla eler, en iyi adayları kartlarıyla yazar. Üretici `levels/levels.json`'a ve Sheet'e yazmaz; seçimi sen yaparsın, son söz sende.

**Brief dosyası** (`levels/specs/<ad>.json`): zorunlu alanlar `name`, `section`, `levelId`, `order`. Diğerleri bölümden dolar:

| Alan | Anlam | Varsayılan |
|---|---|---|
| `width`, `height` | Tahta boyutu (5–6 × 6–9) | 6 × 8 |
| `blocks` | Blok sayısı aralığı `[en az, en çok]`; şekiller RULES §2 paletinden (en çok 4 hücre), tam dolu tahta sığmazsa araç söyler | tam dolu: zemin/4 – zemin/2 (6x8 için `[12, 24]`); boş hücreli: `[3, 6]` |
| `colors` | Renk sayısı aralığı (1–5) | `[3, 5]` |
| `walls` | `none`; `corridor` (yatay duvar satırı, 1 hücrelik geçit); `bridge` (dikey duvar sütunu, alttaki boşluğu sıkışmış bir hayalet doldurur ve iki bölmeyi yalnız o bağlar: sayaçlı ghost için önerilen şablon) | `none` |
| `singleMax` | 1x1 blok payı üst sınırı | `0.25` |
| `emptyCells` | Boş hücre bırak (az bloklu tahta); yalnız ısınma, tanıtım ve nefeste (RULES §1) | o bölümlerde `true`, diğerlerinde `false` |
| `obstacles` | `ghost`, `counterGhost` (sayaçlı ghost; ghost sayısını aşamaz), `ice`, `shutter`, `flip` (Flip Door, RULES §14: kapılı **renk** sayısı; seçilen rengin bütün çıkışları kapı olur, en çok bloklu renk öncelikli, hayalet rengi ve Ice Door'lu renk seçilmez) aralıkları; `arrow`, `lockKey`, `fixed` motora girene kadar `[0, 0]` | ghost `[0, 1]`, diğerleri `[0, 0]` |
| `targets.repositions` | En kısa çözümdeki yer değiştirme bandı | `[0, 2]` |
| `targets.ghostRequired` | Ghost geçişi zorunlu olsun mu (`true`/`false`; yoksa serbest) | serbest |
| `targets.openersMax` | Açılışta çıkabilen üst sınırı | bölümden (tanıtım 3, normal 4, hard 3, super hard 2) |
| `targets.simNoisyPass` | Dalgın simüle oyuncunun geçme bandı | bölümden (ısınma/tanıtım/nefes 0.9–1, normal 0.7–1, hard 0.3–0.8, super hard 0.1–0.5) |
| `targets.indexBand` | Zorluk indeksi bandı | bölümden (ısınma/tanıtım/nefes 0–2.5, normal 1.5–4, hard 4–6.5, super hard 6–10) |
| `targets.timeBand` | Süre / en kısa çözüm süresi bandı; süre bunun ortasından türetilir | bölümden (1.8–8× ya da 1.8–4×) |
| `targets.lockShare` | Kilit payı bandı (sayaçlı ghost ya da Flip Door'lu adaylarda; RULES §5) | bölümden (normal ve altı 0, hard 0–0.3, super hard 0–0.6) |
| `seed`, `candidates`, `keep`, `rounds` | Tohum, aday sayısı, seçilecek sayı, mutasyon turu | 1, 300, 5, 3 |
| `maxStates`, `timeLimitMs` | Aday başına en kısa çözüm bütçesi; hard ve super hard için 1 000 000 / 10 000 önerilir | 200 000, 2 000 |

Bayraklar: `--seed`, `--count`, `--keep`, `--rounds`, `--budget`, `--time` brief'i ezer; `--jobs N` paralel işçi sayısı (varsayılan çekirdek sayısı − 1); `--out` çıktı klasörü. Aynı brief, tohum ve bütçe aynı adayları üretir: eleme durum sayısı bütçelerine bağlıdır, `timeLimitMs` yalnız 20 katı cömert bir emniyet sınırıdır (bilgisayar yükü sonucu değiştirmez).

**Çıktılar** (`levels/generated/<ad>-<tohum>`): `.json` (seçilen adaylar, Sheet'e aktarılabilir), `.summary.json` (huni sayıları), `.md` (huni tablosu ve her aday için kart), `/*.svg` (tahta resimleri). Araç `levels/levels.json`'da aynı `levelId` varsa varyant harflerini ondan sonra verir (L07 a/b/c varken d, e…) ve bunu söyler.

**Huni aşamaları**: şema geçerli → çözülebilir → en kısa çözüm bulundu (bütçe aşanlar "doğrulanamadı" olarak elenir) → kilit ve açılamayan kapı yok → bantlar (yer değiştirme, açıcı, ghost, süre oranı, indeks) → simülasyon geçme bandı → çeşitlilik (özellik uzayında birbirinden en uzak `keep` aday). Huni boş kalırsa araç hangi aşamada ve en sık hangi nedenle elendiğini söyler; brief'teki bantları gevşet, blok aralığını düşür ya da `--count` artır. Çözümsüz adaylar en kısa çözüme girmeden elenir; en kısa çözüm bütçesini aşan adaylar "doğrulanamadı" sayılır.

**Yeni bir engel fikrini aynı hatta denemek** (Sayaçlı Ghost ve Flip Door bu adımlardan geçti):

1. `RULES.md`'ye kural bölümü (tek cümlelik tanıtım cümlesiyle); `docs/karar-gunlugu.md`'ye neden.
2. `src/core` kuralı ve testi; `src/engine` aynası (`tests/engine` fuzz'ı geçmeli); engel sırayı kilitleyebiliyorsa `hasLockingElements`'e eklenir, çözücü budamaları kendiliğinden kapanır ve kilit payı ölçülür.
3. Sheet hücre kodu (`src/levels/parse.ts`, `encode.ts`, `schema.ts`, `tools/sheets/Code.gs` README satırı), oyun görseli ve tanıtım ekranı (`src/game/render.ts`, `intro.ts`, `flow.ts`), kart resmi (`src/analysis/board-svg.ts`).
4. Üretici bandı (`src/generate/spec.ts`, `place.ts`, `search.ts` mutasyonu) ve bir brief dosyası.
5. `npm run levels:generate -- --spec levels/specs/<ad>.json`; seçilen aday dosyası için `npm run levels:difficulty levels/generated/<ad>-1.json -- --json <engelli>.json --out <engelli>.md` ve `-- --strip-<engel>` ile engelsiz eşi.
6. `docs/sunum/sunum.json` `experiments` listesine ekle; `npm run report:pdf` önce/sonra panellerini, "aynı hat, iki fikir" tablosunu ve ajan ayırt etme tablosunu üretir.

**Flip Door level'larını Sheet'e almak (hazır):** `levels/drafts/flip-door.json` seçilen iki adayı (L12 a tanıtım, L13 a hard; üreticideki L13 b) niyet metniyle tutar; `levels/import.json` ondan üretildi. Sheet'te `import` sekmesine yapıştır, `importLevels` çalıştır, sonra `npm run levels:pull`, `npm run levels:check -- --difficulty`, `npm run levels:difficulty`, `npm run levels:cards`, `npm run report:pdf` ve `npm run deploy`. Deney turunda "Flip Door deneyi" düğmesi o anda görünür.

**Seçtiğin adayı Sheet'e almak:**

1. `levels/generated/<ad>-<tohum>.md` kartlarına bak, bir aday seç.
2. `npm run levels:to-sheet -- levels/generated/<ad>-<tohum>.json` → `levels/import.json`.
3. Sheet'te `import` sekmesine yapıştır, Apps Script'te `importLevels` çalıştır (README "3b" bölümü). İstemediğin adayların satırlarını ve sekmelerini sil; seçtiğinin `variant` sütununu gerekiyorsa `a` yap, Sheet'te düzelt.
4. `npm run levels:pull`, sonra `npm run levels:check -- --difficulty` ve `npm run levels:cards`.

## Level kartları

```bash
npm run levels:cards
```

Her level için bir inceleme kartı yazar: `levels/cards.md` ve `levels/cards/*.svg`. Kart şunları içerir:

- Tahta resmi (SVG; ghost yarı saydam ve kesik çizgili, Ice Door sayaçlı, Shutter örtülü). Gerçek veride hamle kaydı varsa ikinci bir resim blok başına dokunuş ısısını gösterir.
- Brief: bölüm, hedefler, niyet, not; tahta boyutu ve engel sayıları.
- Çözücü: zorluk indeksi, en kısa çözüm, açılışta çıkabilen, sıra serbestliği, ghost zorunluluğu, kapı borcu, süre oranı, simüle geçme (`levels/difficulty.json` varsa; rapor eski sürüme aitse "eski veri" notu).
- Gerçek veri: oyuncu, medyan deneme, ilk denemede geçme (`analysis/levels.csv` varsa).
- Uyarılar: anti-pattern kuralları. Uyarılar öneri değil işarettir; karar senindir.

Kural kodları: `door.unreachable` (kapı hiç açılamaz; HATA, araç 1 ile çıkar), `gate.debt` (borçlu kapı: sayaç bölgedeki bloklardan çok ama başka bölmeden açılabilir, L08 deseni; bilgi), `ghost.unpinned` (brief hayalet diyor ama level hayalet olmadan da çözülüyor; notlara "geçiş zorunlu değil" yazarsan susar), `openers.tooMany` (açılışta çıkabilen blok bölüm sınırını aşıyor: tanıtım 3, normal 4, hard 3, super hard 2), `block.decorative` (açılışta çıkabilen ve hiçbir bloğun çıkış şeridinde olmayan blok; ısınma, tanıtım ve nefeste susar), `time.budget` (süre sınırı / en kısa çözüm süresi bant dışında: ısınma, tanıtım, nefes 1.8–8×, diğerleri 1.8–4×; hamle başına 2.5 s, yeterli gerçek veri varsa oradan), `variant.diff` (aynı level'ın varyantları yalnız ghost bayrağıyla ayrılmalı), `brief.missing`, `brief.inconsistent` (hedef medyan deneme bölüm bandı dışında: normal 1–2, hard 3–4, super hard 5–6), `solver.unverified`, `order.deadEnd`, `real.offTarget` (gerçek medyan deneme bant dışında, yeterli örneklemde).

`levels/cards/zorluk-egrisi.svg` sıraya göre tahmini indeks, hedef ve gerçek medyan denemeyi bölüm bantlarıyla çizer. Referans level'lar ve sıra 16 üstü kartlara girmez. Bölüm adları Türkçe aksan ve yazım farklarına dayanıklıdır (ısınma, tanıtım, nefes, normal, hard, super hard, reference).

### Level cila döngüsü

1. Sheet'te level'ı çiz ya da düzelt, `version` artır.
2. `npm run levels:pull`.
3. `npm run levels:check -- --difficulty`: çözülebilirlik, en kısa çözüm, sıra ve kapılar. Hata varsa Sheet'e dön.
4. `npm run levels:difficulty`: indeks ve bölüm hedefiyle karşılaştır (Normal 1–2 deneme, Hard 3–4, Super Hard 5–6). Uyarılar işarettir, karar sana ait.
5. `?design=1` ile telefonda oyna.
6. `npm run deploy`; test oyuncularına link.
7. Veri gelince `npm run analyze`, ardından `npm run levels:difficulty -- --calibrate`.

## Ayar turu

1. `npm run analyze` çalıştır, `analysis/report.md` içindeki level tablosuna ve hedeflere bak.
2. Değiştireceğin level'ı Sheet'te düzenle ve `version` değerini bir artır. Artırmazsan `levels:pull` durur.
3. `docs/karar-gunlugu.md` dosyasına şablondaki alanlarla bir kayıt ekle: ne değişti, neden, beklenti, önceki sonuç.
4. `npm run levels:pull` ve `npm run deploy`. Yeni oyuncular yalnızca yeni sürümü görür; eski oyuncuların ilerlemesi level kimliğine bağlı olduğu için bozulmaz, kaldıkları yerden devam ederler.
5. Veri gelince tekrar `npm run analyze`: önce "Veri kalitesi" temiz mi bak; sonra "Sürüm karşılaştırması" bölümü eski ve yeni sürümü yan yana, güven aralığı ve p değeriyle gösterir; "Gerekli oyuncu sayısı" satırı daha kaç oyuncu gerektiğini söyler. Sonucu karar günlüğüne işle.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusunu açar |
| `npm test` | Birim testlerini çalıştırır |
| `npm run typecheck` | TypeScript tip kontrolü |
| `npm run check` | Tip kontrolü ve testler birlikte |
| `npm run build` | `dist/` altına yayın derlemesi |
| `npm run preview` | Derlenmiş sürümü yerelde açar |
| `npm run levels:pull` | Sheet'ten level'ları çeker, `levels/levels.json` yazar |
| `npm run deploy` | Kontrol, derleme, levels commit'i ve push; GitHub Pages yayınlar |
| `npm run analyze` | Olayları çeker, veri kalite kontrollerini çalıştırır, `analysis/` altına rapor, `stats.json`, `checks.json`, CSV ve grafik yazar. `-- --strict` ile veri kalitesinde HATA varsa 2 ile çıkar; `-- --source dosya.json` yerel dosyadan okur |
| `npm run levels:to-sheet -- dosya.json` | Level dosyasını Sheet içe aktarma JSON'una çevirir (`levels/import.json`) |
| `npm run levels:check` | `levels/levels.json` içindeki level'ları doğrular, çözer ve `levels/report.md` yazar. Hatalı ya da çözülemeyen level varsa durur. Başka bir dosya için: `npm run levels:check -- dosya.json` |
| `npm run levels:difficulty` | Zorluk raporu: her level için en kısa çözüm, sıra grafiği, kapılar, simüle oyuncular, 12 özellik ve 0–10 zorluk indeksi. `levels/difficulty.md`, `levels/difficulty.json` ve `levels/charts/` yazar. Seçenekler: `-- --sim-runs 50` hızlı tur, `-- --no-sim`, `-- --calibrate` (gerçek medyan denemeyle ağırlık uyumu), `-- --write-weights` (uyarlanan ağırlıkları `levels/difficulty.weights.json`'a yazar; sonraki koşular onu kullanır); `-- --strip-counter` sayaçlı ghost'ların sayacını silip aynı raporu `levels/difficulty-sayacsiz.*` ve `levels/charts-sayacsiz/` olarak yazar (önce/sonra karşılaştırması); `-- --strip-flip` aynı şeyi Flip Door'lar için yapar (`levels/difficulty-flipsiz.*`, `levels/charts-flipsiz/`) |
| `npm run levels:generate -- --spec levels/specs/<ad>.json` | Brief'ten aday level üretir, çözücü ve simülasyonla eler; `levels/generated/` altına seçilen adaylar, huni özeti, kartlı Markdown ve SVG yazar. Sheet'e yazmaz |
| `npm run levels:cards` | Level inceleme kartları: `levels/cards.md`, `levels/cards/*.svg`, zorluk eğrisi. Kapı açılamıyorsa 1 ile çıkar |
| `npm run levels:check -- --difficulty` | Ek olarak en kısa çözümü (A*) bulur: hamle ve yer değiştirme sayısı, karar adımları, zorunlu hamle payı, en az ghost geçişi. Çıkış sırası grafiğini tarar: kaç farklı sıra mümkün, hangi blok hangisinden önce çıkmak zorunda, her bloğun en erken çıkışı. Kapıları (Ice Door, Shutter) bölge, arz ve borç olarak çözümler. Rapora "En kısa", "Karar adımı", "Sıra serbestliği" ve "Ölü uç" sütunları eklenir |
| `npm run bench:engine` | Hızlı motorla her level'da düz arama yapar, saniyede işlenen durum sayısını yazar ve core ile hamle eşitliğini doğrular. `-- --core` ile core hızını da ölçer |


## Klasörler

```
src/core/      Kural motoru. Saf TypeScript, DOM yok. Kuralların tek tanımı.
src/engine/    Hızlı kural aynası (typed array). Yalnız analiz araçları; oyun kullanmaz.
src/sim/       Ölçüm amaçlı simüle oyuncular, zaman modeli, tohumlu üreteç. Oyuna girmez.
src/solver/    Açgözlü çözücü, en kısa çözüm (A*), çıkış sırası grafiği, kapı yapısı.
src/difficulty/ Metrikler, özellikler, zorluk indeksi, kalibrasyon, zorluk raporu.
src/analysis/  Olay analizi: metrikler, veri kalite kontrolleri, istatistik, karşılaştırma, hamle kaydı, tahta SVG, rapor, grafikler.
src/levels/    Level şeması, Sheet ayrıştırma, bölüm sözlüğü, anti-pattern kuralları, kartlar.
src/generate/  Level üreticisi: brief, döşeme, yerleşim, ölçüm hunisi, arama, paralel işçi, çıktı.
src/game/      Arayüz, giriş, süre, çizim.
tests/         Birim testleri. tests/fixtures/ altında test level'ları.
levels/        levels.json, raporlar, kartlar; levels/specs/ brief dosyaları, levels/generated/ üretici çıktıları.
tools/         2. aşamadan itibaren araçlar ve Apps Script.
```

## Not

`levels/levels.json` yoksa oyun `tests/fixtures/phase1-ice-door.json` test level'ını açar. 3. aşamaya kadar normal mod yalnızca ilk level'ı oynatır.
