# Level raporu

Üretim: 2026-11-29T22:56:53.770Z

| Sıra | Level | Varyant | Sürüm | Durum | Sonuç | Hamle | Açılışta çıkabilen | Ghost zorunlu | Taranan durum | En kısa (hamle / yer değ.) | Karar adımı | Sıra serbestliği | Ölü uç | Sim geçme (açgözlü / dalgın 25% / rastgele / ileri bakış 2 / temkinli) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 | a | 1 | draft | çözülebilir | 3 | 3 | hayır | 3 | 3 / 0 | 0 | 100% | 0 | 100% / 100% / 14% / 100% / 100% |
| 2 | L02 | a | 1 | draft | çözülebilir | 11 | 5 | hayır | 11 | 11 / 0 | 0 | 79% | 0 | 100% / 100% / 1% / 100% / 100% |
| 3 | L03 | a | 1 | draft | çözülebilir | 4 | 3 | hayır | 4 | 4 / 0 | 0 | 56% | 0 | 100% / 100% / 3% / 100% / 100% |
| 4 | L04 | a | 1 | draft | çözülebilir | 11 | 3 | hayır | 11 | 11 / 0 | 0 | 77% | 0 | 100% / 100% / 1% / 100% / 100% |
| 5 | L05 | a | 1 | draft | çözülebilir | 4 | 2 | evet | 4 | 4 / 0 | 0 | 22% | 0 | 100% / 100% / 85% / 100% / 100% |
| 6 | L06 | a | 1 | draft | çözülebilir | 11 | 1 | evet | 11 | 11 / 0 | 0 | 18% | 0 | 100% / 86% / 0% / 100% / 100% |
| 7 | L07 | a | 1 | draft | çözülebilir | 16 | 4 | hayır | 16 | 16 / 0 | 0 | 83% | 0 | 100% / 100% / 0% / 100% / 100% |
| 7 | L07 | b | 1 | draft | çözülebilir | 17 | 5 | hayır | 27 | 17 / 1 | 1 | 83% | 0 | 100% / 100% / 0% / 100% / 100% |
| 7 | L07 | c | 1 | draft | çözülebilir | 17 | 4 | hayır | 27 | 17 / 1 | 1 | 80% | 0 | 100% / 100% / 0% / 100% / 100% |
| 8 | L08 | a | 1 | draft | çözülebilir | 7 | 2 | evet | 7 | 7 / 0 | 0 | - | ? | 100% / 100% / 5% / 100% / 100% |
| 9 | L09 | a | 1 | draft | çözülebilir | 4 | 2 | hayır | 4 | 4 / 0 | 0 | 44% | 0 | 100% / 100% / 18% / 100% / 100% |
| 10 | L10 | a | 1 | draft | çözülebilir | 8 | 5 | evet | 8 | 8 / 0 | 0 | 55% | 0 | 100% / 100% / 52% / 100% / 100% |
| 11 | L11 | a | 1 | draft | çözülebilir | 14 | 3 | evet | 29 | 14 / 2 | 2 | - | ? | 30% / 22% / 0% / 100% / 59% |
| 12 | L12 | a | 1 | draft | çözülebilir | 8 | 2 | hayır | 8 | 8 / 0 | 0 | - | ? | 91% / 94% / 0% / 100% / 94% |
| 13 | L13 | a | 1 | draft | çözülebilir | 16 | 1 | evet | 64 | 16 / 3 | 3 | - | ? | 17% / 13% / 0% / 96% / 27% |
| 75 | L75 | a | 1 | draft | çözülebilir | 26 | 1 | hayır | 135 | 24 / 4 | 4 | 52% | 0 | 88% / 74% / 0% / 100% / 100% |

