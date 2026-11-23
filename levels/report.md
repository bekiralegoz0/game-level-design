# Level raporu

Üretim: 2026-11-23T22:50:42.800Z

| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum | En kısa (hamle / yer değ.) | Karar adımı | Sıra serbestliği | Ölü uç |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 | a | 1 | draft | çözülebilir | 3 | 3 | hayır | 3 | 3 / 0 | 0 | 100% | 0 |
| 2 | L02 | a | 1 | draft | çözülebilir | 11 | 5 | hayır | 11 | 11 / 0 | 0 | 79% | 0 |
| 3 | L03 | a | 1 | draft | çözülebilir | 4 | 3 | hayır | 4 | 4 / 0 | 0 | 56% | 0 |
| 4 | L04 | a | 1 | draft | çözülebilir | 11 | 3 | hayır | 11 | 11 / 0 | 0 | 77% | 0 |
| 5 | L05 | a | 1 | draft | çözülebilir | 4 | 2 | evet | 4 | 4 / 0 | 0 | 22% | 0 |
| 6 | L06 | a | 1 | draft | çözülebilir | 11 | 1 | evet | 11 | 11 / 0 | 0 | 18% | 0 |
| 7 | L07 | a | 1 | draft | çözülebilir | 16 | 4 | hayır | 16 | 16 / 0 | 0 | 83% | 0 |
| 7 | L07 | b | 1 | draft | çözülebilir | 17 | 5 | hayır | 27 | 17 / 1 | 1 | 83% | 0 |
| 7 | L07 | c | 1 | draft | çözülebilir | 17 | 4 | hayır | 27 | 17 / 1 | 1 | 80% | 0 |
| 8 | L08 | a | 1 | draft | çözülebilir | 13 | 4 | evet | 13 | 13 / 0 | 0 | 58% | 0 |
| 9 | L09 | a | 1 | draft | çözülebilir | 4 | 2 | hayır | 4 | 4 / 0 | 0 | 44% | 0 |
| 10 | L10 | a | 1 | draft | çözülebilir | 8 | 5 | evet | 8 | 8 / 0 | 0 | 55% | 0 |
| 75 | L75 | a | 1 | draft | çözülebilir | 26 | 1 | hayır | 135 | 24 / 4 | 4 | 52% | 0 |

## L01 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗
- En kısa çözüm: 3 hamle (0 yer değiştirme); açgözlü çözüm 3 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 33%; en az ghost geçişi 0; sıra serbestliği 100% (farklı çıkış sırası 6 / en fazla 6); en kısa çözümde kalan durum 8.
- En kısa yol: r1↗, b1↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/65/3 → 2/52/2 → 1/30/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 farklı sıra / en fazla 6; sıra serbestliği 100%; tek seçenekli adım 0; makro durum 8, mikro durum 63.

## L02 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 4 → 5 → 4 → 4 → 3 → 2 → 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 9%; en az ghost geçişi 0; sıra serbestliği 74% (farklı çıkış sırası 91716 (üst sınır) / en fazla 4989600); en kısa çözümde kalan durum 170.
- En kısa yol: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 4/9/4 → 5/12/5 → 4/14/4 → 4/23/5 → 3/36/4 → 2/47/2 → 2/50/2 → 1/36/1 → 2/44/4 → 1/25/2
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 934764 farklı sıra / en fazla 39916800; sıra serbestliği 79%; tek seçenekli adım 0; makro durum 566, mikro durum 19278.
- En erken çıkış (önce kaç blok çıkmalı): p1 1, r2 2, b2 2, y2 2, g2 2, g1 3

## L03 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1 → 1
- Çözüm: b1↗, r1↗, y1↗, g1↗
- En kısa çözüm: 4 hamle (0 yer değiştirme); açgözlü çözüm 4 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 50%; en az ghost geçişi 0; sıra serbestliği 56% (farklı çıkış sırası 6 / en fazla 24); en kısa çözümde kalan durum 9.
- En kısa yol: b1↗, r1↗, y1↗, g1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/51/3 → 2/47/2 → 1/37/1 → 1/20/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 farklı sıra / en fazla 24; sıra serbestliği 56%; tek seçenekli adım 3; makro durum 9, mikro durum 4598.
- Zorunlu öncelikler (her sırada): b1 → g1, r1 → g1, y1 → g1
- En erken çıkış (önce kaç blok çıkmalı): g1 3
- Kapılar (bölge sayısı 1):
  - e4 (Ice Door, yeşil, sayaç 3): bölge 1, bölgede arz 3 (b1, r1, y1), borç 0, açılabilir: evet; ardında: g1; açıldığı anda her sırada çıkmış: b1, r1, y1; çıkmış olabilir: b1, r1, y1

