# PLAN.md: Ghost Block lansman paketi

Bu dosya Claude Code'un izleyeceği yapım planıdır. Oyun kuralları `RULES.md` dosyasındadır ve tek doğru kaynaktır. Kalıcı çalışma kuralları `CLAUDE.md` dosyasındadır.

## 1. Hedef

Telefonda tek linkle açılan, 16 level'lık bir blok kaydırma bulmacası ve level'ları ölçmek için gereken araçlar. Paket, yeni bir engelin (Ghost Block) tanıtılmasını ve mevcut iki engelle (Ice Door, Shutter) birlikte kullanılmasını gösterir.

Projenin amacı oyunun kendisi değil, level tasarımı ve zorluk ayarı sürecini gerçek oyuncu verisiyle yürütebilmek. Proje sahibi level'ları tasarlar ve ayar kararlarını verir. Kod yazmaz, komut çalıştırabilir.

## 2. Paket yapısı

| Sıra | Bölüm | İçerik |
|---|---|---|
| 1–4 | Isınma | Temel hareket, tam dolu tahta, Ice Door tanıtımı, Ice Door alıştırması |
| 5 | Tanıtım | Ghost Block |
| 6 | Tırmanış | Ghost ve Ice Door, normal |
| 7 | Konum testi | Üç varyant: ghost koridorda, ghost köşede, ghost yok |
| 8 | Zirve | Hard: Ghost ve Ice Door, iki bölme |
| 9 | Nefes ve tanıtım | Shutter, boşaltılmış tahtada |
| 10–11 | İç içe | Shutter altında Ghost, iki Ghost |
| 12 | Zirve | Super Hard: Ghost, Shutter ve Ice Door iç içe |
| 13 | Nefes | Kolay, bol süreli |
| 14–15 | İç içe | Shutter altında bloklar ve Ghost, Hard |
| 16 | Final | Üç engel birlikte, Super Hard |

Level içeriğini proje sahibi tasarlar. Bu tablo yalnızca sıra ve varyant yapısını bildirir.

## 3. Takvim

| Gün | Aşama | Çıktı |
|---|---|---|
| 1–3 | 1. Çekirdek ve tek level | Telefonda oynanabilen bir level, Ice Door dahil |
| 3–5 | 2. Level hattı ve engeller | Tablodan level okuma, çözücü, tasarımcı modu, Ghost ve Shutter |
| 5–7 | 3. Akış, kayıt, yayın | Sürüm 1 yayında |
| 8–10 | 4. Analiz | Tek komutla rapor ve grafikler |
| 10–12 | 5. Ayar turu | Sürüm 2 yayında, önce ve sonra karşılaştırması |

Her aşamanın sonunda dur, özet yaz ve proje sahibinin onayını bekle.

## 4. Teknoloji

- TypeScript, Vite, Vitest. Arayüz için framework yok.
- Çizim için Canvas 2D ya da DOM. Birini seç ve gerekçesini bir cümleyle yaz.
- Statik barındırma. GitHub Pages ya da Netlify, hangisi olacağını proje sahibine sor.
- Veri: tek bir Google Sheet ve ona bağlı tek bir Apps Script web uygulaması. `doGet` level'ları JSON olarak verir, `doPost` olay satırı ekler.

## 5. Repo yapısı

```
src/core/      Kural motoru. Saf TypeScript, DOM yok. Engeller ayrı modüller.
src/game/      Arayüz, giriş, akış, olay gönderimi.
tools/         levels:pull, levels:check (çözücü), analyze, Apps Script kodu.
levels/        levels.json, report.md, history/ (yayınlanan her sürümün kopyası).
analysis/      Rapor, CSV ve grafik çıktıları.
docs/          karar-gunlugu.md
tests/         Birim testleri ve fixtures/ (yalnızca test amaçlı küçük level'lar).
```

## 6. Veri modelleri

Taslaktır. Kesin alanları `RULES.md`'ye göre belirle ve proje sahibine onaylat.