## L01 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗
- En kısa çözüm: 3 hamle (0 yer değiştirme); açgözlü çözüm 3 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 33%; en az ghost geçişi 0; sıra serbestliği 100% (farklı çıkış sırası 6 / en fazla 6); en kısa çözümde kalan durum 8.
- En kısa yol: r1↗, b1↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/65/3 → 2/52/2 → 1/30/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 farklı sıra / en fazla 6; sıra serbestliği 100%; tek seçenekli adım 0; makro durum 8, mikro durum 63.
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 3 (en kısadan +0), medyan süre 3 s; ilk dokunuş b1 36%, r1 34%, y1 31%; ilk çıkış b1 36%, r1 34%, y1 31%
  - dalgın 25%: geçme 100%, medyan hamle 4 (en kısadan +1), medyan süre 5 s; ilk dokunuş b1 36%, y1 33%, r1 32%; ilk çıkış b1 35%, y1 33%, r1 32%
  - rastgele: geçme 14%, medyan hamle 24 (en kısadan +21), medyan süre 46 s, süre aşımı 172, takılma 21, kayıpta medyan çıkan 1; ilk dokunuş y1 38%, b1 33%, r1 30%; ilk çıkış y1 28%, r1 24%, b1 23%
    takılma noktaları (çıkmışken): {b1, y1} ×8, {r1, y1} ×5, {r1, b1} ×3, {b1} ×2, {y1} ×2
  - ileri bakış 2: geçme 100%, medyan hamle 3 (en kısadan +0), medyan süre 3 s; ilk dokunuş b1 36%, r1 34%, y1 31%; ilk çıkış b1 36%, r1 34%, y1 31%
  - temkinli: geçme 100%, medyan hamle 3 (en kısadan +0), medyan süre 3 s; ilk dokunuş b1 36%, r1 34%, y1 31%; ilk çıkış b1 36%, r1 34%, y1 31%