## L04 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 4 → 4 → 4 → 3 → 2 → 2 → 1 → 1 → 1
- Çözüm: r1↗, b1↗, b2↗, g1↗, r2↗, g2↗, p2↗, p1↗, y3↗, y2↗, y1↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 27%; en az ghost geçişi 0; sıra serbestliği 64% (farklı çıkış sırası 51072 (üst sınır) / en fazla 19958400); en kısa çözümde kalan durum 168.
- En kısa yol: r1↗, b1↗, b2↗, g1↗, r2↗, g2↗, p2↗, p1↗, y3↗, y2↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/3/3 → 2/4/2 → 4/14/5 → 4/21/5 → 4/27/6 → 3/36/4 → 2/39/2 → 2/45/3 → 1/50/1 → 1/35/1 → 1/20/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 682344 farklı sıra / en fazla 39916800; sıra serbestliği 77%; tek seçenekli adım 0; makro durum 697, mikro durum 29547.
- En erken çıkış (önce kaç blok çıkmalı): y2 1, b2 2, r2 2, y1 2, p1 2, p2 2, g1 3, g2 3
- Kapılar (bölge sayısı 1):
  - e3 (Ice Door, yeşil, sayaç 3): bölge 1, bölgede arz 9 (r1, b1, b2, r2, y1, y2, p1, p2, y3), borç 0, açılabilir: evet; ardında: g1, g2; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b1, b2, p1, p2, r1, r2, y1, y2, y3
  - e4 (Ice Door, mor, sayaç 2): bölge 1, bölgede arz 4 (r1, b1, y2, y3), borç 0, açılabilir: evet; ardında: p1, p2; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b1, r1, y2, y3

## L05 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 1 → 1 → 1
- Çözüm: b2↗, r1↗, b1↗, p1↗
- En kısa çözüm: 4 hamle (0 yer değiştirme); açgözlü çözüm 4 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 75%; en az ghost geçişi 2; sıra serbestliği 28% (farklı çıkış sırası 2 (üst sınır) / en fazla 12); en kısa çözümde kalan durum 6.
- En kısa yol: b2↗, r1↗, b1↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 2/9/2 → 1/7/1 → 1/8/1 → 1/1/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 2 farklı sıra / en fazla 24; sıra serbestliği 22%; tek seçenekli adım 3; makro durum 6, mikro durum 74.
- Zorunlu öncelikler (her sırada): b1 → p1, b2 → b1, r1 → b1
- En erken çıkış (önce kaç blok çıkmalı): b1 2, p1 3
- Kapılar (bölge sayısı 2):
  - e3 (Ice Door, mor, sayaç 3): bölge ?, bölgede arz 0 (yok), borç 3 (borçlu sayaç: başka bölgeden en az 3 çıkış gerekir), açılabilir: evet; ardında: p1; açıldığı anda her sırada çıkmış: b1, b2, r1; çıkmış olabilir: b1, b2, r1

