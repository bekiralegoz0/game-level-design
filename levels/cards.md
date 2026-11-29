# Level kartları

Üretim: 2026-11-29T22:56:21.890Z. 15 kart; referans level'lar ve sıra 16 üstü dışarıda.

Uyarılar öneri değil işarettir; tasarım kararı proje sahibinindir. HATA = kapı açılamıyor ya da çözücü hata işaretli (araç 1 ile çıkar). Zorluk metrikleri `levels/difficulty.json`, gerçek veri `analysis/levels.csv`, dokunuş ısısı `analysis/analysis.json` kaynaklıdır.

![Zorluk eğrisi](cards/zorluk-egrisi.svg)

| Sıra | Level | Bölüm | İndeks | Hedef deneme | Gerçek deneme | En kısa | Açıcı | Uyarı |
|---|---|---|---|---|---|---|---|---|
| 1 | L01 a v1 | Isınma | 0.9 | 1 | 1 * | 3 | 3 | temiz |
| 2 | L02 a v1 | Isınma | 1.0 | 1 | – * | 11 | 5 | temiz |
| 3 | L03 a v1 | Isınma | 1.4 | 1 | – | 4 | 3 | temiz |
| 4 | L04 a v1 | Isınma | 1.5 | 1 | – | 11 | 3 | temiz |
| 5 | L05 a v1 | Tanıtım | 2.6 | 1 | – | 4 | 2 | temiz |
| 6 | L06 a v1 | Normal | 3.6 | 2 | – | 11 | 1 | 1 uyarı |
| 7 | L07 a v1 | Normal | 1.7 | – | – | 16 | 4 | 1 uyarı |
| 7 | L07 b v1 | Normal | 2.3 | – | – | 17 (+1) | 5 | 2 uyarı |
| 7 | L07 c v1 | Normal | 2.5 | – | – | 17 (+1) | 4 | temiz |
| 8 | L08 a v1 | Tanıtım | 2.8 | 1 | – | 7 | 2 | temiz |
| 9 | L09 a v1 | Nefes | 1.6 | 1 | – | 4 | 2 | temiz |
| 10 | L10 a v1 | Normal | 2.0 | 2 | – | 8 | 5 | 1 uyarı |
| 11 | L11 a v1 | Hard | 5.8 | 3 | – | 14 (+2) | 3 | temiz |
| 12 | L12 a v1 | Tanıtım | 1.8 | 1 | – | 8 | 2 | temiz |
| 13 | L13 a v1 | Hard | 6.3 | 3 | – | 16 (+3) | 1 | temiz |

`*` küçük örneklem (10 oyuncudan az).

## 1. L01 a v1 — Isınma (draft)