## L02 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 5 → 4 → 5 → 4 → 4 → 3 → 2 → 2 → 1 → 2 → 1
- Çözüm: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- En kısa çözüm: 11 hamle (0 yer değiştirme); açgözlü çözüm 11 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 9%; en az ghost geçişi 0; sıra serbestliği 74% (farklı çıkış sırası 91716 (üst sınır) / en fazla 4989600); en kısa çözümde kalan durum 170.
- En kısa yol: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 5/5/5 → 4/9/4 → 5/12/5 → 4/14/4 → 4/23/5 → 3/36/4 → 2/47/2 → 2/50/2 → 1/36/1 → 2/44/4 → 1/25/2
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 934764 farklı sıra / en fazla 39916800; sıra serbestliği 79%; tek seçenekli adım 0; makro durum 566, mikro durum 19278.
- En erken çıkış (önce kaç blok çıkmalı): p1 1, r2 2, b2 2, y2 2, g2 2, g1 3
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 20 s; ilk dokunuş y1 24%, r1 21%, g3 19%, p2 19%; ilk çıkış y1 24%, r1 21%, g3 19%, p2 19%
  - dalgın 25%: geçme 100%, medyan hamle 13 (en kısadan +2), medyan süre 26 s; ilk dokunuş y1 24%, b1 22%, g3 19%, p2 19%; ilk çıkış y1 24%, b1 22%, g3 19%, p2 19%
  - rastgele: geçme 1%, medyan hamle 38.5 (en kısadan +27.5), medyan süre 81 s, süre aşımı 198, takılma 21, kayıpta medyan çıkan 6; ilk dokunuş y1 24%, r1 21%, g3 19%, p2 19%; ilk çıkış y1 24%, r1 21%, g3 19%, p2 19%
    takılma noktaları (çıkmışken): {b1, y1, p2, g3} ×2, {g3} ×2, {b1, g3} ×2, {y1} ×1, {b1, y1, g3} ×1
  - ileri bakış 2: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 21 s; ilk dokunuş p2 100%; ilk çıkış p2 100%
  - temkinli: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 20 s; ilk dokunuş y1 24%, r1 21%, g3 19%, p2 19%; ilk çıkış y1 24%, r1 21%, g3 19%, p2 19%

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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş r1 36%, b1 34%, y1 31%; ilk çıkış r1 36%, b1 34%, y1 31%
  - dalgın 25%: geçme 100%, medyan hamle 5 (en kısadan +1), medyan süre 7 s; ilk dokunuş r1 36%, y1 30%, b1 30%, g1 4%; ilk çıkış y1 34%, r1 33%, b1 33%
  - rastgele: geçme 3%, medyan hamle 24.5 (en kısadan +20.5), medyan süre 49 s, süre aşımı 194, takılma 7, kayıpta medyan çıkan 1; ilk dokunuş r1 30%, y1 28%, b1 24%, g1 19%; ilk çıkış y1 25%, r1 24%, b1 22%
    takılma noktaları (çıkmışken): {b1, y1} ×3, {başlangıç} ×1, {r1} ×1, {b1, r1} ×1, {y1} ×1
  - ileri bakış 2: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş r1 36%, b1 34%, y1 31%; ilk çıkış r1 36%, b1 34%, y1 31%
  - temkinli: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş r1 36%, b1 34%, y1 31%; ilk çıkış r1 36%, b1 34%, y1 31%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 19 s; ilk dokunuş b1 36%, r1 34%, y3 31%; ilk çıkış b1 36%, r1 34%, y3 31%
  - dalgın 25%: geçme 100%, medyan hamle 14 (en kısadan +3), medyan süre 26 s; ilk dokunuş b1 37%, r1 33%, y3 31%; ilk çıkış b1 37%, r1 33%, y3 31%
  - rastgele: geçme 1%, medyan hamle 36 (en kısadan +25), medyan süre 73 s, süre aşımı 199, takılma 22, kayıpta medyan çıkan 6; ilk dokunuş b1 36%, r1 34%, y3 31%; ilk çıkış b1 36%, r1 34%, y3 31%
    takılma noktaları (çıkmışken): {r1, b1} ×4, {b1} ×3, {r1, b1, y3} ×2, {b1, y3} ×2, {y3} ×2
  - ileri bakış 2: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 19 s; ilk dokunuş y3 100%; ilk çıkış y3 100%
  - temkinli: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 19 s; ilk dokunuş b1 36%, r1 34%, y3 31%; ilk çıkış b1 36%, r1 34%, y3 31%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş b2 51%, r1 49%; ilk çıkış b2 51%, r1 49%
  - dalgın 25%: geçme 100%, medyan hamle 5 (en kısadan +1), medyan süre 6 s, takılma 1; ilk dokunuş b2 50%, r1 48%, b1 3%; ilk çıkış b2 53%, r1 47%
    takılma noktaları (çıkmışken): {başlangıç} ×1
  - rastgele: geçme 85%, medyan hamle 18 (en kısadan +14), medyan süre 30 s, süre aşımı 30, takılma 111, kayıpta medyan çıkan 2; ilk dokunuş b2 44%, r1 43%, b1 14%; ilk çıkış b2 57%, r1 42%
    takılma noktaları (çıkmışken): {b2, r1} ×48, {b2} ×25, {r1} ×24, {başlangıç} ×14
  - ileri bakış 2: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş b2 51%, r1 49%; ilk çıkış b2 51%, r1 49%
  - temkinli: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş b2 51%, r1 49%; ilk çıkış b2 51%, r1 49%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 19 s; ilk dokunuş r2 100%; ilk çıkış r2 100%
  - dalgın 25%: geçme 86%, medyan hamle 15 (en kısadan +4), medyan süre 28 s, süre aşımı 29, takılma 20, kayıpta medyan çıkan 2; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {r2} ×18, {r1, r2, r3} ×1, {r2, r3} ×1
  - rastgele: geçme 0%, süre aşımı 200, takılma 162, kayıpta medyan çıkan 2; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {r2} ×138, {r1, r2} ×18, {r1, r2, r3} ×3, {r2, r3} ×3
  - ileri bakış 2: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 19 s; ilk dokunuş r2 100%; ilk çıkış r2 100%
  - temkinli: geçme 100%, medyan hamle 11 (en kısadan +0), medyan süre 19 s; ilk dokunuş r2 100%; ilk çıkış r2 100%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 16 (en kısadan +0), medyan süre 33 s; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
  - dalgın 25%: geçme 100%, medyan hamle 20 (en kısadan +4), medyan süre 44 s; ilk dokunuş b1 27%, g5 25%, r1 25%, p2 24%; ilk çıkış b1 27%, g5 25%, r1 25%, p2 24%
  - rastgele: geçme 0%, süre aşımı 200, takılma 21, kayıpta medyan çıkan 7; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
    takılma noktaları (çıkmışken): {r1, b1, p2} ×2, {r1, b1} ×2, {r1, r2, g4, g5, p2} ×1, {b1, p2} ×1, {b1, g4, p2} ×1
  - ileri bakış 2: geçme 100%, medyan hamle 16 (en kısadan +0), medyan süre 34 s; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
  - temkinli: geçme 100%, medyan hamle 16 (en kısadan +0), medyan süre 33 s; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 18 (en kısadan +1), medyan süre 39 s; ilk dokunuş y2 24%, r1 21%, p2 19%, g5 19%; ilk çıkış y2 24%, r1 21%, p2 19%, g5 19%
  - dalgın 25%: geçme 100%, medyan hamle 23 (en kısadan +6), medyan süre 50 s; ilk dokunuş y2 24%, b1 22%, p2 19%, g5 19%; ilk çıkış y2 24%, b1 22%, p2 19%, g5 19%
  - rastgele: geçme 0%, süre aşımı 200, takılma 16, kayıpta medyan çıkan 8; ilk dokunuş y2 24%, r1 21%, p2 19%, g5 19%; ilk çıkış y2 24%, r1 21%, p2 19%, g5 19%
    takılma noktaları (çıkmışken): {p2} ×2, {p1, y1, g4, y2, g5, p2} ×1, {b1, b2, y2, p2} ×1, {r1, b1, p1, g5} ×1, {r1, p1, g4, y2, g5, p2} ×1
  - ileri bakış 2: geçme 100%, medyan hamle 17 (en kısadan +0), medyan süre 37 s; ilk dokunuş y2 24%, r1 21%, p2 19%, g5 19%; ilk çıkış y2 24%, r1 21%, p2 19%, g5 19%
  - temkinli: geçme 100%, medyan hamle 17 (en kısadan +0), medyan süre 36 s; ilk dokunuş y2 24%, r1 21%, p2 19%, g5 19%; ilk çıkış y2 24%, r1 21%, p2 19%, g5 19%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 18 (en kısadan +1), medyan süre 38 s; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
  - dalgın 25%: geçme 100%, medyan hamle 23 (en kısadan +6), medyan süre 50 s; ilk dokunuş b1 27%, g5 25%, r1 25%, p2 24%; ilk çıkış b1 27%, g5 25%, r1 25%, p2 24%
  - rastgele: geçme 0%, süre aşımı 200, takılma 20, kayıpta medyan çıkan 7; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
    takılma noktaları (çıkmışken): {r1, b1} ×2, {r1, r2, g4, g5, p2} ×1, {b1, p2} ×1, {b1, g4, p2} ×1, {p1, g5, p2} ×1
  - ileri bakış 2: geçme 100%, medyan hamle 17 (en kısadan +0), medyan süre 35 s; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
  - temkinli: geçme 100%, medyan hamle 17 (en kısadan +0), medyan süre 36 s; ilk dokunuş r1 26%, b1 26%, g5 26%, p2 24%; ilk çıkış r1 26%, b1 26%, g5 26%, p2 24%