## L06 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1
- Çözüm: r2↗, r1↗, r3↗, b1↗, g3↗, g1↗, g2↗, y2↗, y1↗, p2↗, p1↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 91%; en az ghost geçişi 4; sıra serbestliği 0% (farklı çıkış sırası 1 (üst sınır) / en fazla 3326400); en kısa çözümde kalan durum 12.
- En kısa yol: r2↗, r1↗, r3↗, b1↗, g3↗, g1↗, g2↗, y2↗, y1↗, p2↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 1/1/1 → 1/8/1 → 1/17/2 → 1/23/1 → 1/38/1 → 1/37/1 → 1/43/1 → 1/39/1 → 1/35/1 → 1/38/1 → 1/20/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 24 farklı sıra / en fazla 39916800; sıra serbestliği 18%; tek seçenekli adım 9; makro durum 18, mikro durum 9095.
- Zorunlu öncelikler (her sırada): y1 → p1, y1 → p2, y2 → p1, y2 → p2, r1 → r3, r2 → r1, r3 → b1, b1 → g1, b1 → g2, b1 → g3, g1 → y1, g1 → y2, g2 → y1, g2 → y2, g3 → y1, g3 → y2
- En erken çıkış (önce kaç blok çıkmalı): r1 1, r3 2, b1 3, g1 4, g2 4, g3 4, y1 7, y2 7, p1 9, p2 9
- Kapılar (bölge sayısı 1):
  - e1 (Ice Door, sarı, sayaç 7): bölge 1, bölgede arz 7 (r1, r2, r3, b1, g1, g2, g3), borç 0, açılabilir: evet; ardında: y1, y2; açıldığı anda her sırada çıkmış: b1, g1, g2, g3, r1, r2, r3; çıkmış olabilir: b1, g1, g2, g3, r1, r2, r3
  - e3 (Ice Door, mavi, sayaç 3): bölge 1, bölgede arz 3 (r1, r2, r3), borç 0, açılabilir: evet; ardında: b1; açıldığı anda her sırada çıkmış: r1, r2, r3; çıkmış olabilir: r1, r2, r3
  - e4 (Ice Door, mor, sayaç 9): bölge 1, bölgede arz 9 (y1, y2, r1, r2, r3, b1, g1, g2, g3), borç 0, açılabilir: evet; ardında: p1, p2; açıldığı anda her sırada çıkmış: b1, g1, g2, g3, r1, r2, r3, y1, y2; çıkmış olabilir: b1, g1, g2, g3, r1, r2, r3, y1, y2
  - e5 (Ice Door, yeşil, sayaç 4): bölge 1, bölgede arz 4 (r1, r2, r3, b1), borç 0, açılabilir: evet; ardında: g1, g2, g3; açıldığı anda her sırada çıkmış: b1, r1, r2, r3; çıkmış olabilir: b1, r1, r2, r3

## L07 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 4 → 4 → 4 → 3 → 3 → 2 → 3 → 3 → 2 → 2 → 2 → 3 → 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, g2↗, g1↗, r3↗, b4↗, y1↗, y2↗
- En kısa çözüm: 16 hamle (0 yer değiştirme); açgözlü çözüm 16 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 6%; en az ghost geçişi 1; sıra serbestliği 75% (farklı çıkış sırası 52684152 (üst sınır) / en fazla 18162144000); en kısa çözümde kalan durum 1037.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, g2↗, g1↗, r3↗, b4↗, y1↗, y2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 4/4/4 → 4/7/4 → 4/10/4 → 3/13/3 → 3/15/3 → 2/16/2 → 3/20/3 → 3/22/3 → 2/23/2 → 2/27/2 → 2/61/2 → 3/114/4 → 2/102/3 → 1/80/2 → 2/58/2 → 1/31/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 110067255984 farklı sıra / en fazla 20922789888000; sıra serbestliği 83%; tek seçenekli adım 0; makro durum 24561, mikro durum 2137636.
- En erken çıkış (önce kaç blok çıkmalı): r2 1, b2 1, p1 1, g4 1, y2 1, b3 2, g3 2, y1 2, r3 3, g1 4, g2 4, b4 5
- Kapılar (bölge sayısı 2):
  - e6 (Ice Door, mavi, sayaç 6): bölge 2, bölgede arz 9 (r3, g3, p1, y1, g4, y2, g5, p2, b4), borç 0, açılabilir: evet; ardında: yok; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b1, b2, b3, b4, g1, g2, g3, g4, g5, p1, p2, r1, r2, r3, y1, y2

## L07 (b)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 5 → 5 → 4 → 4 → 3 → 4 → 3 → 3 → 3 → 2 → 2 → 1 → 0 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, r2↗, b2↗, b3↗, y2↗, y1↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, g2→(4,1), r3↗, g1↗, g2↗
- En kısa çözüm: 17 hamle (1 yer değiştirme); açgözlü çözüm 17 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 1; zorunlu hamle payı 12%; en az ghost geçişi 0; sıra serbestliği 83% (farklı çıkış sırası 522058920 (üst sınır) / en fazla 36324288000); en kısa çözümde kalan durum 5173.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, y2↗, y1↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, g2→(4,1), r3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 5/8/5 → 5/11/5 → 4/14/4 → 4/16/4 → 3/17/5 → 4/21/6 → 3/23/5 → 3/26/5 → 3/28/5 → 2/29/4 → 2/31/4 → 1/42/7 → 0/29/8 → 1/39/1 → 2/46/2 → 1/22/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 99656909400 farklı sıra / en fazla 20922789888000; sıra serbestliği 83%; tek seçenekli adım 0; makro durum 17039, mikro durum 3551515.
- En erken çıkış (önce kaç blok çıkmalı): r2 1, b2 1, p1 1, y1 1, g4 1, b3 2, g3 2, r3 3, g2 4, g1 5, b4 6
- Kapılar (bölge sayısı 1):
  - e6 (Ice Door, mavi, sayaç 6): bölge 1, bölgede arz 15 (r1, g1, b1, r2, g2, b2, b3, r3, g3, p1, y1, g4, y2, g5, p2), borç 0, açılabilir: evet; ardında: b4; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b1, b2, b3, g1, g2, g3, g4, g5, p1, p2, r1, r2, r3, y1, y2

