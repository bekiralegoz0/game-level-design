# Level raporu

Üretim: 2026-11-23T22:36:57.662Z

| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum | En kısa (hamle / yer değ.) | Karar adımı |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 | a | 1 | draft | çözülebilir | 3 | 3 | hayır | 3 | 3 / 0 | 0 |
| 2 | L02 | a | 1 | draft | çözülebilir | 11 | 5 | hayır | 11 | 11 / 0 | 0 |
| 3 | L03 | a | 1 | draft | çözülebilir | 4 | 3 | hayır | 4 | 4 / 0 | 0 |
| 4 | L04 | a | 1 | draft | çözülebilir | 11 | 3 | hayır | 11 | 11 / 0 | 0 |
| 5 | L05 | a | 1 | draft | çözülebilir | 4 | 2 | evet | 4 | 4 / 0 | 0 |
| 6 | L06 | a | 1 | draft | çözülebilir | 11 | 1 | evet | 11 | 11 / 0 | 0 |
| 7 | L07 | a | 1 | draft | çözülebilir | 16 | 4 | hayır | 16 | 16 / 0 | 0 |
| 7 | L07 | b | 1 | draft | çözülebilir | 17 | 5 | hayır | 27 | 17 / 1 | 1 |
| 7 | L07 | c | 1 | draft | çözülebilir | 17 | 4 | hayır | 27 | 17 / 1 | 1 |
| 8 | L08 | a | 1 | draft | çözülebilir | 13 | 4 | evet | 13 | 13 / 0 | 0 |
| 9 | L09 | a | 1 | draft | çözülebilir | 4 | 2 | hayır | 4 | 4 / 0 | 0 |
| 10 | L10 | a | 1 | draft | çözülebilir | 8 | 5 | evet | 8 | 8 / 0 | 0 |
| 75 | L75 | a | 1 | draft | çözülebilir | 26 | 1 | hayır | 135 | 24 / 4 | 4 |

## L01 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗
- En kısa çözüm: 3 hamle (0 yer değiştirme); açgözlü çözüm 3 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 33%; en az ghost geçişi 0; sıra serbestliği 100% (farklı çıkış sırası 6 / en fazla 6); en kısa çözümde kalan durum 8.
- En kısa yol: r1↗, b1↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/65/3 → 2/52/2 → 1/30/1

## L02 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 4 → 5 → 4 → 4 → 3 → 2 → 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 9%; en az ghost geçişi 0; sıra serbestliği 74% (farklı çıkış sırası 91716 (üst sınır) / en fazla 4989600); en kısa çözümde kalan durum 170.
- En kısa yol: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 4/9/4 → 5/12/5 → 4/14/4 → 4/23/5 → 3/36/4 → 2/47/2 → 2/50/2 → 1/36/1 → 2/44/4 → 1/25/2

## L03 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1 → 1
- Çözüm: b1↗, r1↗, y1↗, g1↗
- En kısa çözüm: 4 hamle (0 yer değiştirme); açgözlü çözüm 4 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 50%; en az ghost geçişi 0; sıra serbestliği 56% (farklı çıkış sırası 6 / en fazla 24); en kısa çözümde kalan durum 9.
- En kısa yol: b1↗, r1↗, y1↗, g1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/51/3 → 2/47/2 → 1/37/1 → 1/20/1

## L04 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 4 → 4 → 4 → 3 → 2 → 2 → 1 → 1 → 1
- Çözüm: r1↗, b1↗, b2↗, g1↗, r2↗, g2↗, p2↗, p1↗, y3↗, y2↗, y1↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 27%; en az ghost geçişi 0; sıra serbestliği 64% (farklı çıkış sırası 51072 (üst sınır) / en fazla 19958400); en kısa çözümde kalan durum 168.
- En kısa yol: r1↗, b1↗, b2↗, g1↗, r2↗, g2↗, p2↗, p1↗, y3↗, y2↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/3/3 → 2/4/2 → 4/14/5 → 4/21/5 → 4/27/6 → 3/36/4 → 2/39/2 → 2/45/3 → 1/50/1 → 1/35/1 → 1/20/1

