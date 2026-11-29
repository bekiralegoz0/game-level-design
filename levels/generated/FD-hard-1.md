# Üretici adayları: FD-hard (seed 1)

Üretim: 2026-11-29T17:40:05.572Z. 803 aday huniye girdi, 491 tekil ölçüldü (27 yinelenen atlandı), 8 mutasyon turu, 155.5 s. Doğrulanamayan 59.

| Aşama | Giren | Elenen | Geçen |
|---|---|---|---|
| Şema geçerli | 803 | 312 | 491 |
| Çözülebilir | 491 | 283 | 208 |
| En kısa çözüm bulundu | 208 | 47 | 161 |
| Kilit / açılamayan kapı yok | 161 | 12 | 149 |
| Bantlar (yer değiştirme, açıcı, ghost, süre, indeks) | 149 | 120 | 29 |
| Simülasyon geçme bandı | 29 | 11 | 18 |
| Çeşitlilik seçimi | 18 | 14 | 4 |

Seçilen adaylar fitness artan sırada; "uygunluk" bant ortasına uzaklıktır (0 en iyi). Seçtiğin adayı Sheet'e almak için README "Level üretici" bölümü.

| Sıra | Level | Bölüm | İndeks | Hedef deneme | Gerçek deneme | En kısa | Açıcı | Uyarı |
|---|---|---|---|---|---|---|---|---|
| 13 | L13 a v1 | Hard | 4.5 | 3 | – | 14 (+1) | 2 | 1 uyarı |
| 13 | L13 b v1 | Hard | 5.7 | 3 | – | 16 (+3) | 1 | temiz |
| 13 | L13 c v1 | Hard | 4.8 | 3 | – | 15 (+2) | 3 | temiz |
| 13 | L13 d v1 | Hard | 4.8 | 3 | – | 15 (+2) | 2 | 1 uyarı |

`*` küçük örneklem (10 oyuncudan az).

## 13. L13 a v1 — Hard (draft)

![L13 a](FD-hard-1/L13-a-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: FD-hard, seed 1
- Not: uygunluk 0.26; indeks 4.5, en kısa 14 hamle / 1 yer değiştirme, açıcı 2, dalgın geçme 0.34, süre oranı 2.9×, kilit payı 0
- 6×7, 13 blok (1 ghost), 6 çıkış (2 Ice Door, 2 Flip Door), 0 Shutter, süre 54 s.

**Çözücü**

- Zorluk indeksi 4.5 / 10 (kilit payı kestirim).
- En kısa çözüm 14 hamle, 1 yer değiştirme; karar adımı 1; zorunlu hamle 79%.
- Açılışta çıkabilen 2; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 2.9× (tahmini en kısa 18 s). Simüle geçme: dalgın 34%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `time.budget`: Süre 54 s, en kısa çözüm 14 hamle × 2.5 s = 35 s; oran 1.5×, Hard bandı 1.8–4×.

## 13. L13 b v1 — Hard (draft)

![L13 b](FD-hard-1/L13-b-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: FD-hard, seed 1
- Not: uygunluk 0.36; indeks 5.7, en kısa 16 hamle / 3 yer değiştirme, açıcı 1, dalgın geçme 0.16, süre oranı 2.9×, kilit payı 0
- 6×7, 13 blok (1 ghost), 6 çıkış (1 Ice Door, 2 Flip Door), 0 Shutter, süre 74 s.

**Çözücü**

- Zorluk indeksi 5.7 / 10 (kilit payı kestirim).
- En kısa çözüm 16 hamle, 3 yer değiştirme; karar adımı 3; zorunlu hamle 38%.
- Açılışta çıkabilen 1; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 2 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 2.9× (tahmini en kısa 25 s). Simüle geçme: dalgın 16%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

Temiz.

## 13. L13 c v1 — Hard (draft)

![L13 c](FD-hard-1/L13-c-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: FD-hard, seed 1
- Not: uygunluk 0.37; indeks 4.8, en kısa 15 hamle / 2 yer değiştirme, açıcı 3, dalgın geçme 0.20, süre oranı 2.9×, kilit payı 0
- 6×7, 13 blok (1 ghost), 6 çıkış (2 Ice Door, 1 Flip Door), 0 Shutter, süre 75 s.

**Çözücü**

- Zorluk indeksi 4.8 / 10 (kilit payı kestirim).
- En kısa çözüm 15 hamle, 2 yer değiştirme; karar adımı 2; zorunlu hamle 33%.
- Açılışta çıkabilen 3; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 3 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 2.9× (tahmini en kısa 26 s). Simüle geçme: dalgın 20%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- bilgi `block.decorative`: Süs blok adayı: r1 (açılışta çıkabiliyor ve hiçbir bloğun çıkış şeridinde değil).

## 13. L13 d v1 — Hard (draft)

![L13 d](FD-hard-1/L13-d-v1.svg)

**Brief**

- Hedef medyan deneme 3, ilk denemede geçme –.
- Niyet: üretici: FD-hard, seed 1
- Not: uygunluk 0.39; indeks 4.8, en kısa 15 hamle / 2 yer değiştirme, açıcı 2, dalgın geçme 0.18, süre oranı 2.9×, kilit payı 0
- 6×7, 13 blok (1 ghost), 6 çıkış (2 Ice Door, 2 Flip Door), 0 Shutter, süre 66 s.

**Çözücü**

- Zorluk indeksi 4.8 / 10 (kilit payı kestirim).
- En kısa çözüm 15 hamle, 2 yer değiştirme; karar adımı 2; zorunlu hamle 67%.
- Açılışta çıkabilen 2; sıra serbestliği –; ölü uç 0.
- Ghost zorunlu: evet, en az 1 geçiş. Kapı 0, borç 0, açılamayan 0. Kilit payı 0%.
- Süre oranı 2.9× (tahmini en kısa 23 s). Simüle geçme: dalgın 18%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `time.budget`: Süre 66 s, en kısa çözüm 15 hamle × 2.5 s = 38 s; oran 1.8×, Hard bandı 1.8–4×.