- Kapılar (bölge sayısı 1):
  - e6 (Ice Door, mavi, sayaç 6): bölge 1, bölgede arz 15 (r1, g1, b1, r2, g2, b2, b3, r3, g3, p1, y1, g4, y2, g5, p2), borç 0, açılabilir: evet; ardında: b4; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b1, b2, b3, g1, g2, g3, g4, g5, p1, p2, r1, r2, r3, y1, y2

## L08 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 1 → 1 → 1 → 1 → 1 → 1
- Çözüm: r1↗, r4↗, b1↗, b2↗, r2↗, r3↗, g1↗
- En kısa çözüm: 7 hamle (0 yer değiştirme); açgözlü çözüm 7 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 43%; en az ghost geçişi 3; sıra serbestliği 16% (farklı çıkış sırası 4 / en fazla 5040); en kısa çözümde kalan durum 11.
- En kısa yol: r1↗, r4↗, b1↗, b2↗, r2↗, r3↗, g1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 2/14/3 → 1/11/3 → 1/15/2 → 1/6/1 → 1/9/2 → 1/9/1 → 1/1/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): tarama eksik farklı sıra / en fazla 1; sıra serbestliği -; tek seçenekli adım 0; makro durum 0, mikro durum 0.
- En erken çıkış (önce kaç blok çıkmalı): r3 çıkamıyor, r1 çıkamıyor, r2 çıkamıyor, b2 çıkamıyor, b1 çıkamıyor, g1 çıkamıyor, r4 çıkamıyor
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 7 (en kısadan +0), medyan süre 8 s; ilk dokunuş r1 51%, r4 49%; ilk çıkış r1 51%, r4 49%
  - dalgın 25%: geçme 100%, medyan hamle 8 (en kısadan +1), medyan süre 11 s; ilk dokunuş r1 50%, r4 45%, b1 6%; ilk çıkış r1 55%, r4 44%, b1 2%
  - rastgele: geçme 5%, medyan hamle 19 (en kısadan +12), medyan süre 33 s, süre aşımı 191, takılma 42, kayıpta medyan çıkan 3; ilk dokunuş r1 46%, r4 29%, b1 25%; ilk çıkış r1 52%, r4 27%, b1 17%, b2 1%
    takılma noktaları (çıkmışken): {başlangıç} ×18, {r1} ×7, {r4} ×4, {r1, b1, r4} ×4, {r1, b1} ×3
  - ileri bakış 2: geçme 100%, medyan hamle 7 (en kısadan +0), medyan süre 9 s; ilk dokunuş r4 100%; ilk çıkış r4 100%
  - temkinli: geçme 100%, medyan hamle 7 (en kısadan +0), medyan süre 8 s; ilk dokunuş r1 51%, r4 49%; ilk çıkış r1 51%, r4 49%