## L05 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 1 → 1 → 1
- Çözüm: b2↗, r1↗, b1↗, p1↗
- En kısa çözüm: 4 hamle (0 yer değiştirme); açgözlü çözüm 4 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 75%; en az ghost geçişi 2; sıra serbestliği 28% (farklı çıkış sırası 2 (üst sınır) / en fazla 12); en kısa çözümde kalan durum 6.
- En kısa yol: b2↗, r1↗, b1↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 2/9/2 → 1/7/1 → 1/8/1 → 1/1/1

## L06 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1
- Çözüm: r2↗, r1↗, r3↗, b1↗, g3↗, g1↗, g2↗, y2↗, y1↗, p2↗, p1↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 91%; en az ghost geçişi 4; sıra serbestliği 0% (farklı çıkış sırası 1 (üst sınır) / en fazla 3326400); en kısa çözümde kalan durum 12.
- En kısa yol: r2↗, r1↗, r3↗, b1↗, g3↗, g1↗, g2↗, y2↗, y1↗, p2↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 1/1/1 → 1/8/1 → 1/17/2 → 1/23/1 → 1/38/1 → 1/37/1 → 1/43/1 → 1/39/1 → 1/35/1 → 1/38/1 → 1/20/1

## L07 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 4 → 4 → 4 → 3 → 3 → 2 → 3 → 3 → 2 → 2 → 2 → 3 → 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, g2↗, g1↗, r3↗, b4↗, y1↗, y2↗
- En kısa çözüm: 16 hamle (0 yer değiştirme); açgözlü çözüm 16 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 6%; en az ghost geçişi 1; sıra serbestliği 75% (farklı çıkış sırası 52684152 (üst sınır) / en fazla 18162144000); en kısa çözümde kalan durum 1037.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, g2↗, g1↗, r3↗, b4↗, y1↗, y2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 4/4/4 → 4/7/4 → 4/10/4 → 3/13/3 → 3/15/3 → 2/16/2 → 3/20/3 → 3/22/3 → 2/23/2 → 2/27/2 → 2/61/2 → 3/114/4 → 2/102/3 → 1/80/2 → 2/58/2 → 1/31/1

## L07 (b)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 5 → 5 → 4 → 4 → 3 → 4 → 3 → 3 → 3 → 2 → 2 → 1 → 0 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, r2↗, b2↗, b3↗, y2↗, y1↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, g2→(4,1), r3↗, g1↗, g2↗
- En kısa çözüm: 17 hamle (1 yer değiştirme); açgözlü çözüm 17 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 1; zorunlu hamle payı 12%; en az ghost geçişi 0; sıra serbestliği 83% (farklı çıkış sırası 522058920 (üst sınır) / en fazla 36324288000); en kısa çözümde kalan durum 5173.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, y2↗, y1↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, g2→(4,1), r3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 5/8/5 → 5/11/5 → 4/14/4 → 4/16/4 → 3/17/5 → 4/21/6 → 3/23/5 → 3/26/5 → 3/28/5 → 2/29/4 → 2/31/4 → 1/42/7 → 0/29/8 → 1/39/1 → 2/46/2 → 1/22/1

## L07 (c)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 4 → 4 → 4 → 3 → 3 → 2 → 3 → 3 → 2 → 2 → 1 → 2 → 1 → 0 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, y1↗, y2↗, g2→(4,1), r3↗, g1↗, g2↗
- En kısa çözüm: 17 hamle (1 yer değiştirme); açgözlü çözüm 17 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 1; zorunlu hamle payı 12%; en az ghost geçişi 0; sıra serbestliği 78% (farklı çıkış sırası 54566800 (üst sınır) / en fazla 9081072000); en kısa çözümde kalan durum 2739.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, y1↗, y2↗, g2→(4,1), r3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 4/4/4 → 4/7/4 → 4/10/4 → 3/13/3 → 3/15/3 → 2/16/4 → 3/20/5 → 3/22/5 → 2/23/4 → 2/27/4 → 1/54/5 → 2/51/8 → 1/42/8 → 0/29/8 → 1/39/1 → 2/46/2 → 1/22/1