## L07 (c)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 4 → 4 → 4 → 3 → 3 → 2 → 3 → 3 → 2 → 2 → 1 → 2 → 1 → 0 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, y1↗, y2↗, g2→(4,1), r3↗, g1↗, g2↗
- En kısa çözüm: 17 hamle (1 yer değiştirme); açgözlü çözüm 17 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 1; zorunlu hamle payı 12%; en az ghost geçişi 0; sıra serbestliği 78% (farklı çıkış sırası 54566800 (üst sınır) / en fazla 9081072000); en kısa çözümde kalan durum 2739.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, y1↗, y2↗, g2→(4,1), r3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 4/4/4 → 4/7/4 → 4/10/4 → 3/13/3 → 3/15/3 → 2/16/4 → 3/20/5 → 3/22/5 → 2/23/4 → 2/27/4 → 1/54/5 → 2/51/8 → 1/42/8 → 0/29/8 → 1/39/1 → 2/46/2 → 1/22/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 50801253072 farklı sıra / en fazla 20922789888000; sıra serbestliği 80%; tek seçenekli adım 0; makro durum 15015, mikro durum 2861804.
- En erken çıkış (önce kaç blok çıkmalı): r2 1, b2 1, p1 1, g4 1, y2 1, b3 2, g3 2, y1 2, r3 3, g1 5, g2 5, b4 6
- Kapılar (bölge sayısı 1):
  - e6 (Ice Door, mavi, sayaç 6): bölge 1, bölgede arz 15 (r1, g1, b1, r2, g2, b2, b3, r3, g3, p1, y1, g4, y2, g5, p2), borç 0, açılabilir: evet; ardında: b4; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b1, b2, b3, g1, g2, g3, g4, g5, p1, p2, r1, r2, r3, y1, y2

## L08 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 4 → 4 → 3 → 3 → 2 → 2 → 2 → 2 → 1 → 1 → 2 → 1 → 1
- Çözüm: r1↗, r2↗, y1↗, y2↗, b3↗, b2↗, b1↗, y3↗, g2↗, g1↗, p1↗, r3↗, p2↗
- En kısa çözüm: 13 hamle (0 yer değiştirme); açgözlü çözüm 13 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 23%; en az ghost geçişi 3; sıra serbestliği 50% (farklı çıkış sırası 38574 (üst sınır) / en fazla 1556755200); en kısa çözümde kalan durum 114.
- En kısa yol: r1↗, r2↗, y1↗, y2↗, b3↗, b2↗, b1↗, y3↗, g2↗, g1↗, p1↗, r3↗, p2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 4/4/4 → 4/8/5 → 3/7/3 → 3/16/4 → 2/17/2 → 2/10/2 → 2/19/2 → 2/47/4 → 1/24/1 → 1/20/1 → 2/16/3 → 1/17/2 → 1/1/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 435298 farklı sıra / en fazla 6227020800; sıra serbestliği 58%; tek seçenekli adım 12; makro durum 340, mikro durum 100376.
- Zorunlu öncelikler (her sırada): p1 → p2, r1 → p1, r1 → r3, r2 → p2, y1 → p2, r3 → p2, y2 → p2, g1 → p2, b1 → p1, b1 → r3, b2 → p1, b2 → r3, b3 → p2, y3 → p2, g2 → p2
- En erken çıkış (önce kaç blok çıkmalı): r2 1, y2 1, b2 1, b1 2, g1 3, y3 3, r3 7, p1 10, p2 12
- Kapılar (bölge sayısı 2):
  - e1 (Ice Door, mor, sayaç 10): bölge 1, bölgede arz 3 (r3, b1, y3), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: p1; açıldığı anda her sırada çıkmış: b1, b2, r1; çıkmış olabilir: b1, b2, b3, g1, g2, r1, r2, r3, y1, y2, y3
  - e5 (Ice Door, mor, sayaç 12): bölge ?, bölgede arz 0 (yok), borç 12 (borçlu sayaç: başka bölgeden en az 12 çıkış gerekir), açılabilir: evet; ardında: p2; açıldığı anda her sırada çıkmış: b1, b2, b3, g1, g2, p1, r1, r2, r3, y1, y2, y3; çıkmış olabilir: b1, b2, b3, g1, g2, p1, r1, r2, r3, y1, y2, y3