- Kapılar (bölge sayısı 2):
  - e4 (Ice Door, yeşil, sayaç 6): bölge ?, bölgede arz 0 (yok), borç 6 (borçlu sayaç: başka bölgeden en az 6 çıkış gerekir), açılabilir: HAYIR; ardında: g1; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: yok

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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş r1 51%, b1 49%; ilk çıkış r1 51%, b1 49%
  - dalgın 25%: geçme 100%, medyan hamle 5 (en kısadan +1), medyan süre 6 s; ilk dokunuş r1 51%, b1 49%; ilk çıkış b1 53%, r1 48%
  - rastgele: geçme 18%, medyan hamle 27 (en kısadan +23), medyan süre 48 s, süre aşımı 165, takılma 105, kayıpta medyan çıkan 2; ilk dokunuş r1 51%, b1 49%; ilk çıkış b1 48%, r1 45%
    takılma noktaları (çıkmışken): {b1} ×37, {r1} ×25, {başlangıç} ×22, {r1, b1, y1} ×11, {r1, b1, g1} ×5
  - ileri bakış 2: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş r1 51%, b1 49%; ilk çıkış r1 51%, b1 49%
  - temkinli: geçme 100%, medyan hamle 4 (en kısadan +0), medyan süre 5 s; ilk dokunuş r1 51%, b1 49%; ilk çıkış r1 51%, b1 49%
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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 100%, medyan hamle 8 (en kısadan +0), medyan süre 12 s; ilk dokunuş g1 24%, r1 21%, b3 19%, b2 19%; ilk çıkış g1 24%, r1 21%, b3 19%, b2 19%
  - dalgın 25%: geçme 100%, medyan hamle 9 (en kısadan +1), medyan süre 14 s, takılma 1; ilk dokunuş g1 24%, y1 22%, b3 19%, b2 19%; ilk çıkış g1 24%, y1 22%, b3 19%, b2 19%
    takılma noktaları (çıkmışken): {r1, y1, g1, b2, b3} ×1
  - rastgele: geçme 52%, medyan hamle 29 (en kısadan +21), medyan süre 55 s, süre aşımı 96, takılma 127, kayıpta medyan çıkan 5; ilk dokunuş g1 24%, r1 21%, b3 19%, b2 19%; ilk çıkış g1 24%, r1 21%, b3 19%, b2 19%
    takılma noktaları (çıkmışken): {r1, y1, g1, b2, b3} ×52, {r1, y1, b1, g1, b2, b3} ×26, {r1, y1, g1, b3} ×9, {r1, y1, g1, b2} ×6, {r1, g1, b2, b3} ×5
  - ileri bakış 2: geçme 100%, medyan hamle 8 (en kısadan +0), medyan süre 12 s; ilk dokunuş g1 24%, r1 21%, b3 19%, b2 19%; ilk çıkış g1 24%, r1 21%, b3 19%, b2 19%
  - temkinli: geçme 100%, medyan hamle 8 (en kısadan +0), medyan süre 12 s; ilk dokunuş g1 24%, r1 21%, b3 19%, b2 19%; ilk çıkış g1 24%, r1 21%, b3 19%, b2 19%
- Kapılar (bölge sayısı 2):
  - e5 (Ice Door, mor, sayaç 7): bölge ?, bölgede arz 0 (yok), borç 7 (borçlu sayaç: başka bölgeden en az 7 çıkış gerekir), açılabilir: evet; ardında: p1; açıldığı anda her sırada çıkmış: b1, b2, b3, g1, r1, r2, y1; çıkmış olabilir: b1, b2, b3, g1, r1, r2, y1
  - S4 (Shutter, sayaç 4): bölge 2, bölgede arz 3 (y1, b2, b3), borç 1 (borçlu sayaç: başka bölgeden en az 1 çıkış gerekir), açılabilir: evet; ardında: p1; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: b2, b3, g1, r1, y1

