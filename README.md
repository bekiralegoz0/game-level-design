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

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusunu açar |
| `npm test` | Birim testlerini çalıştırır |
| `npm run typecheck` | TypeScript tip kontrolü |
| `npm run check` | Tip kontrolü ve testler birlikte |
| `npm run build` | `dist/` altına yayın derlemesi |
| `npm run preview` | Derlenmiş sürümü yerelde açar |
| `npm run levels:check` | `levels/levels.json` içindeki level'ları doğrular, çözer ve `levels/report.md` yazar. Hatalı ya da çözülemeyen level varsa durur. Başka bir dosya için: `npm run levels:check -- dosya.json` |

2. aşamada eklenecek: `npm run levels:pull`. 3. aşamada: `npm run deploy`. 4. aşamada: `npm run analyze`.

## Klasörler

```
src/core/      Kural motoru. Saf TypeScript, DOM yok.
src/game/      Arayüz, giriş, süre, çizim.
tests/         Birim testleri. tests/fixtures/ altında test level'ları.
levels/        2. aşamadan itibaren levels.json ve rapor.
tools/         2. aşamadan itibaren araçlar ve Apps Script.
```

## 1. aşama notu

Oyun şimdilik `tests/fixtures/phase1-ice-door.json` dosyasındaki tek test level'ını açar. 2. aşamada level'lar Google Sheet'ten gelecek.