## L09 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, g1↗, y1↗
- En kısa çözüm: 4 hamle (0 yer değiştirme); açgözlü çözüm 4 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 50%; en az ghost geçişi 0; sıra serbestliği 44% (farklı çıkış sırası 4 / en fazla 24); en kısa çözümde kalan durum 7.
- En kısa yol: r1↗, b1↗, g1↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 2/20/2 → 1/12/1 → 2/33/2 → 1/25/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 4 farklı sıra / en fazla 24; sıra serbestliği 44%; tek seçenekli adım 2; makro durum 7, mikro durum 166.
- Zorunlu öncelikler (her sırada): r1 → g1, r1 → y1, b1 → g1, b1 → y1
- En erken çıkış (önce kaç blok çıkmalı): g1 2, y1 2
- Kapılar (bölge sayısı 1):
  - S2 (Shutter, sayaç 2): bölge 1, bölgede arz 2 (r1, b1), borç 0, açılabilir: evet; ardında: g1, y1; açıldığı anda her sırada çıkmış: b1, r1; çıkmış olabilir: b1, r1

## L10 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 4 → 3 → 2 → 1 → 1 → 1 → 1
- Çözüm: r1↗, y1↗, g1↗, b2↗, b3↗, b1↗, r2↗, p1↗
- En kısa çözüm: 8 hamle (0 yer değiştirme); açgözlü çözüm 8 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 38%; en az ghost geçişi 2; sıra serbestliği 50% (farklı çıkış sırası 96 (üst sınır) / en fazla 10080); en kısa çözümde kalan durum 38.
- En kısa yol: r1↗, y1↗, g1↗, b2↗, b3↗, b1↗, r2↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 4/5/4 → 3/6/3 → 2/7/2 → 1/13/2 → 1/11/1 → 1/10/1 → 1/1/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 336 farklı sıra / en fazla 40320; sıra serbestliği 55%; tek seçenekli adım 7; makro durum 44, mikro durum 755.
- Zorunlu öncelikler (her sırada): r1 → p1, y1 → p1, b1 → r2, r2 → p1, g1 → r2, b2 → p1, b3 → p1
- En erken çıkış (önce kaç blok çıkmalı): b1 4, r2 5, p1 7
- Kapılar (bölge sayısı 2):
  - e5 (Ice Door, mor, sayaç 7): bölge ?, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: p1; açıldığı anda her sırada çıkmış: b1, b2, b3, g1, r1, r2, y1; çıkmış olabilir: b1, b2, b3, g1, r1, r2, y1
  - S4 (Shutter, sayaç 4): bölge 2, bölgede arz 3 (y1, b2, b3), borç 1 (borçlu sayaç: başka bölgeden en az 1 çıkış gerekir), açılabilir: evet; ardında: p1; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b2, b3, g1, r1, y1

## L75 (a)