## L11 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 3 → 2 → 1 → 3 → 2 → 1 → 0 → 1 → 2 → 1 → 0 → 1 → 1 → 1
- Çözüm: r1↗, b4↗, b5↗, g1↗, r2↗, y1↗, b3→(0,0), r3↗, b3↗, b2↗, g2→(4,6), b1↗, g2↗, p1↗
- En kısa çözüm: 14 hamle (2 yer değiştirme); açgözlü çözüm 14 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 2; zorunlu hamle payı 64%; en az ghost geçişi 2; sıra serbestliği 21% (farklı çıkış sırası 48 (üst sınır) / en fazla 119750400); en kısa çözümde kalan durum 25.
- En kısa yol: r1↗, b4↗, b5↗, g1↗, r2↗, y1↗, b3→(0,0), r3↗, b3↗, b2↗, g2→(4,6), b1↗, g2↗, p1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 3/3/3 → 2/5/2 → 1/6/1 → 3/8/3 → 2/9/2 → 1/10/2 → 0/8/1 → 1/12/1 → 2/19/1 → 1/8/1 → 0/10/1 → 1/16/1 → 1/13/1 → 1/1/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): tarama eksik farklı sıra / en fazla 1; sıra serbestliği -; tek seçenekli adım 0; makro durum 0, mikro durum 0.
- En erken çıkış (önce kaç blok çıkmalı): g1 çıkamıyor, b1 çıkamıyor, g2 çıkamıyor, r1 çıkamıyor, r2 çıkamıyor, b2 çıkamıyor, y1 çıkamıyor, b3 çıkamıyor, p1 çıkamıyor, r3 çıkamıyor, b4 çıkamıyor, b5 çıkamıyor
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 30%, medyan hamle 22 (en kısadan +8), medyan süre 39 s, süre aşımı 141, takılma 55, kayıpta medyan çıkan 8; ilk dokunuş b4 36%, r1 34%, b5 31%; ilk çıkış b4 36%, r1 34%, b5 31%
    takılma noktaları (çıkmışken): {g1, b1, g2, r1, r2, b2, y1, r3, b4, b5} ×37, {g1, r1, r2, b2, y1, b3, b4, b5} ×6, {g1, r1, r2, b2, y1, b3, r3, b4, b5} ×5, {g1, r1, r2, y1, b4, b5} ×4, {g1, r1, r2, b2, y1, r3, b4, b5} ×2
  - dalgın 25%: geçme 22%, medyan hamle 24 (en kısadan +10), medyan süre 48 s, süre aşımı 157, takılma 66, kayıpta medyan çıkan 9; ilk dokunuş b4 37%, r1 33%, b5 31%; ilk çıkış b4 37%, r1 33%, b5 31%
    takılma noktaları (çıkmışken): {g1, b1, g2, r1, r2, b2, y1, r3, b4, b5} ×39, {g1, r1, r2, b2, y1, b3, r3, b4, b5} ×11, {g1, r1, r2, y1, b4, b5} ×8, {g1, r1, r2, b2, y1, b3, b4, b5} ×3, {g1, b1, r1, r2, b2, y1, r3, b4, b5} ×2
  - rastgele: geçme 0%, süre aşımı 200, takılma 79, kayıpta medyan çıkan 6; ilk dokunuş b4 36%, r1 34%, b5 31%; ilk çıkış b4 36%, r1 34%, b5 31%
    takılma noktaları (çıkmışken): {b4, b5} ×15, {r1, b4} ×14, {g1, r1, r2, y1, b4, b5} ×11, {g1, r1, y1, b4, b5} ×7, {r1, r2, y1, b4, b5} ×6
  - ileri bakış 2: geçme 100%, medyan hamle 14 (en kısadan +0), medyan süre 23 s; ilk dokunuş b4 36%, r1 34%, b5 31%; ilk çıkış b4 36%, r1 34%, b5 31%
  - temkinli: geçme 59%, medyan hamle 14 (en kısadan +0), medyan süre 23 s, süre aşımı 83, takılma 83, kayıpta medyan çıkan 10; ilk dokunuş b4 36%, r1 34%, b5 31%; ilk çıkış b4 36%, r1 34%, b5 31%
    takılma noktaları (çıkmışken): {g1, b1, g2, r1, r2, b2, y1, r3, b4, b5} ×83
