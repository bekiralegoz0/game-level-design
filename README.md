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

## Yayın (GitHub Pages)

Yayın GitHub Actions ile otomatik yapılır: `main` dalına her push, testleri çalıştırır, derler ve GitHub Pages'e yükler. Tek seferlik kurulum:

1. GitHub'da boş bir repo aç (README ekleme). Ücretsiz hesapta Pages için repo herkese açık (public) olmalı.
2. Commit kimliğini GitHub hesabındaki e-posta ile eşle:

```bash
git config user.name "Adın Soyadın"
```

```bash
git config user.email "github-hesabindaki@eposta"
```

3. Uzak depoyu ekle ve gönder (`KULLANICI` ve `REPO` yerine kendi değerlerini yaz):

```bash
git remote add origin https://github.com/KULLANICI/REPO.git
```

```bash
git push -u origin main
```

4. GitHub'da repo sayfasında **Settings → Pages → Build and deployment → Source** alanını **GitHub Actions** yap.
5. **Actions** sekmesinde "Yayın (GitHub Pages)" iş akışının bitmesini bekle (1–2 dakika). Link: `https://KULLANICI.github.io/REPO/`

Sonraki her yayın için yalnızca push yeterlidir:

```bash
git push
```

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

Kodu sonradan değiştirirsen **Dağıt → Dağıtımları yönet → kalem simgesi → Sürüm: Yeni sürüm → Dağıt** ile güncelle. URL değişmez.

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
| `#r>` | iç duvarda çıkış: `#` + renk (+ Ice Door sayısı) + yön oku (`^` `v` `<` `>`, bloğun gidiş yönü) |
| `S2` | Shutter: hücreye ikinci kelime olarak, örn. `g3 S2`. Aynı kodlu hücreler bölgeyi oluşturur, dikdörtgen olmalı. Aynı sayılı iki örtü: `S2a`, `S2b` |

### 4. Tasarımcı modunda dene

Oyunu `?design=1` ile aç (yerelde `http://localhost:5173/?design=1`, yayında `.../?design=1`). Sayfa level'ları doğrudan Sheet'ten okur, üstte level seçici ve brief alanları, altında çözücü sonucu görünür. Hatalı çizim varsa hücre adresiyle listelenir (örn. `L07b!C4: 'x9' bilinmeyen kod`). Sheet'i değiştirdikten sonra **Yenile**'ye bas. Bu modda olay kaydı yapılmaz.

### 5. Level'ları projeye çek

```bash
npm run levels:pull
```

Sheet'i okur, doğrular ve `levels/levels.json` dosyasını yazar. Yayındaki (`live`) bir level'ın yerleşimi değişmiş ama `version` artmamışsa durur ve hangi level olduğunu söyler. Yayınlanan her sürümün kopyası `levels/history/` altına yazılır.

```bash
npm run levels:check
```

`levels/levels.json` içindeki her level'ı çözer ve `levels/report.md` raporunu yazar. Çözülemeyen ya da hatalı level varsa durur.

## Oyun akışı ve olay kaydı

- Normal mod (`/`): açılışta tek cümle ve "Block Out ya da benzeri bir oyun oynadınız mı?" sorusu, sonra level'lar `order` sırasıyla. Kaybedince aynı level yeniden başlar; 5 başarısız denemeden sonra "Geç" düğmesi çıkar. Her engel ilk göründüğü level'ın başında tanıtım ekranıyla sunulur. İlerleme tarayıcıda saklanır.
- Sheet'te `status` değeri `live` olan level varsa yalnızca onlar oynatılır; hiç `live` yoksa tüm level'lar (geliştirme için).
- 7. level gibi birden fazla varyantı olan sıralarda oyuncu kimliğinden deterministik bir varyant seçilir; aynı oyuncu hep aynı varyantı görür.
- Her deneme Sheet'in `events` sekmesine bir satır olarak gider (`level_start`, `level_end`, `session_start`). Gönderim başarısız olursa kuyruk tarayıcıda saklanır ve yeniden denenir. Sayfa kapanırken açık deneme `quit` olarak gönderilir.
- `?test=1`: olaylar `isTest=true` ile yazılır, ekranın köşesinde TEST yazar. Kendi denemelerin için bunu kullan.
- `?design=1`: tasarımcı modu, olay kaydı yapmaz.
- Olaydaki `build` alanı yayın kimliğidir (git commit + tarih); hangi sürümde oynandığını gösterir.

## Yayınlama

```bash
npm run deploy
```

Sırayla `levels:check`, tip kontrolü ve testler, derleme çalışır; `levels/` altındaki değişiklikler commit'lenir ve `main` dalı GitHub'a gönderilir. Yayını GitHub Actions yapar (1–2 dakika). Kod değişikliği commit'lenmemişse komut durur.

## Analiz

```bash
npm run analyze
```

Sheet'teki `events` sekmesini çeker, `isTest` satırlarını ayırır ve şunları yazar:

- `analysis/report.md`: level, sürüm ve varyant bazında tablo (medyan deneme, ilk denemede geçme, kazanırken kalan süre, orta faz payı, "az kaldı" kayıpları, ghost kullanımı, inceleme süresi, geç oranı), deneyimli / yeni oyuncu kesitleri, varyantlar yan yana, `predictedIndex` ile medyan deneme, huni ve level içi tempo. Oyuncu sayısı 10'un altındaki satırlar `*` ile işaretlenir.
- `analysis/levels.csv` ve `analysis/events.csv`.
- `analysis/charts/*.svg`: medyan deneme, huni, tahmini zorluk, level başına tempo eğrisi.

Kendi test oyunlarını görmek için `npm run analyze -- --test` (yalnızca `isTest=true` satırları). Yerel bir JSON dosyasından çalıştırmak için `npm run analyze -- --source dosya.json`.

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
| `npm run deploy` | Kontrol, derleme, levels commit'i ve push; GitHub Actions yayınlar |
| `npm run analyze` | Olayları çeker, `analysis/` altına rapor, CSV ve grafik yazar |
| `npm run levels:check` | `levels/levels.json` içindeki level'ları doğrular, çözer ve `levels/report.md` yazar. Hatalı ya da çözülemeyen level varsa durur. Başka bir dosya için: `npm run levels:check -- dosya.json` |


## Klasörler

```
src/core/      Kural motoru. Saf TypeScript, DOM yok.
src/game/      Arayüz, giriş, süre, çizim.
tests/         Birim testleri. tests/fixtures/ altında test level'ları.
levels/        2. aşamadan itibaren levels.json ve rapor.
tools/         2. aşamadan itibaren araçlar ve Apps Script.
```

## Not

`levels/levels.json` yoksa oyun `tests/fixtures/phase1-ice-door.json` test level'ını açar. 3. aşamaya kadar normal mod yalnızca ilk level'ı oynatır.
