# Üretici adayları: L11-deneme (seed 1)

Üretim: 2026-11-27T13:05:52.019Z. 835 aday huniye girdi, 548 tekil ölçüldü (33 yinelenen atlandı), 8 mutasyon turu, 58.8 s. Doğrulanamayan 63.

| Aşama | Giren | Elenen | Geçen |
|---|---|---|---|
| Şema geçerli | 835 | 287 | 548 |
| Çözülebilir | 548 | 253 | 295 |
| En kısa çözüm bulundu | 295 | 63 | 232 |
| Kilit / açılamayan kapı yok | 232 | 169 | 63 |
| Bantlar (yer değiştirme, açıcı, ghost, süre, indeks) | 63 | 28 | 35 |
| Simülasyon geçme bandı | 35 | 4 | 31 |
| Çeşitlilik seçimi | 31 | 27 | 4 |

Seçilen adaylar fitness artan sırada; "uygunluk" bant ortasına uzaklıktır (0 en iyi). Seçtiğin adayı Sheet'e almak için README "Level üretici" bölümü.

| Sıra | Level | Bölüm | İndeks | Hedef deneme | Gerçek deneme | En kısa | Açıcı | Uyarı |
|---|---|---|---|---|---|---|---|---|
| 11 | L11 a v1 | Hard | 5.2 | 3 | – | 13 (+1) | 1 | 2 uyarı |
| 11 | L11 b v1 | Hard | 5.2 | 3 | – | 14 (+2) | 3 | temiz |
| 11 | L11 c v1 | Hard | 4.4 | 3 | – | 14 (+2) | 2 | 1 uyarı |
| 11 | L11 d v1 | Hard | 4.9 | 3 | – | 13 (+1) | 1 | 2 uyarı |

`*` küçük örneklem (10 oyuncudan az).

## 11. L11 a v1 — Hard (draft)

![L11 a](L11-deneme-1/L11-a-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: L11-deneme, seed 1
- Not: uygunluk 0.05; indeks 5.2, en kısa 13 hamle / 1 yer değiştirme, açıcı 1, dalgın geçme 0.48, süre oranı 2.9×, kilit payı 0.56
- 6×7, 12 blok (1 ghost), 6 çıkış (2 Ice Door), 1 Shutter, süre 49 s.

**Çözücü**

- Zorluk indeksi 5.2 / 10 (kilit payı kestirim).
- En kısa çözüm 13 hamle, 1 yer değiştirme; karar adımı 1; zorunlu hamle 46%.
- Açılışta çıkabilen 1; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 3 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 56%.
- Süre oranı 2.9× (tahmini en kısa 17 s). Simüle geçme: dalgın 48%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `lock.offBand`: Kilit payı %56; Hard için en çok %30. Yanlış sırada oyuncu kilitlenir ve yeniden başlar.
- uyarı `time.budget`: Süre 49 s, en kısa çözüm 13 hamle × 2.5 s = 33 s; oran 1.5×, Hard bandı 1.8–4×.

## 11. L11 b v1 — Hard (draft)

![L11 b](L11-deneme-1/L11-b-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: L11-deneme, seed 1
- Not: uygunluk 0.29; indeks 5.2, en kısa 14 hamle / 2 yer değiştirme, açıcı 3, dalgın geçme 0.24, süre oranı 2.9×, kilit payı 0.25
- 6×7, 12 blok (1 ghost), 8 çıkış (2 Ice Door), 1 Shutter, süre 65 s.

**Çözücü**

- Zorluk indeksi 5.2 / 10 (kilit payı kestirim).
- En kısa çözüm 14 hamle, 2 yer değiştirme; karar adımı 2; zorunlu hamle 64%.
- Açılışta çıkabilen 3; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 25%.
- Süre oranı 2.9× (tahmini en kısa 23 s). Simüle geçme: dalgın 24%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 11. L11 c v1 — Hard (draft)

![L11 c](L11-deneme-1/L11-c-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: L11-deneme, seed 1
- Not: uygunluk 0.17; indeks 4.4, en kısa 14 hamle / 2 yer değiştirme, açıcı 2, dalgın geçme 0.56, süre oranı 2.9×, kilit payı 0.28
- 6×7, 12 blok (1 ghost), 6 çıkış (2 Ice Door), 1 Shutter, süre 55 s.

**Çözücü**

- Zorluk indeksi 4.4 / 10 (kilit payı kestirim).
- En kısa çözüm 14 hamle, 2 yer değiştirme; karar adımı 1; zorunlu hamle 36%.
- Açılışta çıkabilen 2; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 4 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 28%.
- Süre oranı 2.9× (tahmini en kısa 19 s). Simüle geçme: dalgın 56%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `time.budget`: Süre 55 s, en kısa çözüm 14 hamle × 2.5 s = 35 s; oran 1.6×, Hard bandı 1.8–4×.

## 11. L11 d v1 — Hard (draft)

![L11 d](L11-deneme-1/L11-d-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: L11-deneme, seed 1
- Not: uygunluk 0.40; indeks 4.9, en kısa 13 hamle / 1 yer değiştirme, açıcı 1, dalgın geçme 0.16, süre oranı 2.9×, kilit payı 0.41
- 6×7, 12 blok (1 ghost), 6 çıkış (2 Ice Door), 1 Shutter, süre 49 s.

**Çözücü**

- Zorluk indeksi 4.9 / 10 (kilit payı kestirim).
- En kısa çözüm 13 hamle, 1 yer değiştirme; karar adımı 0; zorunlu hamle 62%.
- Açılışta çıkabilen 1; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 4 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 41%.
- Süre oranı 2.9× (tahmini en kısa 17 s). Simüle geçme: dalgın 16%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `lock.offBand`: Kilit payı %41; Hard için en çok %30. Yanlış sırada oyuncu kilitlenir ve yeniden başlar.
- uyarı `time.budget`: Süre 49 s, en kısa çözüm 13 hamle × 2.5 s = 33 s; oran 1.5×, Hard bandı 1.8–4×.