- Kapılar (bölge sayısı 2):
  - e7 (Ice Door, mor, sayaç 11): bölge ?, bölgede arz 0 (yok), borç 11 (borçlu sayaç: başka bölgeden en az 11 çıkış gerekir), açılabilir: HAYIR; ardında: p1; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: yok
  - e8 (Ice Door, sarı, sayaç 3): bölge 1, bölgede arz 0 (yok), borç 3 (borçlu sayaç: başka bölgeden en az 3 çıkış gerekir), açılabilir: HAYIR; ardında: y1; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: yok
  - S3 (Shutter, sayaç 3): bölge 2, bölgede arz 0 (yok), borç 3 (borçlu sayaç: başka bölgeden en az 3 çıkış gerekir), açılabilir: HAYIR; ardında: g1, r2; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: yok

## L12 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 2 → 2 → 2 → 3 → 1 → 2 → 1 → 1
- Çözüm: b1↗, y2↗, g1↗, g2↗, b2↗, y1↗, r1↗, r2↗
- En kısa çözüm: 8 hamle (0 yer değiştirme); açgözlü çözüm 8 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 0; zorunlu hamle payı 25%; en az ghost geçişi 0; sıra serbestliği 50% (farklı çıkış sırası 144 (üst sınır) / en fazla 20160); en kısa çözümde kalan durum 51.
- En kısa yol: b1↗, y2↗, g1↗, g2↗, b2↗, y1↗, r1↗, r2↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 2/62/4 → 2/68/4 → 2/80/4 → 3/88/7 → 1/72/3 → 2/63/4 → 1/39/1 → 1/24/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): tarama eksik farklı sıra / en fazla 1; sıra serbestliği -; tek seçenekli adım 0; makro durum 0, mikro durum 0.
- En erken çıkış (önce kaç blok çıkmalı): y2 çıkamıyor, r2 çıkamıyor, g1 çıkamıyor, g2 çıkamıyor, b1 çıkamıyor, y1 çıkamıyor, r1 çıkamıyor, b2 çıkamıyor
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 91%, medyan hamle 8 (en kısadan +0), medyan süre 13 s, süre aşımı 19, kayıpta medyan çıkan 6; ilk dokunuş b1 51%, b2 49%; ilk çıkış b1 51%, b2 49%
  - dalgın 25%: geçme 94%, medyan hamle 11 (en kısadan +3), medyan süre 20 s, süre aşımı 13, kayıpta medyan çıkan 6; ilk dokunuş b2 45%, b1 41%, g2 7%, y1 6%; ilk çıkış b2 54%, b1 45%, r1 2%
  - rastgele: geçme 0%, süre aşımı 200, takılma 4, kayıpta medyan çıkan 1; ilk dokunuş y1 31%, b2 26%, g2 20%, b1 14%; ilk çıkış b2 26%, b1 18%, r1 11%, g2 2%
    takılma noktaları (çıkmışken): {başlangıç} ×2, {b2} ×1, {b1} ×1
  - ileri bakış 2: geçme 100%, medyan hamle 8 (en kısadan +0), medyan süre 14 s; ilk dokunuş b2 100%; ilk çıkış b2 100%
  - temkinli: geçme 94%, medyan hamle 8 (en kısadan +0), medyan süre 13 s, süre aşımı 12, kayıpta medyan çıkan 6; ilk dokunuş b1 51%, b2 49%; ilk çıkış b1 51%, b2 49%

## L13 (a)

