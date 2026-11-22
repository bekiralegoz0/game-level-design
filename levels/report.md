# Level raporu

Üretim: 2026-11-22T20:28:09.839Z

| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum |
|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 | a | 1 | draft | çözülebilir | 3 | 3 | hayır | 3 |
| 2 | L02 | a | 1 | draft | çözülebilir | 11 | 5 | hayır | 11 |
| 3 | L03 | a | 1 | draft | çözülebilir | 4 | 3 | hayır | 4 |
| 4 | L04 | a | 1 | draft | çözülebilir | 11 | 3 | hayır | 11 |
| 5 | L05 | a | 1 | draft | çözülebilir | 4 | 2 | evet | 4 |
| 6 | L06 | a | 1 | draft | çözülebilir | 11 | 1 | evet | 11 |
| 75 | L75 | a | 1 | draft | çözülebilir | 24 | 1 | hayır | 34 |

## L01 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗

## L02 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 4 → 5 → 4 → 4 → 3 → 2 → 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗

## L03 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1 → 1
- Çözüm: b1↗, r1↗, y1↗, g1↗

## L04 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 4 → 4 → 4 → 3 → 2 → 2 → 1 → 1 → 1
- Çözüm: r1↗, b1↗, b2↗, g1↗, r2↗, g2↗, p2↗, p1↗, y3↗, y2↗, y1↗

## L05 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 1 → 1 → 1
- Çözüm: b2↗, r1↗, b1↗, p1↗

## L06 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1 → 1
- Çözüm: r2↗, r1↗, r3↗, b1↗, g3↗, g1↗, g2↗, y2↗, y1↗, p2↗, p1↗

## L75 (a)

- uyarı: L75: genişlik 7, prototip aralığı 5–6
- uyarı: L75: yükseklik 12, prototip aralığı 6–9
- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 1 → 0 → 1 → 1 → 0 → 1 → 2 → 1 → 3 → 2 → 1 → 0 → 1 → 0 → 1 → 2 → 1 → 2 → 1 → 4 → 3 → 2 → 1
- Çözüm: b2↗, r3↗, g1→(2,4), b1↗, y1↗, r1→(2,1), g1↗, r1↗, r2↗, r5↗, p1↗, b3↗, g2→(3,8), r4↗, y2→(0,10), p2↗, r6↗, b5↗, y2↗, r7↗, g2↗, g3↗, g4↗, b4↗