## L08 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 4 → 4 → 3 → 3 → 2 → 2 → 2 → 2 → 1 → 1 → 2 → 1 → 1
- Çözüm: r1↗, r2↗, y1↗, y2↗, b3↗, b2↗, b1↗, y3↗, g2↗, g1↗, p1↗, r3↗, p2↗
- En kısa çözüm: 13 hamle (0 yer değiştirme); açgözlü çözüm 13 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 23%; en az ghost geçişi 3; sıra serbestliği 50% (farklı çıkış sırası 38574 (üst sınır) / en fazla 1556755200); en kısa çözümde kalan durum 114.
- En kısa yol: r1↗, r2↗, y1↗, y2↗, b3↗, b2↗, b1↗, y3↗, g2↗, g1↗, p1↗, r3↗, p2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 4/4/4 → 4/8/5 → 3/7/3 → 3/16/4 → 2/17/2 → 2/10/2 → 2/19/2 → 2/47/4 → 1/24/1 → 1/20/1 → 2/16/3 → 1/17/2 → 1/1/1

## L09 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, g1↗, y1↗
- En kısa çözüm: 4 hamle (0 yer değiştirme); açgözlü çözüm 4 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 50%; en az ghost geçişi 0; sıra serbestliği 44% (farklı çıkış sırası 4 / en fazla 24); en kısa çözümde kalan durum 7.
- En kısa yol: r1↗, b1↗, g1↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 2/20/2 → 1/12/1 → 2/33/2 → 1/25/1

## L10 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 4 → 3 → 2 → 1 → 1 → 1 → 1
- Çözüm: r1↗, y1↗, g1↗, b2↗, b3↗, b1↗, r2↗, p1↗
- En kısa çözüm: 8 hamle (0 yer değiştirme); açgözlü çözüm 8 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 38%; en az ghost geçişi 2; sıra serbestliği 50% (farklı çıkış sırası 96 (üst sınır) / en fazla 10080); en kısa çözümde kalan durum 38.
- En kısa yol: r1↗, y1↗, g1↗, b2↗, b3↗, b1↗, r2↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 4/5/4 → 3/6/3 → 2/7/2 → 1/13/2 → 1/11/1 → 1/10/1 → 1/1/1

## L75 (a)

- uyarı: L75: genişlik 7, prototip aralığı 5–6
- uyarı: L75: yükseklik 12, prototip aralığı 6–9
- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 1 → 0 → 1 → 1 → 0 → 1 → 2 → 1 → 3 → 2 → 1 → 0 → 1 → 0 → 1 → 2 → 1 → 1 → 0 → 1 → 0 → 2 → 1 → 1 → 1
- Çözüm: b2↗, r3↗, g1→(2,4), b1↗, y1↗, r1→(2,1), g1↗, r1↗, r2↗, r5↗, p1↗, b3↗, g2→(3,8), r4↗, y2→(0,10), p2↗, r6↗, b5↗, y2↗, r7→(2,11), b4↗, r7→(1,11), g2↗, g3↗, r7↗, g4↗
- En kısa çözüm: 24 hamle (4 yer değiştirme); açgözlü çözüm 26 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 4; zorunlu hamle payı 38%; en az ghost geçişi 0; sıra serbestliği 39% (farklı çıkış sırası 3641652 (üst sınır) / en fazla 50685458503680000); en kısa çözümde kalan durum 1530.
- En kısa yol: b2↗, r3↗, g1→(2,4), b1↗, y1↗, r1→(2,1), g1↗, r1↗, r2↗, r5↗, p1↗, b3↗, y2→(0,10), p2↗, r4↗, r6↗, b5↗, y2↗, r7→(1,11), b4↗, g2↗, g3↗, r7↗, g4↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 1/3/1 → 1/5/2 → 0/5/3 → 1/15/2 → 1/11/2 → 0/17/5 → 1/18/1 → 2/28/5 → 1/17/2 → 3/3/3 → 2/4/2 → 1/9/5 → 0/13/4 → 1/26/1 → 3/59/3 → 2/53/2 → 1/45/1 → 1/38/1 → 0/54/8 → 1/49/1 → 2/63/2 → 1/47/1 → 1/31/1 → 1/22/1