![L01 a](cards/L01-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme 95%.
- Niyet: Sürüklemeyi, köşe dönmeyi ve bloğu kendi rengindeki çıkışa itmeyi öğretir.
- 5×6, 3 blok (0 ghost), 3 çıkış (0 Ice Door, 0 Flip Door), 0 Shutter, süre 60 s.

**Çözücü**

- Zorluk indeksi 0.9 / 10.
- En kısa çözüm 3 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 33%.
- Açılışta çıkabilen 3; sıra serbestliği 100% (6 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 0, borç 0, açılamayan 0.
- Süre oranı 17.4× (tahmini en kısa 3 s). Simüle geçme: dalgın 100%, rastgele 14%.

**Gerçek veri**

- 2 oyuncu, 2 deneme (yalnızca betimleyici). Medyan deneme 1, ilk denemede geçme 50%.

**Uyarılar**

Temiz.

## 2. L02 a v1 — Isınma (draft)

![L02 a](cards/L02-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme 90%.
- Niyet: Tam dolu tahtada sıra fikrini öğretir: önce çıkışa komşu bloklar, sonra arkadakiler.
- 5×6, 11 blok (0 ghost), 5 çıkış (0 Ice Door, 0 Flip Door), 0 Shutter, süre 90 s.

**Çözücü**

- Zorluk indeksi 1.0 / 10.
- En kısa çözüm 11 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 9%.
- Açılışta çıkabilen 5; sıra serbestliği 79% (934764 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 0, borç 0, açılamayan 0.
- Süre oranı 4.6× (tahmini en kısa 19 s). Simüle geçme: dalgın 100%, rastgele 1%.

**Gerçek veri**

- 1 oyuncu, 0 deneme (yalnızca betimleyici). Medyan deneme –, ilk denemede geçme 0%.

**Uyarılar**

Temiz.

## 3. L03 a v1 — Isınma (draft)

![L03 a](cards/L03-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme 90%.
- Niyet: Ice Door tanıtımı: boşaltılmış tahtada, üç blok çıkınca açılan tek bir Ice Door.
- 5×6, 4 blok (0 ghost), 4 çıkış (1 Ice Door, 0 Flip Door), 0 Shutter, süre 60 s.

**Çözücü**

- Zorluk indeksi 1.4 / 10.
- En kısa çözüm 4 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 50%.
- Açılışta çıkabilen 3; sıra serbestliği 56% (6 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 1, borç 0, açılamayan 0.
- Süre oranı 11.8× (tahmini en kısa 5 s). Simüle geçme: dalgın 100%, rastgele 3%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 4. L04 a v1 — Isınma (draft)

![L04 a](cards/L04-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme 85%.
- Niyet: Tam dolu tahtada iki Ice Door: sayaçların sırayı nasıl belirlediğini gösterir.
- 5×6, 11 blok (0 ghost), 5 çıkış (2 Ice Door, 0 Flip Door), 0 Shutter, süre 90 s.

**Çözücü**

- Zorluk indeksi 1.5 / 10.
- En kısa çözüm 11 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 27%.
- Açılışta çıkabilen 3; sıra serbestliği 77% (682344 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 2, borç 0, açılamayan 0.
- Süre oranı 4.7× (tahmini en kısa 19 s). Simüle geçme: dalgın 100%, rastgele 1%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 5. L05 a v1 — Tanıtım (draft)

![L05 a](cards/L05-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme 70%.
- Niyet: Ghost tanıtımı: iki bölmeyi yalnızca hayalet bağlar. Soldaki kırmızı blok tek sürüklemeyle hayaletin içinden geçip sağdaki çıkıştan çıkar.
- Not: Boşaltılmış tanıtım tahtası. Hayalet duvarlarla sabitlenmiştir, yana çekilemez: geçiş zorunludur.
- 5×6, 4 blok (1 ghost), 3 çıkış (1 Ice Door, 0 Flip Door), 0 Shutter, süre 60 s.

**Çözücü**

- Zorluk indeksi 2.6 / 10.
- En kısa çözüm 4 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 75%.
- Açılışta çıkabilen 2; sıra serbestliği 22% (2 sıra); ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 1, borç 3, açılamayan 0.
- Süre oranı 13.0× (tahmini en kısa 5 s). Simüle geçme: dalgın 100%, rastgele 85%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- bilgi `gate.debt`: Borçlu kapı e3: sayaç 3, bölgeden 0 blok; açılması için 3 çıkış başka bölmeden gelmeli (ardında: p1).

## 6. L06 a v1 — Normal (draft)

![L06 a](cards/L06-a-v1.svg)

**Brief**

- Hedef medyan deneme 2, ilk denemede geçme 60%.
- Niyet: Tam dolu tahtada hayalet koridoru: sol taraftaki bloklar sağdaki çıkışlara ancak orta sütundaki hayaletin içinden geçerek ulaşır. Sırayı beş Ice Door belirler.
- Not: Hayalet komşu bloklarla sabitlenmiştir: sağındaki mavi blok ve üstündeki sarı blok Ice Door açılana kadar çıkamaz.
- 5×6, 11 blok (1 ghost), 5 çıkış (4 Ice Door, 0 Flip Door), 0 Shutter, süre 120 s.

**Çözücü**

- Zorluk indeksi 3.6 / 10.
- En kısa çözüm 11 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 91%.
- Açılışta çıkabilen 1; sıra serbestliği 18% (24 sıra); ölü uç 0.
- Ghost zorunlu: evet, en az 4 geçiş. Kapı 4, borç 0, açılamayan 0.
- Süre oranı 6.4× (tahmini en kısa 19 s). Simüle geçme: dalgın 86%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `time.budget`: Süre 120 s, en kısa çözüm 11 hamle × 2.5 s = 28 s; oran 4.4×, Normal bandı 1.8–4×.

## 7. L07 a v1 — Normal (draft)

![L07 a](cards/L07-a-v1.svg)

**Brief**

- Hedef medyan deneme –, ilk denemede geçme –.
- Niyet: Konum testi. Üç versiyonda tahta ve çıkışlar aynıdır, yalnızca hayaletin yeri değişir. Bu versiyonda hayalet iki bölmeyi bağlayan koridordadır (X).
- 6×7, 16 blok (1 ghost), 6 çıkış (1 Ice Door, 0 Flip Door), 0 Shutter, süre 120 s.

**Çözücü**

- Zorluk indeksi 1.7 / 10.
- En kısa çözüm 16 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 6%.
- Açılışta çıkabilen 4; sıra serbestliği 83% (110067255984 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 1, borç 0, açılamayan 0.
- Süre oranı 3.9× (tahmini en kısa 30 s). Simüle geçme: dalgın 100%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- bilgi `brief.missing`: Brief eksik: targetMedianAttempts.
- uyarı `ghost.unpinned`: Brief hayaletten söz ediyor ama level hayalet olmadan da çözülüyor; hayalet yana çekilebiliyor ya da geçiş gerekmiyor. Niyet buysa notlara "geçiş zorunlu değil" yaz.

## 7. L07 b v1 — Normal (draft)

![L07 b](cards/L07-b-v1.svg)

**Brief**

- Hedef medyan deneme –, ilk denemede geçme –.
- Niyet: Konum testi. Üç versiyonda tahta ve çıkışlar aynıdır, yalnızca hayaletin yeri değişir. Bu versiyonda hayalet sağ alt köşede, sarı çıkışın önündedir (Z).
- 6×7, 16 blok (1 ghost), 6 çıkış (1 Ice Door, 0 Flip Door), 0 Shutter, süre 120 s.

**Çözücü**

- Zorluk indeksi 2.3 / 10.
- En kısa çözüm 17 hamle, 1 yer değiştirme; karar adımı 1; zorunlu hamle 12%.
- Açılışta çıkabilen 5; sıra serbestliği 83% (99656909400 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 1, borç 0, açılamayan 0.
- Süre oranı 3.5× (tahmini en kısa 35 s). Simüle geçme: dalgın 100%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- bilgi `brief.missing`: Brief eksik: targetMedianAttempts.
- uyarı `ghost.unpinned`: Brief hayaletten söz ediyor ama level hayalet olmadan da çözülüyor; hayalet yana çekilebiliyor ya da geçiş gerekmiyor. Niyet buysa notlara "geçiş zorunlu değil" yaz.
- uyarı `openers.tooMany`: Açılışta 5 blok çıkabiliyor; Normal için üst sınır 4.

## 7. L07 c v1 — Normal (draft)

![L07 c](cards/L07-c-v1.svg)

**Brief**

- Hedef medyan deneme –, ilk denemede geçme –.
- Niyet: Konum testi. Üç versiyonda tahta ve çıkışlar aynıdır, yalnızca hayaletin yeri değişir. Bu versiyonda hayalet yoktur.
- 6×7, 16 blok (0 ghost), 6 çıkış (1 Ice Door, 0 Flip Door), 0 Shutter, süre 120 s.

**Çözücü**

- Zorluk indeksi 2.5 / 10.
- En kısa çözüm 17 hamle, 1 yer değiştirme; karar adımı 1; zorunlu hamle 12%.
- Açılışta çıkabilen 4; sıra serbestliği 80% (50801253072 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 1, borç 0, açılamayan 0.
- Süre oranı 3.7× (tahmini en kısa 33 s). Simüle geçme: dalgın 100%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- bilgi `brief.missing`: Brief eksik: targetMedianAttempts.

## 8. L08 a v1 — Tanıtım (draft)

![L08 a](cards/L08-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme –.
- Niyet: Sayaçlı Ghost tanıtımı: köprüdeki hayaletin sayısı her çıkışta azalır, sıfırda katılaşır.
- Not: uygunluk 0.16; indeks 2.3, en kƒ±sa 7 hamle / 0 yer deƒüi≈ütirme, a√ßƒ±cƒ± 2, dalgƒ±n ge√ßme 1, s√ºre oranƒ± 4.8√ó, kilit payƒ± 0
- 5×7, 7 blok (1 ghost), 4 çıkış (1 Ice Door, 0 Flip Door), 0 Shutter, süre 39 s.

**Çözücü**

- Zorluk indeksi 2.8 / 10.
- En kısa çözüm 7 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 43%.
- Açılışta çıkabilen 2; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 3 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 4.8× (tahmini en kısa 8 s). Simüle geçme: dalgın 100%, rastgele 5%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 9. L09 a v1 — Nefes (draft)

![L09 a](cards/L09-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme 85%.
- Niyet: Nefes ve Shutter tanıtımı: iki blok çıkınca örtü kalkar ve altındaki iki blok görünür.
- 5×6, 4 blok (0 ghost), 4 çıkış (0 Ice Door, 0 Flip Door), 1 Shutter, süre 60 s.

**Çözücü**

- Zorluk indeksi 1.6 / 10.
- En kısa çözüm 4 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 50%.
- Açılışta çıkabilen 2; sıra serbestliği 44% (4 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 1, borç 0, açılamayan 0.
- Süre oranı 13.0× (tahmini en kısa 5 s). Simüle geçme: dalgın 100%, rastgele 18%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 10. L10 a v1 — Normal (draft)

![L10 a](cards/L10-a-v1.svg)

**Brief**

- Hedef medyan deneme 2, ilk denemede geçme 55%.
- Niyet: Örtünün altındaki geçit: iki bölme ayrı oynanır. Dört blok çıkınca örtü kalkar, altından hayalet çıkar ve bölmeleri bağlar.
- Not: Örtü kalkana kadar geçit kapalıdır. Hayalet duvarlarla sabitlenmiştir.
- 5×6, 8 blok (1 ghost), 5 çıkış (1 Ice Door, 0 Flip Door), 1 Shutter, süre 75 s.

**Çözücü**

- Zorluk indeksi 2.0 / 10.
- En kısa çözüm 8 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 38%.
- Açılışta çıkabilen 5; sıra serbestliği 55% (336 sıra); ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 2, borç 8, açılamayan 0.
- Süre oranı 6.0× (tahmini en kısa 12 s). Simüle geçme: dalgın 100%, rastgele 52%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- bilgi `gate.debt`: Borçlu kapı e5: sayaç 7, bölgeden 0 blok; açılması için 7 çıkış başka bölmeden gelmeli (ardında: p1).
- bilgi `gate.debt`: Borçlu kapı S4: sayaç 4, bölgeden 3 blok; açılması için 1 çıkış başka bölmeden gelmeli (ardında: p1).
- uyarı `openers.tooMany`: Açılışta 5 blok çıkabiliyor; Normal için üst sınır 4.
- bilgi `block.decorative`: Süs blok adayı: r1, y1, g1, b2, b3 (açılışta çıkabiliyor ve hiçbir bloğun çıkış şeridinde değil).

## 11. L11 a v1 — Hard (draft)

![L11 a](cards/L11-a-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: Sayaçlı Ghost tanıtımı: köprüdeki hayaletin sayısı her çıkışta azalır, sıfırda katılaşır.
- Not: uygunluk 0.29; indeks 5.2, en kısa 14 hamle / 2 yer değiştirme, açıcı 3, dalgın geçme 0.24, süre oranı 2.9×, kilit payı 0.25
- 6×7, 12 blok (1 ghost), 8 çıkış (2 Ice Door, 0 Flip Door), 1 Shutter, süre 65 s.

**Çözücü**

- Zorluk indeksi 5.8 / 10.
- En kısa çözüm 14 hamle, 2 yer değiştirme; karar adımı 2; zorunlu hamle 64%.
- Açılışta çıkabilen 3; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 25%.
- Süre oranı 2.9× (tahmini en kısa 23 s). Simüle geçme: dalgın 22%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 12. L12 a v1 — Tanıtım (draft)

![L12 a](cards/L12-a-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme –.
- Niyet: Flip Door tanıtımı: sarı bloğun tek çıkışı kapı; kapalı başlar, bir blok çıkınca açılır. Sarıyı ilk çıkışın hemen ardından çıkar, yoksa kapı yeniden kapanır.
- 5×7, 8 blok (1 ghost), 4 çıkış (0 Ice Door, 1 Flip Door), 0 Shutter, süre 65 s.

**Çözücü**

- Zorluk indeksi 1.8 / 10 (kilit payı kestirim).
- En kısa çözüm 8 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 25%.
- Açılışta çıkabilen 2; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: hayır. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 5.0× (tahmini en kısa 13 s). Simüle geçme: dalgın 94%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 13. L13 a v1 — Hard (draft)

![L13 a](cards/L13-a-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: Flip Door hard: mavinin iki çıkışı da kapı; iki mavi arka arkaya çıkamaz, araya başka renk girmeli. Hayalet en sona kalır (Ice Door 12).
- 6×7, 13 blok (1 ghost), 6 çıkış (1 Ice Door, 2 Flip Door), 0 Shutter, süre 74 s.

**Çözücü**

- Zorluk indeksi 6.3 / 10 (kilit payı kestirim).
- En kısa çözüm 16 hamle, 3 yer değiştirme; karar adımı 3; zorunlu hamle 38%.
- Açılışta çıkabilen 1; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 2.9× (tahmini en kısa 25 s). Simüle geçme: dalgın 13%, rastgele 0%.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

