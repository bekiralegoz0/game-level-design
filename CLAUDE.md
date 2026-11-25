# Level tasarım prototipi

Telefonda linkle açılan, 16 level'lık bir blok kaydırma bulmacası ve level'ları ölçmek için araçlar. Paket üç engel içerir: Ice Door, Shutter ve yeni engel Ghost Block. Proje sahibi level tasarımcısıdır. Kod yazmaz, komut çalıştırabilir.

## Kaynaklar

- Oyun kuralları: @RULES.md. Tek doğru kaynak budur. Belirsiz bir nokta varsa varsayma, sor.
- Aşamalar ve bitti ölçütleri: `PLAN.md`. Her aşamaya başlamadan önce ilgili bölümü oku.

## Değişmez kurallar

1. Tek kural motoru. `src/core` saf TypeScript'tir, DOM, saat ya da rastgelelik içermez; kuralların tek tanımı budur ve oyun yalnızca bunu kullanır. `src/engine` aynı kuralların yalnız analiz araçları (çözücü, sıra taraması, simülasyon) için yazılmış hızlı aynasıdır: kural değişikliği önce `src/core`'a girer, `tests/engine` kırılmadan `src/engine` değiştirilmez. Oyun `src/engine`'i kullanmaz.
2. Level'lar veridir. Kodda level tanımı olmaz. Kaynak Google Sheet, çıktı `levels/levels.json`.
3. Level tasarımı proje sahibine aittir. Level yerleşimi üretme, değiştirme ya da iyileştirme. Yalnızca `tests/fixtures` altında, test amaçlı birkaç küçük level yazabilirsin.
4. Her olay kaydı `levelId`, `levelVersion` ve `variant` taşır.
5. Önce mobil. Dikey ekran, Pointer Events, oyun alanında `touch-action: none`. Tarayıcının hazır sürükle-bırak özelliğini kullanma.
6. Kişisel veri yok. Yalnızca tarayıcıda üretilen rastgele bir kimlik.
7. Görseller sade ve özgündür. Block Out'un ya da başka bir oyunun logosunu, dokularını, desenlerini ve ekran düzenini taklit etme.
8. Kapsam dışı: booster, can, mağaza, reklam, ses, hesap, level üretici, oyunun içinde bot, `RULES.md`'de olmayan engeller. `src/sim` altındaki ölçüm amaçlı simüle oyuncular ve `tests/helpers.ts` içindeki küçük rastgele test tahtaları kapsam içindedir: ikisi de level üretmez, `levels/` altına yazmaz, oyuna girmez; yalnız analiz araçlarında çalışır.

## Çalışma şekli

- Aşama sırasını izle. Bitti ölçütleri sağlanınca dur, kısa bir özet ve proje sahibinin telefonda deneyeceği adımları yaz, onay bekle.
- Her değişiklikten sonra testleri ve tip kontrolünü çalıştır.
- Proje sahibinin çalıştıracağı her komutu `README.md`'de adım adım anlat: kurulum, yerelde çalıştırma, level'ları güncelleme, doğrulama, analiz, yayın.
- Proje sahibinin kendi hesabında yapması gereken işleri (Sheet oluşturma, Apps Script dağıtımı, barındırma hesabı) sen yapma. Adımları yaz ve bekle.
- Küçük ve açıklayıcı commit'ler at.
- Yeni bir bağımlılık eklemeden önce nedenini söyle. Az bağımlılık tercih edilir.
- Proje sahibiyle Türkçe konuş. Kod ve alan adları İngilizce kalsın.

## Komutlar

- `npm run dev`: geliştirme sunucusu
- `npm test`: birim testleri
- `npm run typecheck`: tip kontrolü
- `npm run check`: tip kontrolü ve testler
- `npm run build`: yayın derlemesi
- `npm run levels:check`: level doğrulama, çözücü ve rapor; `-- --difficulty` ile en kısa çözüm ve karar adımları
- `npm run bench:engine`: hızlı motorun hızını ölçer, core ile hamle eşitliğini doğrular
- `npm run levels:difficulty`: zorluk indeksi raporu (`levels/difficulty.md`, `.json`, grafikler); `-- --calibrate` gerçek veriyle ağırlık uyarlar
- `npm run levels:cards`: level inceleme kartları (`levels/cards.md`, SVG'ler, zorluk eğrisi, anti-pattern uyarıları)
- `npm run levels:pull`: Sheet'ten level'ları çeker
- `npm run levels:to-sheet -- dosya.json`: level dosyasını Sheet içe aktarma JSON'una çevirir
- `npm run deploy`: kontrol, derleme, push; Netlify yayınlar
- `npm run analyze`: olay analizi, veri kalite kontrolleri, istatistik, rapor ve grafikler; `-- --strict` hata varsa 2 ile çıkar