- uyarı: L75: genişlik 7, prototip aralığı 5–6
- uyarı: L75: yükseklik 12, prototip aralığı 6–9
- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 1 → 0 → 1 → 1 → 0 → 1 → 2 → 1 → 3 → 2 → 1 → 0 → 1 → 0 → 1 → 2 → 1 → 1 → 0 → 1 → 0 → 2 → 1 → 1 → 1
- Çözüm: b2↗, r3↗, g1→(2,4), b1↗, y1↗, r1→(2,1), g1↗, r1↗, r2↗, r5↗, p1↗, b3↗, g2→(3,8), r4↗, y2→(0,10), p2↗, r6↗, b5↗, y2↗, r7→(2,11), b4↗, r7→(1,11), g2↗, g3↗, r7↗, g4↗
- En kısa çözüm: 24 hamle (4 yer değiştirme); açgözlü çözüm 26 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 4; zorunlu hamle payı 38%; en az ghost geçişi 0; sıra serbestliği 39% (farklı çıkış sırası 3641652 (üst sınır) / en fazla 50685458503680000); en kısa çözümde kalan durum 1530.
- En kısa yol: b2↗, r3↗, g1→(2,4), b1↗, y1↗, r1→(2,1), g1↗, r1↗, r2↗, r5↗, p1↗, b3↗, y2→(0,10), p2↗, r4↗, r6↗, b5↗, y2↗, r7→(1,11), b4↗, g2↗, g3↗, r7↗, g4↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 1/3/1 → 1/5/2 → 0/5/3 → 1/15/2 → 1/11/2 → 0/17/5 → 1/18/1 → 2/28/5 → 1/17/2 → 3/3/3 → 2/4/2 → 1/9/5 → 0/13/4 → 1/26/1 → 3/59/3 → 2/53/2 → 1/45/1 → 1/38/1 → 0/54/8 → 1/49/1 → 2/63/2 → 1/47/1 → 1/31/1 → 1/22/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 3411340992 farklı sıra / en fazla 2432902008176640000; sıra serbestliği 52%; tek seçenekli adım 8; makro durum 2221, mikro durum 927267.
- Zorunlu öncelikler (her sırada): y1 → r4, y1 → r5, y1 → r6, y1 → p1, y1 → b3, r1 → r4, r1 → r5, r1 → r6, r1 → p1, r1 → b3, b1 → r4, b1 → r5, b1 → r6, b1 → p1, b1 → b3, r2 → r4, r2 → r5, r2 → r6, r2 → p1, r2 → b3, b2 → b1, b2 → r3, g1 → r4, g1 → r5, g1 → r6, g1 → p1, g1 → b3, r3 → y1, r3 → r1, r3 → r2 … (39)
- En erken çıkış (önce kaç blok çıkmalı): b1 1, r3 1, r1 2, y1 3, g1 3, r2 4, r5 7, p1 7, b3 7, r4 8, r6 8, y2 8, p2 8, g4 8, b4 8, b5 9, g2 10, g3 10, r7 13
- Kapılar (bölge sayısı 2):
  - e1 (Ice Door, sarı, sayaç 3): bölge 1, bölgede arz 4 (r1, b1, b2, r3), borç 0, açılabilir: evet; ardında: y1; açıldığı anda her sırada çıkmış: b2, r3; çıkmış olabilir: b1, b2, r1, r3
  - e2 (Ice Door, yeşil, sayaç 2): bölge 1, bölgede arz 3 (b1, b2, r3), borç 0, açılabilir: evet; ardında: g1; açıldığı anda her sırada çıkmış: b2; çıkmış olabilir: b1, b2, r3
  - e4 (Ice Door, kırmızı, sayaç 1): bölge 1, bölgede arz 1 (b2), borç 0, açılabilir: evet; ardında: r1, r2, r3; açıldığı anda her sırada çıkmış: b2; çıkmış olabilir: b2
  - e5 (Ice Door, kırmızı, sayaç 7): bölge 2, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: r4, r5, r6, r7; açıldığı anda her sırada çıkmış: b1, b2, g1, r1, r2, r3, y1; çıkmış olabilir: b1, b2, g1, r1, r2, r3, y1
  - e6 (Ice Door, mor, sayaç 7): bölge 2, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: p1, p2; açıldığı anda her sırada çıkmış: b1, b2, g1, r1, r2, r3, y1; çıkmış olabilir: b1, b2, g1, r1, r2, r3, y1
  - e7 (Ice Door, mavi, sayaç 7): bölge 2, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: b3, b4, b5; açıldığı anda her sırada çıkmış: b1, b2, g1, r1, r2, r3, y1; çıkmış olabilir: b1, b2, g1, r1, r2, r3, y1
  - e8 (Ice Door, sarı, sayaç 7): bölge 2, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: y2; açıldığı anda her sırada çıkmış: b1, b2, g1, r1, r2, r3, y1; çıkmış olabilir: b1, b2, g1, r1, r2, r3, y1
  - e9 (Ice Door, yeşil, sayaç 7): bölge 2, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: g2, g3, g4; açıldığı anda her sırada çıkmış: b1, b2, g1, r1, r2, r3, y1; çıkmış olabilir: b1, b2, g1, r1, r2, r3, y1
  - e10 (Ice Door, mavi, sayaç 7): bölge 2, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: b3, b4, b5; açıldığı anda her sırada çıkmış: b1, b2, g1, r1, r2, r3, y1; çıkmış olabilir: b1, b2, g1, r1, r2, r3, y1