- Seçenek eğrisi (her hamleden önce çıkabilen blok): 1 → 2 → 1 → 2 → 0 → 0 → 1 → 3 → 1 → 1 → 0 → 1 → 2 → 1 → 1 → 1
- Çözüm: r2↗, b2↗, r3↗, b5↗, b4→(3,0), b6→(3,2), g1↗, b1↗, r4↗, b4↗, b3→(0,3), r1↗, b3↗, r5↗, b6↗, y1↗
- En kısa çözüm: 16 hamle (3 yer değiştirme); açgözlü çözüm 16 hamle. Çıkışlar her zaman güvenlidir; karar noktaları yalnız yer değiştirme adımlarıdır.
- Karar adımı (çıkış yokken yer değiştirme): 3; zorunlu hamle payı 38%; en az ghost geçişi 2; sıra serbestliği 10% (farklı çıkış sırası 8 (üst sınır) / en fazla 1556755200); en kısa çözümde kalan durum 246.
- En kısa yol: r2↗, b2↗, r3↗, b5↗, b4→(3,0), b6→(3,2), g1↗, b4↗, r4↗, b6↗, r5↗, b1↗, b3→(0,3), r1↗, b3↗, y1↗
- Adım seçenekleri (çıkabilen blok / toplam hamle / en kısada kalan): 1/1/1 → 2/4/1 → 1/11/2 → 2/8/1 → 0/7/2 → 0/13/2 → 1/16/1 → 3/31/6 → 1/34/2 → 2/25/7 → 1/24/5 → 2/15/15 → 0/13/13 → 1/16/1 → 1/17/2 → 1/1/1
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): tarama eksik farklı sıra / en fazla 1; sıra serbestliği -; tek seçenekli adım 0; makro durum 0, mikro durum 0.
- En erken çıkış (önce kaç blok çıkmalı): b1 çıkamıyor, r1 çıkamıyor, r2 çıkamıyor, r3 çıkamıyor, b2 çıkamıyor, b3 çıkamıyor, b4 çıkamıyor, b5 çıkamıyor, g1 çıkamıyor, y1 çıkamıyor, r4 çıkamıyor, b6 çıkamıyor, r5 çıkamıyor
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 17%, medyan hamle 29 (en kısadan +13), medyan süre 56 s, süre aşımı 167, takılma 137, kayıpta medyan çıkan 2; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {b1, r2} ×102, {b1, r2, r3, b2} ×27, {r2, r3, b2, b5} ×8
  - dalgın 25%: geçme 13%, medyan hamle 28 (en kısadan +12), medyan süre 55 s, süre aşımı 174, takılma 148, kayıpta medyan çıkan 2; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {b1, r2} ×103, {b1, r2, r3, b2} ×29, {r2, r3, b2, b5} ×16
  - rastgele: geçme 0%, süre aşımı 200, takılma 171, kayıpta medyan çıkan 2; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {b1, r2} ×99, {r2, b2} ×33, {b1, r2, r3, b2} ×17, {r2, r3, b2, b5} ×11, {r2} ×6
  - ileri bakış 2: geçme 96%, medyan hamle 17 (en kısadan +1), medyan süre 28 s, süre aşımı 8, takılma 8, kayıpta medyan çıkan 10; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {b1, r2, r3, b2} ×8
  - temkinli: geçme 27%, medyan hamle 19 (en kısadan +3), medyan süre 32 s, süre aşımı 147, takılma 125, kayıpta medyan çıkan 2; ilk dokunuş r2 100%; ilk çıkış r2 100%
    takılma noktaları (çıkmışken): {b1, r2} ×102, {b1, r2, r3, b2} ×23
- Kapılar (bölge sayısı 2):
  - e6 (Ice Door, sarı, sayaç 12): bölge ?, bölgede arz 0 (yok), borç 12 (borçlu sayaç: başka bölgeden en az 12 çıkış gerekir), açılabilir: HAYIR; ardında: y1; açıldığı anda her sırada çıkmış: yok; çıkmış olabilir: yok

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
- Simüle oyuncular (200 koşu, süre modeli varsayılan):
  - açgözlü: geçme 88%, medyan hamle 35 (en kısadan +11), medyan süre 76 s, süre aşımı 25, kayıpta medyan çıkan 15; ilk dokunuş b2 100%; ilk çıkış b2 100%
  - dalgın 25%: geçme 74%, medyan hamle 41 (en kısadan +17), medyan süre 93 s, süre aşımı 52, takılma 8, kayıpta medyan çıkan 15; ilk dokunuş b2 84%, y1 10%, r3 7%; ilk çıkış b2 100%
    takılma noktaları (çıkmışken): {y1, b1, b2, r3} ×3, {b2, r3} ×2, {y1, r1, b1, r2, b2, g1, r3, r4, g2, r5, g3, r6, p1, b3} ×1, {başlangıç} ×1, {y1, r1, b1, r2, b2, g1, r3, r5, p1, b3} ×1
  - rastgele: geçme 0%, süre aşımı 200, takılma 92, kayıpta medyan çıkan 4; ilk dokunuş b2 36%, y1 34%, r3 31%; ilk çıkış b2 99%, b1 2%
    takılma noktaları (çıkmışken): {başlangıç} ×19, {b2, r3} ×18, {b2} ×12, {b1, b2, r3} ×12, {y1, r1, b1, b2, g1, r3} ×10
  - ileri bakış 2: geçme 100%, medyan hamle 24 (en kısadan +0), medyan süre 49 s; ilk dokunuş b2 100%; ilk çıkış b2 100%
  - temkinli: geçme 100%, medyan hamle 24 (en kısadan +0), medyan süre 50 s; ilk dokunuş b2 100%; ilk çıkış b2 100%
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