**Level:** `levelId`, `order`, `variant`, `version`, `status` (draft ya da live), ızgara boyutu, duvarlar, bloklar (kimlik, renk, hücreler, ghost mu), çıkışlar (kenar, konum, genişlik, renk, Ice Door sayacı), Shutter'lar (bölge, sayaç), `timeLimitSec`.

**Brief (level ile aynı satırda):** `section` (ısınma, tanıtım, normal, hard, superHard, nefes), `targetMedianAttempts`, `targetFirstTryPass`, `predictedIndex` (proje sahibinin zorluk indeksi), `intent` (tek cümle), `notes`.

**Olay:** `ts`, `playerId`, `sessionId`, `build`, `isTest`, `experienced`, `event` (session_start, level_start, level_end), `levelId`, `levelVersion`, `variant`, `order`, `attemptNo`, `result` (win, fail_time, skip, quit, restart), `preTouchMs` (level açıldıktan ilk dokunuşa kadar geçen süre), `durationMs`, `moves`, `timeLeftMs`, `blocksLeft`, `exitTimesMs` (her çıkışın zamanı), `lastGateOpenMs` (son Ice Door ya da Shutter'ın açılma zamanı), `ghostPasses` (ghost içinden geçiş sayısı), `device`, `schemaVersion` (olay şeması sürümü, eksikse 1), `moveLog` (hamle kaydı: her bırakma ve çıkış için zaman, blok, tür, başlangıç ve bitiş konumu, ghost geçişi, çıkış kimliği; deneme başına en çok 200 giriş, aşınca en eski düşer), `moveLogDropped` (düşen giriş sayısı). Tam alan listesi ve sürüm günlüğü: `docs/olay-semasi.md`.

## 7. Google Sheet düzeni

- `index` sekmesi: her level ve varyant için bir satır. Level ve brief alanları burada.
- `L01` … `L16` sekmeleri: ızgara hücre hücre çizilir. Hücre kodları sözlüğünü `RULES.md`'ye göre öner ve onaylat.
- 7. level için üç varyant sekmesi: `L07a`, `L07b`, `L07c`.
- `events` sekmesi: olay satırları.

## 8. Aşamalar

### Aşama 1: çekirdek ve oynanabilir tek level (gün 1–3)

İşler:

1. Kod yazmadan önce `RULES.md`'yi oku. Etiketi kalmış ya da belirsiz maddeleri soru listesi olarak çıkar ve cevapları al.
2. Proje iskeletini kur. `README.md`'ye kurulum ve çalıştırma adımlarını yaz.
3. Kural motoru: tahta durumu, hareket ve çarpışma, çıkış kuralı, kazanma ve kaybetme, Ice Door.
4. `RULES.md`'deki her kural maddesi için en az bir birim testi.
5. Arayüz: tek level, sürükleme, süre göstergesi, kazanma ve kaybetme ekranı, yeniden başlat.
6. Telefonda denemek için geçici bir yayın linki.

Hareket modeli: blok parmağı iki eksende de izler ve tek sürüklemede köşe dönebilir. Eksene kilitli kaydırma yoktur. Blok yalnızca boş hücrelerden geçer, bırakılınca en yakın geçerli hücreye oturur. Çıkmak için oyuncunun bloğu çıkışa doğru dışarı itmesi gerekir ve başlayan çıkış tamamlanır. Süre ilk dokunuşla başlar.

Sürükleme şartları: Pointer Events ve pointer capture, oyun alanında `touch-action: none`, hızlı sürüklemede başka bloğun içinden geçmeme, ikinci parmağı yok sayma, dikey ekran, tahta ekran kenarlarına yapışmaz.

Bitti ölçütleri:

- Testler ve tip kontrolü geçiyor.
- iPhone Safari ve Android Chrome'da sayfa kaymadan sürükleme çalışıyor.
- Ice Door içeren bir test level'ı baştan sona oynanıp bitirilebiliyor.

### Aşama 2: level hattı ve engeller (gün 3–5)

İşler, bu sırayla:

1. Ghost Block modülü ve testleri. Geçiş kuralının her maddesi için ayrı test.
2. Sheet şablonu ve Apps Script kodu (`tools/sheets/Code.gs`). Dağıtım adımlarını `README.md`'ye tek tek yaz, çünkü dağıtımı proje sahibi kendi hesabında yapacak.
3. `npm run levels:pull`: Sheet'ten `levels/levels.json` üretir. Yayındaki bir level'ın yerleşimi değişmiş ama `version` artmamışsa uyarır ve durur. Yayınlanan her sürümün kopyasını `levels/history/` altına yazar.
4. `npm run levels:check`: şema doğrulaması ve çözücü. Çözücü kural motorunu kullanır. Bir blok, boş hücrelerden geçerek ulaşabildiği her konuma tek hamlede gidebilir. Çözücü önce çıkış hamlelerini dener, durum sayısı ve süre sınırı vardır. Her level için şunları `levels/report.md`'ye yazar: çözülebilir mi, açılışta çıkabilen blok sayısı, bulunan çözüm boyunca her adımda çıkabilen blok sayısı (level içi seçenek eğrisi), ghost zorunlu mu (ghost katı blok sayıldığında da çözülüyor mu). Çözülemeyen level build'i durdurur.
5. Tasarımcı modu (`?design=1`): level'ları canlı olarak Sheet'ten okur, level seçici ve brief alanlarını gösterir, çözücü sonucunu ekrana yazar, olay kaydı yapmaz.
6. Shutter modülü ve testleri.

Bitti ölçütleri:

- Proje sahibi Sheet'te bir level çizip bir dakika içinde telefonda tasarımcı modunda oynayabiliyor.
- Hatalı çizilmiş bir level, hangi hücrede ne sorun olduğunu söyleyen bir hata veriyor.
- `levels:check` raporu tüm level'lar için üretiliyor.

### Aşama 3: akış, kayıt, yayın (gün 5–7)

İşler:

1. Akış: 1'den 16'ya sıralı, kaybedince aynı level yeniden başlar, 5 başarısız denemeden sonra "geç" seçeneği çıkar, ilerleme tarayıcıda saklanır.
2. Açılış ekranı: oyunun ne olduğunu ve sonuçların anonim kaydedildiğini söyleyen tek cümle, ardından tek soru: "Block Out ya da benzeri bir oyun oynadınız mı?" Cevap `experienced` alanına yazılır.
3. Yeni engel tanıtım ekranı: Ice Door, Ghost ve Shutter'ın ilk göründüğü level'ın başında açılır. Kararmış arka plan, engelin adı, engelin resmi, `RULES.md`'deki tek cümlelik kural ve kapatma düğmesi. Süre bu ekranda işlemez.
4. 7. level varyantı: oyuncu kimliğinden deterministik ve eşit dağılımlı atama. Oyuncu hep aynı varyantı görür.
5. Olay kaydı: bölüm 6'daki alanlarla. Gönderim başarısız olursa kuyruğa alınır ve yeniden denenir. Sayfa kapanırken `quit` olayı en iyi çabayla gönderilir.
6. `?test=1`: olaylar `isTest=true` olarak yazılır.
7. `npm run deploy`: tek komutla yayın. Yayından önce `levels:check` çalışır.

Bitti ölçütleri:

- 16 level baştan sona oynanabiliyor.
- Her deneme `events` sekmesinde bir satır olarak görünüyor.
- İki cihazdan aynı anda oynandığında satır kaybı olmuyor.

### Aşama 4: analiz (gün 8–10)

İşler:

1. `npm run analyze`: olayları çeker, `isTest` satırlarını ayırır, level, sürüm ve varyant bazında tablo üretir.
2. Metrikler ve tanımları:
   - Medyan deneme: oyuncu başına, level'ı geçene ya da "geç" diyene kadarki deneme sayısının medyanı. Hedefle karşılaştırılır.
   - İlk denemede geçme oranı: ilk denemesi `win` olan oyuncular / level'a başlayan oyuncular.
   - Kazanırken kalan süre: 10. yüzdelik ve medyan.
   - Orta faz payı: `lastGateOpenMs` / level süresi.
   - "Az kaldı" kayıpları: `blocksLeft` 2 ya da daha az olan `fail_time` denemelerinin tüm kayıplara oranı.
   - Ghost kullanımı: en az bir ghost geçişi olan denemelerin oranı.
   - Level içi tempo eğrisi: `exitTimesMs` alanından, çıkış sırasına göre çıkışlar arası medyan süre. Uzun aralık düşünme anını, kısa aralık akışı gösterir. Level başına bir grafik.
   - İlk dokunuştan önceki inceleme süresi: `preTouchMs` medyanı. Süre işlemediği için oyuncunun tahtayı ne kadar düşündüğünü gösterir.
   - "Geç" oranı ve level'a ulaşan oyuncu sayısı (huni).
3. Kesitler: deneyimli ve yeni oyuncular ayrı ayrı; 7. level'ın üç varyantı yan yana; `predictedIndex` ile medyan deneme ilişkisi.
4. Çıktılar: `analysis/report.md`, CSV ve grafikler.
5. Oyuncu sayısı 10'un altındaysa satırı "küçük örneklem" olarak işaretle.

Bitti ölçütü: tek komutla rapor ve grafikler üretiliyor.

### Aşama 5: ayar turu desteği (gün 10–12)

İşler:

1. Sürüm karşılaştırması: aynı level'ın sürümleri yan yana (oyuncu sayısı, medyan deneme, geçme oranı, "az kaldı" kayıpları).
2. Yeni oyuncular yalnızca güncel sürümü görür. Eski oyuncuların ilerlemesi bozulmaz.
3. `docs/karar-gunlugu.md` şablonu: level, eski ve yeni sürüm, ne değişti, neden, önceki ve sonraki sonuç.

Bitti ölçütü: sürüm 2 yayında ve rapor sürüm karşılaştırmasını üretiyor.

## 9. Zaman yetmezse

Şu sırayla çıkar:

1. 14–16. level'lar. Paket 13 level'da biter. Shutter 9. level'da tanıtıldığı için modül artık çıkarılamaz.
2. `predictedIndex` grafiği.
3. Tasarımcı modundaki çözücü göstergesi.

Asla çıkarma: dokunmatik kontrol kalitesi, Ghost Block, olay kaydı, olaylardaki sürüm alanı.

## 10. Bilinen pürüzler

- Tarayıcıdan Apps Script'e gönderimde ön kontrol isteği sorun çıkarabilir. Basit içerik türüyle gönderimi dene ve çalıştığını doğrula.
- Eşzamanlı satır ekleme için Apps Script tarafında kilit kullan.
- Çözücüde durum sayısı hızla büyüyebilir. Sınır ve zaman aşımı koy, aşılırsa "doğrulanamadı" de.
- Ghost geçişinde sürükleme hissi: blok ghost'un üstündeyken görsel olarak üst üste binebilir, ama bırakıldığında geçerli bir hücreye oturmalıdır.
- WhatsApp ve LinkedIn gibi uygulama içi tarayıcılar farklı davranabilir.

## 11. Kapsam dışı

Booster, can sistemi, mağaza, reklam, ses, hesap ve giriş, otomatik oynayan bot, RULES.md'de olmayan engeller (üretici ve planlanan engeller için 6. tur).

## 6. tur: üretici ve yeni engeller

Tasarım dokümanı `docs/superpowers/specs/2026-11-26-ghost-uretici-pdf-design.md`: level üreticisi, sayaçlı Ghost, Arrow Block, Lock & Key, Sabit blok ve sunum PDF'i. Uygulama planları `docs/superpowers/plans/` altındadır; her plan kendi bitti ölçütleriyle gelir.
