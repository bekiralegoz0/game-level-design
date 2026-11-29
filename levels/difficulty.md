# Zorluk raporu

Üretim: 2026-11-29T22:56:21.578Z. Ağırlıklar: varsayılan. Simülasyon: ajan başına 200 koşu. Gerçek veri: analysis/levels.csv.

İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost ya da Flip Door olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.

| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 a v1 | 0.9 | 1 | 1* (n=2) | 3 / 0 | 3 | 100% | 0 | - | - | 17.4× | 100% / 14% | tamam |
| 2 | L02 a v1 | 1.0 | 1 | -* (n=1) | 11 / 0 | 5 | 79% | 0 | - | - | 4.6× | 100% / 1% | tamam |
| 3 | L03 a v1 | 1.4 | 1 | - | 4 / 0 | 3 | 56% | 0 | - | - | 11.8× | 100% / 3% | tamam |
| 4 | L04 a v1 | 1.5 | 1 | - | 11 / 0 | 3 | 77% | 0 | - | - | 4.7× | 100% / 1% | tamam |
| 5 | L05 a v1 | 2.6 | 1 | - | 4 / 0 | 2 | 22% | 0 | zorunlu (2 geçiş) | - | 13.0× | 100% / 85% | tamam |
| 6 | L06 a v1 | 3.6 | 2 | - | 11 / 0 | 1 | 18% | 0 | zorunlu (4 geçiş) | - | 6.4× | 86% / 0% | tamam |
| 7 | L07 a v1 | 1.7 | - | - | 16 / 0 | 4 | 83% | 0 | var | - | 3.9× | 100% / 0% | tamam |
| 7 | L07 b v1 | 2.3 | - | - | 17 / 1 | 5 | 83% | 1 | var | - | 3.5× | 100% / 0% | tamam |
| 7 | L07 c v1 | 2.5 | - | - | 17 / 1 | 4 | 80% | 1 | - | - | 3.7× | 100% / 0% | tamam |
| 8 | L08 a v1 | 2.8 | 1 | - | 7 / 0 | 2 | 16% | 0 | zorunlu (3 geçiş) | 0% | 4.8× | 100% / 5% | tamam |
| 9 | L09 a v1 | 1.6 | 1 | - | 4 / 0 | 2 | 44% | 0 | - | - | 13.0× | 100% / 18% | tamam |
| 10 | L10 a v1 | 2.0 | 2 | - | 8 / 0 | 5 | 55% | 0 | zorunlu (2 geçiş) | - | 6.0× | 100% / 52% | tamam |
| 11 | L11 a v1 | 5.8 | 3 | - | 14 / 2 | 3 | 21% | 2 | zorunlu (2 geçiş) | 25% | 2.9× | 22% / 0% | tamam |
| 12 | L12 a v1 | 1.8 | 1 | - | 8 / 0 | 2 | 50% | 0 | var | 0% | 5.0× | 94% / 0% | kilit payı kestirim |
| 13 | L13 a v1 | 6.3 | 3 | - | 16 / 3 | 1 | 10% | 3 | zorunlu (2 geçiş) | 0% | 2.9× | 13% / 0% | kilit payı kestirim |
| 75 | L75 a v1 | 5.9 | - | -* (n=2) | 24 / 4 | 1 | 52% | 4 | - | - | 2.5× | 74% / 0% | tamam |

Gerçek medyan deneme: `analysis/levels.csv` içinden; * küçük örneklem (10 oyuncudan az). Süre oranı = süre limiti / en kısa çözümün süre modeliyle tahmini süresi.

## Özellikler ve ağırlıklar

| Özellik | Ağırlık | Tanım | Formül |
|---|---|---|---|
| moves | 0.07 | En kısa çözüm uzunluğu | (M − 3) / 21 |
| repo | 0.13 | Yer değiştirme sayısı | k* / 4 |
| openers | 0.09 | Açılışta çıkabilen azlığı | 1 − (açılışta çıkabilen − 1) / 4 |
| decision | 0.09 | Karar adımı sayısı | karar adımı / 6 |
| options | 0.07 | Karar adımında yanlış seçenek payı | ortalama (1 − en kısada kalan / toplam seçenek) |
| freedom | 0.07 | Sıra kısıtlılığı | 1 − sıra serbestliği |
| gates | 0.05 | Kapı sayısı ve borcu | 0,5 × kapı / 5 + 0,5 × [borç > 0] |
| ghost | 0.09 | Ghost zorunluluğu | zorunlu: 0,6 + 0,2 × min(2, en az geçiş); yalnız en kısada: 0,3 |
| time | 0.07 | Süre baskısı | (tahmini süre / limit − 0,2) / 0,8 |
| sim | 0.11 | Dalgın oyuncu kaybı | 1 − dalgın geçme |
| random | 0.05 | Rastgele oyuncu kaybı | 1 − rastgele geçme |
| lock | 0.10 | Kilit payı | kilit payı / 0,6 |

## L01 (a) v1 — indeks 0.9

- Bölüm: isinma; niyet: Sürüklemeyi, köşe dönmeyi ve bloğu kendi rengindeki çıkışa itmeyi öğretir.
- Özellikler (değer × ağırlık = katkı): moves 0.00×0.07=0.00; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.00×0.07=0.00; gates 0.00×0.05=0.00; ghost 0.00×0.09=0.00; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.86×0.05=0.46; lock 0.00×0.10=0.00
- En kısa çözüm: 3 hamle (0 yer değiştirme), tahmini süre 3 s / limit 60 s; zorunlu hamle payı 33%; en az ghost geçişi 0.
- En kısa yol: r1↗, b1↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 / 6; serbestlik 100%; zorunlu öncelik 0; ölü uç 0.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 3 (+0), medyan süre 3 s; ilk dokunuş b1 36%, r1 34%, y1 31%
  - dalgın 25%: geçme 100%, medyan hamle 4 (+1), medyan süre 5 s; ilk dokunuş b1 36%, y1 33%, r1 32%
  - rastgele: geçme 14%, medyan hamle 24 (+21), medyan süre 46 s, süre aşımı 172, takılma 21; ilk dokunuş y1 38%, b1 33%, r1 30%; takılma noktaları {b1, y1}×8 {r1, y1}×5 {r1, b1}×3
  - ileri bakış 2: geçme 100%, medyan hamle 3 (+0), medyan süre 3 s; ilk dokunuş b1 36%, r1 34%, y1 31%
  - temkinli: geçme 100%, medyan hamle 3 (+0), medyan süre 3 s; ilk dokunuş b1 36%, r1 34%, y1 31%
- Gerçek veri (v1): 2 oyuncu, medyan deneme 1, ilk denemede geçme 50% (küçük örneklem).
- Motor: en kısa solved (4 durum, tarama tam, 7 ms); sıra complete (8 makro, 63 mikro, 0 ms); sim 40 ms.

## L02 (a) v1 — indeks 1.0

- Bölüm: isinma; niyet: Tam dolu tahtada sıra fikrini öğretir: önce çıkışa komşu bloklar, sonra arkadakiler.
- Özellikler (değer × ağırlık = katkı): moves 0.38×0.07=0.27; repo 0.00×0.13=0.00; openers 0.00×0.09=0.00; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.21×0.07=0.15; gates 0.00×0.05=0.00; ghost 0.00×0.09=0.00; time 0.02×0.07=0.01; sim 0.00×0.11=0.00; random 0.99×0.05=0.53; lock 0.00×0.10=0.00
- En kısa çözüm: 11 hamle (0 yer değiştirme), tahmini süre 19 s / limit 90 s; zorunlu hamle payı 9%; en az ghost geçişi 0.
- En kısa yol: r1↗, b1↗, y1↗, r2↗, b2↗, y2↗, p2↗, p1↗, g3↗, g1↗, g2↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 934764 / 39916800; serbestlik 79%; zorunlu öncelik 0; ölü uç 0.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 11 (+0), medyan süre 20 s; ilk dokunuş y1 24%, r1 21%, g3 19%
  - dalgın 25%: geçme 100%, medyan hamle 13 (+2), medyan süre 26 s; ilk dokunuş y1 24%, b1 22%, g3 19%
  - rastgele: geçme 1%, medyan hamle 38.5 (+27.5), medyan süre 81 s, süre aşımı 198, takılma 21; ilk dokunuş y1 24%, r1 21%, g3 19%; takılma noktaları {b1, y1, p2, g3}×2 {g3}×2 {b1, g3}×2
  - ileri bakış 2: geçme 100%, medyan hamle 11 (+0), medyan süre 21 s; ilk dokunuş p2 100%
  - temkinli: geçme 100%, medyan hamle 11 (+0), medyan süre 20 s; ilk dokunuş y1 24%, r1 21%, g3 19%
- Gerçek veri (v1): 1 oyuncu, medyan deneme -, ilk denemede geçme 0% (küçük örneklem).
- Motor: en kısa solved (12 durum, tarama tam, 7 ms); sıra complete (566 makro, 19278 mikro, 36 ms); sim 46 ms.

## L03 (a) v1 — indeks 1.4

- Bölüm: isinma; niyet: Ice Door tanıtımı: boşaltılmış tahtada, üç blok çıkınca açılan tek bir Ice Door.
- Özellikler (değer × ağırlık = katkı): moves 0.05×0.07=0.03; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.44×0.07=0.31; gates 0.10×0.05=0.05; ghost 0.00×0.09=0.00; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 4 hamle (0 yer değiştirme), tahmini süre 5 s / limit 60 s; zorunlu hamle payı 50%; en az ghost geçişi 0.
- En kısa yol: b1↗, r1↗, y1↗, g1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 / 24; serbestlik 56%; zorunlu öncelik 3; ölü uç 0.
- Kapılar (1 bölge):
  - e4 (Ice Door, yeşil, sayaç 3): bölgede arz 3, borç 0, açılabilir evet; ardında g1; açıldığında her sırada çıkmış b1, r1, y1
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş r1 36%, b1 34%, y1 31%
  - dalgın 25%: geçme 100%, medyan hamle 5 (+1), medyan süre 7 s; ilk dokunuş r1 36%, y1 30%, b1 30%
  - rastgele: geçme 3%, medyan hamle 24.5 (+20.5), medyan süre 49 s, süre aşımı 194, takılma 7; ilk dokunuş r1 30%, y1 28%, b1 24%; takılma noktaları {b1, y1}×3 {başlangıç}×1 {r1}×1
  - ileri bakış 2: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş r1 36%, b1 34%, y1 31%
  - temkinli: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş r1 36%, b1 34%, y1 31%
- Motor: en kısa solved (5 durum, tarama tam, 10 ms); sıra complete (9 makro, 4598 mikro, 14 ms); sim 36 ms.

## L04 (a) v1 — indeks 1.5

- Bölüm: isinma; niyet: Tam dolu tahtada iki Ice Door: sayaçların sırayı nasıl belirlediğini gösterir.
- Özellikler (değer × ağırlık = katkı): moves 0.38×0.07=0.27; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.23×0.07=0.17; gates 0.20×0.05=0.11; ghost 0.00×0.09=0.00; time 0.02×0.07=0.01; sim 0.00×0.11=0.00; random 0.99×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 11 hamle (0 yer değiştirme), tahmini süre 19 s / limit 90 s; zorunlu hamle payı 27%; en az ghost geçişi 0.
- En kısa yol: r1↗, b1↗, b2↗, g1↗, r2↗, g2↗, p2↗, p1↗, y3↗, y2↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 682344 / 39916800; serbestlik 77%; zorunlu öncelik 0; ölü uç 0.
- Kapılar (1 bölge):
  - e3 (Ice Door, yeşil, sayaç 3): bölgede arz 9, borç 0, açılabilir evet; ardında g1, g2; açıldığında her sırada çıkmış yok
  - e4 (Ice Door, mor, sayaç 2): bölgede arz 4, borç 0, açılabilir evet; ardında p1, p2; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 11 (+0), medyan süre 19 s; ilk dokunuş b1 36%, r1 34%, y3 31%
  - dalgın 25%: geçme 100%, medyan hamle 14 (+3), medyan süre 26 s; ilk dokunuş b1 37%, r1 33%, y3 31%
  - rastgele: geçme 1%, medyan hamle 36 (+25), medyan süre 73 s, süre aşımı 199, takılma 22; ilk dokunuş b1 36%, r1 34%, y3 31%; takılma noktaları {r1, b1}×4 {b1}×3 {r1, b1, y3}×2
  - ileri bakış 2: geçme 100%, medyan hamle 11 (+0), medyan süre 19 s; ilk dokunuş y3 100%
  - temkinli: geçme 100%, medyan hamle 11 (+0), medyan süre 19 s; ilk dokunuş b1 36%, r1 34%, y3 31%
- Motor: en kısa solved (12 durum, tarama tam, 6 ms); sıra complete (697 makro, 29547 mikro, 40 ms); sim 48 ms.

## L05 (a) v1 — indeks 2.6

- Bölüm: tanitim; niyet: Ghost tanıtımı: iki bölmeyi yalnızca hayalet bağlar. Soldaki kırmızı blok tek sürüklemeyle hayaletin içinden geçip sağdaki çıkıştan çıkar.
- Özellikler (değer × ağırlık = katkı): moves 0.05×0.07=0.03; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.78×0.07=0.56; gates 0.60×0.05=0.32; ghost 1.00×0.09=0.90; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.15×0.05=0.08; lock 0.00×0.10=0.00
- En kısa çözüm: 4 hamle (0 yer değiştirme), tahmini süre 5 s / limit 60 s; zorunlu hamle payı 75%; en az ghost geçişi 2.
- En kısa yol: b2↗, r1↗, b1↗, p1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 2 / 24; serbestlik 22%; zorunlu öncelik 3; ölü uç 0.
- Kapılar (2 bölge):
  - e3 (Ice Door, mor, sayaç 3): bölgede arz 0, borç 3, açılabilir evet; ardında p1; açıldığında her sırada çıkmış b1, b2, r1
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş b2 51%, r1 49%
  - dalgın 25%: geçme 100%, medyan hamle 5 (+1), medyan süre 6 s, takılma 1; ilk dokunuş b2 50%, r1 48%, b1 3%; takılma noktaları {başlangıç}×1
  - rastgele: geçme 85%, medyan hamle 18 (+14), medyan süre 30 s, süre aşımı 30, takılma 111; ilk dokunuş b2 44%, r1 43%, b1 14%; takılma noktaları {b2, r1}×48 {b2}×25 {r1}×24
  - ileri bakış 2: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş b2 51%, r1 49%
  - temkinli: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş b2 51%, r1 49%
- Motor: en kısa solved (5 durum, tarama tam, 5 ms); sıra complete (6 makro, 74 mikro, 0 ms); sim 12 ms.

## L06 (a) v1 — indeks 3.6

- Bölüm: normal; niyet: Tam dolu tahtada hayalet koridoru: sol taraftaki bloklar sağdaki çıkışlara ancak orta sütundaki hayaletin içinden geçerek ulaşır. Sırayı beş Ice Door belirler.
- Özellikler (değer × ağırlık = katkı): moves 0.38×0.07=0.27; repo 0.00×0.13=0.00; openers 1.00×0.09=0.90; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.82×0.07=0.59; gates 0.40×0.05=0.22; ghost 1.00×0.09=0.90; time 0.00×0.07=0.00; sim 0.15×0.11=0.16; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 11 hamle (0 yer değiştirme), tahmini süre 19 s / limit 120 s; zorunlu hamle payı 91%; en az ghost geçişi 4.
- En kısa yol: r2↗, r1↗, r3↗, b1↗, g3↗, g1↗, g2↗, y2↗, y1↗, p2↗, p1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 24 / 39916800; serbestlik 18%; zorunlu öncelik 16; ölü uç 0.
- Kapılar (1 bölge):
  - e1 (Ice Door, sarı, sayaç 7): bölgede arz 7, borç 0, açılabilir evet; ardında y1, y2; açıldığında her sırada çıkmış b1, g1, g2, g3, r1, r2, r3
  - e3 (Ice Door, mavi, sayaç 3): bölgede arz 3, borç 0, açılabilir evet; ardında b1; açıldığında her sırada çıkmış r1, r2, r3
  - e4 (Ice Door, mor, sayaç 9): bölgede arz 9, borç 0, açılabilir evet; ardında p1, p2; açıldığında her sırada çıkmış b1, g1, g2, g3, r1, r2, r3, y1, y2
  - e5 (Ice Door, yeşil, sayaç 4): bölgede arz 4, borç 0, açılabilir evet; ardında g1, g2, g3; açıldığında her sırada çıkmış b1, r1, r2, r3
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 11 (+0), medyan süre 19 s; ilk dokunuş r2 100%
  - dalgın 25%: geçme 86%, medyan hamle 15 (+4), medyan süre 28 s, süre aşımı 29, takılma 20; ilk dokunuş r2 100%; takılma noktaları {r2}×18 {r1, r2, r3}×1 {r2, r3}×1
  - rastgele: geçme 0%, süre aşımı 200, takılma 162; ilk dokunuş r2 100%; takılma noktaları {r2}×138 {r1, r2}×18 {r1, r2, r3}×3
  - ileri bakış 2: geçme 100%, medyan hamle 11 (+0), medyan süre 19 s; ilk dokunuş r2 100%
  - temkinli: geçme 100%, medyan hamle 11 (+0), medyan süre 19 s; ilk dokunuş r2 100%
- Motor: en kısa solved (12 durum, tarama tam, 2 ms); sıra complete (18 makro, 9095 mikro, 25 ms); sim 51 ms.

## L07 (a) v1 — indeks 1.7

- Bölüm: normal; niyet: Konum testi. Üç versiyonda tahta ve çıkışlar aynıdır, yalnızca hayaletin yeri değişir. Bu versiyonda hayalet iki bölmeyi bağlayan koridordadır (X).
- Özellikler (değer × ağırlık = katkı): moves 0.62×0.07=0.45; repo 0.00×0.13=0.00; openers 0.25×0.09=0.22; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.17×0.07=0.12; gates 0.10×0.05=0.05; ghost 0.30×0.09=0.27; time 0.07×0.07=0.05; sim 0.00×0.11=0.00; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 16 hamle (0 yer değiştirme), tahmini süre 30 s / limit 120 s; zorunlu hamle payı 6%; en az ghost geçişi 1.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, g2↗, g1↗, r3↗, b4↗, y1↗, y2↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 110067255984 / 20922789888000; serbestlik 83%; zorunlu öncelik 0; ölü uç 0.
- Kapılar (2 bölge):
  - e6 (Ice Door, mavi, sayaç 6): bölgede arz 9, borç 0, açılabilir evet; ardında yok; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 16 (+0), medyan süre 33 s; ilk dokunuş r1 26%, b1 26%, g5 26%
  - dalgın 25%: geçme 100%, medyan hamle 20 (+4), medyan süre 44 s; ilk dokunuş b1 27%, g5 25%, r1 25%
  - rastgele: geçme 0%, süre aşımı 200, takılma 21; ilk dokunuş r1 26%, b1 26%, g5 26%; takılma noktaları {r1, b1, p2}×2 {r1, b1}×2 {r1, r2, g4, g5, p2}×1
  - ileri bakış 2: geçme 100%, medyan hamle 16 (+0), medyan süre 34 s; ilk dokunuş r1 26%, b1 26%, g5 26%
  - temkinli: geçme 100%, medyan hamle 16 (+0), medyan süre 33 s; ilk dokunuş r1 26%, b1 26%, g5 26%
- Motor: en kısa solved (17 durum, tarama tam, 20 ms); sıra complete (24561 makro, 2137636 mikro, 3990 ms); sim 148 ms.

## L07 (b) v1 — indeks 2.3

- Bölüm: normal; niyet: Konum testi. Üç versiyonda tahta ve çıkışlar aynıdır, yalnızca hayaletin yeri değişir. Bu versiyonda hayalet sağ alt köşede, sarı çıkışın önündedir (Z).
- Özellikler (değer × ağırlık = katkı): moves 0.67×0.07=0.48; repo 0.25×0.13=0.32; openers 0.00×0.09=0.00; decision 0.17×0.09=0.15; options 0.72×0.07=0.52; freedom 0.17×0.07=0.13; gates 0.10×0.05=0.05; ghost 0.00×0.09=0.00; time 0.11×0.07=0.08; sim 0.00×0.11=0.00; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 17 hamle (1 yer değiştirme), tahmini süre 35 s / limit 120 s; zorunlu hamle payı 12%; en az ghost geçişi 0.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, y2↗, y1↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, g2→(4,1), r3↗, g1↗, g2↗
- Karar adımları: adım 14 g2: 29 seçenekten 8 en kısada
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 99656909400 / 20922789888000; serbestlik 83%; zorunlu öncelik 0; ölü uç 0.
- Kapılar (1 bölge):
  - e6 (Ice Door, mavi, sayaç 6): bölgede arz 15, borç 0, açılabilir evet; ardında b4; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 18 (+1), medyan süre 39 s; ilk dokunuş y2 24%, r1 21%, p2 19%
  - dalgın 25%: geçme 100%, medyan hamle 23 (+6), medyan süre 50 s; ilk dokunuş y2 24%, b1 22%, p2 19%
  - rastgele: geçme 0%, süre aşımı 200, takılma 16; ilk dokunuş y2 24%, r1 21%, p2 19%; takılma noktaları {p2}×2 {p1, y1, g4, y2, g5, p2}×1 {b1, b2, y2, p2}×1
  - ileri bakış 2: geçme 100%, medyan hamle 17 (+0), medyan süre 37 s; ilk dokunuş y2 24%, r1 21%, p2 19%
  - temkinli: geçme 100%, medyan hamle 17 (+0), medyan süre 36 s; ilk dokunuş y2 24%, r1 21%, p2 19%
- Motor: en kısa solved (60 durum, tarama tam, 194 ms); sıra complete (17039 makro, 3551515 mikro, 6851 ms); sim 643 ms.

## L07 (c) v1 — indeks 2.5

- Bölüm: normal; niyet: Konum testi. Üç versiyonda tahta ve çıkışlar aynıdır, yalnızca hayaletin yeri değişir. Bu versiyonda hayalet yoktur.
- Özellikler (değer × ağırlık = katkı): moves 0.67×0.07=0.48; repo 0.25×0.13=0.32; openers 0.25×0.09=0.22; decision 0.17×0.09=0.15; options 0.72×0.07=0.52; freedom 0.20×0.07=0.14; gates 0.10×0.05=0.05; ghost 0.00×0.09=0.00; time 0.09×0.07=0.06; sim 0.00×0.11=0.00; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 17 hamle (1 yer değiştirme), tahmini süre 33 s / limit 120 s; zorunlu hamle payı 12%; en az ghost geçişi 0.
- En kısa yol: r1↗, b1↗, r2↗, b2↗, b3↗, g5↗, g4↗, g3↗, p2↗, p1↗, b4↗, y1↗, y2↗, g2→(4,1), r3↗, g1↗, g2↗
- Karar adımları: adım 14 g2: 29 seçenekten 8 en kısada
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 50801253072 / 20922789888000; serbestlik 80%; zorunlu öncelik 0; ölü uç 0.
- Kapılar (1 bölge):
  - e6 (Ice Door, mavi, sayaç 6): bölgede arz 15, borç 0, açılabilir evet; ardında b4; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 18 (+1), medyan süre 38 s; ilk dokunuş r1 26%, b1 26%, g5 26%
  - dalgın 25%: geçme 100%, medyan hamle 23 (+6), medyan süre 50 s; ilk dokunuş b1 27%, g5 25%, r1 25%
  - rastgele: geçme 0%, süre aşımı 200, takılma 20; ilk dokunuş r1 26%, b1 26%, g5 26%; takılma noktaları {r1, b1}×2 {r1, r2, g4, g5, p2}×1 {b1, p2}×1
  - ileri bakış 2: geçme 100%, medyan hamle 17 (+0), medyan süre 35 s; ilk dokunuş r1 26%, b1 26%, g5 26%
  - temkinli: geçme 100%, medyan hamle 17 (+0), medyan süre 36 s; ilk dokunuş r1 26%, b1 26%, g5 26%
- Motor: en kısa solved (60 durum, tarama tam, 87 ms); sıra complete (15015 makro, 2861804 mikro, 4127 ms); sim 619 ms.

## L08 (a) v1 — indeks 2.8

- Bölüm: tanitim; niyet: Sayaçlı Ghost tanıtımı: köprüdeki hayaletin sayısı her çıkışta azalır, sıfırda katılaşır.
- Özellikler (değer × ağırlık = katkı): moves 0.19×0.07=0.14; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.84×0.07=0.60; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.01×0.07=0.01; sim 0.00×0.11=0.00; random 0.95×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 7 hamle (0 yer değiştirme), tahmini süre 8 s / limit 39 s; zorunlu hamle payı 43%; en az ghost geçişi 3.
- En kısa yol: r1↗, r4↗, b1↗, b2↗, r2↗, r3↗, g1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 7 (+0), medyan süre 8 s; ilk dokunuş r1 51%, r4 49%
  - dalgın 25%: geçme 100%, medyan hamle 8 (+1), medyan süre 11 s; ilk dokunuş r1 50%, r4 45%, b1 6%
  - rastgele: geçme 5%, medyan hamle 19 (+12), medyan süre 33 s, süre aşımı 191, takılma 42; ilk dokunuş r1 46%, r4 29%, b1 25%; takılma noktaları {başlangıç}×18 {r1}×7 {r4}×4
  - ileri bakış 2: geçme 100%, medyan hamle 7 (+0), medyan süre 9 s; ilk dokunuş r4 100%
  - temkinli: geçme 100%, medyan hamle 7 (+0), medyan süre 8 s; ilk dokunuş r1 51%, r4 49%
- Motor: en kısa solved (11 durum, tarama tam, 6 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 18 ms.

## L09 (a) v1 — indeks 1.6

- Bölüm: nefes; niyet: Nefes ve Shutter tanıtımı: iki blok çıkınca örtü kalkar ve altındaki iki blok görünür.
- Özellikler (değer × ağırlık = katkı): moves 0.05×0.07=0.03; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.56×0.07=0.41; gates 0.10×0.05=0.05; ghost 0.00×0.09=0.00; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.82×0.05=0.45; lock 0.00×0.10=0.00
- En kısa çözüm: 4 hamle (0 yer değiştirme), tahmini süre 5 s / limit 60 s; zorunlu hamle payı 50%; en az ghost geçişi 0.
- En kısa yol: r1↗, b1↗, g1↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 4 / 24; serbestlik 44%; zorunlu öncelik 4; ölü uç 0.
- Kapılar (1 bölge):
  - S2 (Shutter, sayaç 2): bölgede arz 2, borç 0, açılabilir evet; ardında g1, y1; açıldığında her sırada çıkmış b1, r1
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş r1 51%, b1 49%
  - dalgın 25%: geçme 100%, medyan hamle 5 (+1), medyan süre 6 s; ilk dokunuş r1 51%, b1 49%
  - rastgele: geçme 18%, medyan hamle 27 (+23), medyan süre 48 s, süre aşımı 165, takılma 105; ilk dokunuş r1 51%, b1 49%; takılma noktaları {b1}×37 {r1}×25 {başlangıç}×22
  - ileri bakış 2: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş r1 51%, b1 49%
  - temkinli: geçme 100%, medyan hamle 4 (+0), medyan süre 5 s; ilk dokunuş r1 51%, b1 49%
- Motor: en kısa solved (5 durum, tarama tam, 10 ms); sıra complete (7 makro, 166 mikro, 1 ms); sim 20 ms.

## L10 (a) v1 — indeks 2.0

- Bölüm: normal; niyet: Örtünün altındaki geçit: iki bölme ayrı oynanır. Dört blok çıkınca örtü kalkar, altından hayalet çıkar ve bölmeleri bağlar.
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.00×0.13=0.00; openers 0.00×0.09=0.00; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.45×0.07=0.33; gates 0.70×0.05=0.38; ghost 1.00×0.09=0.90; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.48×0.05=0.26; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (0 yer değiştirme), tahmini süre 12 s / limit 75 s; zorunlu hamle payı 38%; en az ghost geçişi 2.
- En kısa yol: r1↗, y1↗, g1↗, b2↗, b3↗, b1↗, r2↗, p1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 336 / 40320; serbestlik 55%; zorunlu öncelik 7; ölü uç 0.
- Kapılar (2 bölge):
  - e5 (Ice Door, mor, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında p1; açıldığında her sırada çıkmış b1, b2, b3, g1, r1, r2, y1
  - S4 (Shutter, sayaç 4): bölgede arz 3, borç 1, açılabilir evet; ardında p1; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 24%, r1 21%, b3 19%
  - dalgın 25%: geçme 100%, medyan hamle 9 (+1), medyan süre 14 s, takılma 1; ilk dokunuş g1 24%, y1 22%, b3 19%; takılma noktaları {r1, y1, g1, b2, b3}×1
  - rastgele: geçme 52%, medyan hamle 29 (+21), medyan süre 55 s, süre aşımı 96, takılma 127; ilk dokunuş g1 24%, r1 21%, b3 19%; takılma noktaları {r1, y1, g1, b2, b3}×52 {r1, y1, b1, g1, b2, b3}×26 {r1, y1, g1, b3}×9
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 24%, r1 21%, b3 19%
  - temkinli: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 24%, r1 21%, b3 19%
- Motor: en kısa solved (9 durum, tarama tam, 7 ms); sıra complete (44 makro, 755 mikro, 1 ms); sim 19 ms.

## L11 (a) v1 — indeks 5.8

- Bölüm: hard; niyet: Sayaçlı Ghost tanıtımı: köprüdeki hayaletin sayısı her çıkışta azalır, sıfırda katılaşır.
- Özellikler (değer × ağırlık = katkı): moves 0.52×0.07=0.38; repo 0.50×0.13=0.63; openers 0.50×0.09=0.45; decision 0.33×0.09=0.30; options 0.89×0.07=0.64; freedom 0.79×0.07=0.57; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.18×0.07=0.13; sim 0.79×0.11=0.85; random 1.00×0.05=0.54; lock 0.42×0.10=0.42
- En kısa çözüm: 14 hamle (2 yer değiştirme), tahmini süre 23 s / limit 65 s; zorunlu hamle payı 64%; en az ghost geçişi 2.
- En kısa yol: r1↗, b4↗, b5↗, g1↗, r2↗, y1↗, b3→(0,0), r3↗, b3↗, b2↗, g2→(4,6), b1↗, g2↗, p1↗
- Karar adımları: adım 7 b3: 8 seçenekten 1 en kısada; adım 11 g2: 10 seçenekten 1 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 30%, medyan hamle 22 (+8), medyan süre 39 s, süre aşımı 141, takılma 55; ilk dokunuş b4 36%, r1 34%, b5 31%; takılma noktaları {g1, b1, g2, r1, r2, b2, y1, r3, b4, b5}×37 {g1, r1, r2, b2, y1, b3, b4, b5}×6 {g1, r1, r2, b2, y1, b3, r3, b4, b5}×5
  - dalgın 25%: geçme 22%, medyan hamle 24 (+10), medyan süre 48 s, süre aşımı 157, takılma 66; ilk dokunuş b4 37%, r1 33%, b5 31%; takılma noktaları {g1, b1, g2, r1, r2, b2, y1, r3, b4, b5}×39 {g1, r1, r2, b2, y1, b3, r3, b4, b5}×11 {g1, r1, r2, y1, b4, b5}×8
  - rastgele: geçme 0%, süre aşımı 200, takılma 79; ilk dokunuş b4 36%, r1 34%, b5 31%; takılma noktaları {b4, b5}×15 {r1, b4}×14 {g1, r1, r2, y1, b4, b5}×11
  - ileri bakış 2: geçme 100%, medyan hamle 14 (+0), medyan süre 23 s; ilk dokunuş b4 36%, r1 34%, b5 31%
  - temkinli: geçme 59%, medyan hamle 14 (+0), medyan süre 23 s, süre aşımı 83, takılma 83; ilk dokunuş b4 36%, r1 34%, b5 31%; takılma noktaları {g1, b1, g2, r1, r2, b2, y1, r3, b4, b5}×83
- Motor: en kısa solved (383 durum, tarama tam, 5 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 81 ms.

## L12 (a) v1 — indeks 1.8

- Bölüm: tanitim; niyet: Flip Door tanıtımı: sarı bloğun tek çıkışı kapı; kapalı başlar, bir blok çıkınca açılır. Sarıyı ilk çıkışın hemen ardından çıkar, yoksa kapı yeniden kapanır.
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.50×0.07=0.36; gates 0.00×0.05=0.00; ghost 0.00×0.09=0.00; time 0.00×0.07=0.00; sim 0.06×0.11=0.07; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (0 yer değiştirme), tahmini süre 13 s / limit 65 s; zorunlu hamle payı 25%; en az ghost geçişi 0.
- En kısa yol: b1↗, y2↗, g1↗, g2↗, b2↗, y1↗, r1↗, r2↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 91%, medyan hamle 8 (+0), medyan süre 13 s, süre aşımı 19; ilk dokunuş b1 51%, b2 49%
  - dalgın 25%: geçme 94%, medyan hamle 11 (+3), medyan süre 20 s, süre aşımı 13; ilk dokunuş b2 45%, b1 41%, g2 7%
  - rastgele: geçme 0%, süre aşımı 200, takılma 4; ilk dokunuş y1 31%, b2 26%, g2 20%; takılma noktaları {başlangıç}×2 {b2}×1 {b1}×1
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 14 s; ilk dokunuş b2 100%
  - temkinli: geçme 94%, medyan hamle 8 (+0), medyan süre 13 s, süre aşımı 12; ilk dokunuş b1 51%, b2 49%
- Motor: en kısa solved (52 durum, tarama tam, 4 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 185 ms.

## L13 (a) v1 — indeks 6.3

- Bölüm: hard; niyet: Flip Door hard: mavinin iki çıkışı da kapı; iki mavi arka arkaya çıkamaz, araya başka renk girmeli. Hayalet en sona kalır (Ice Door 12).
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.62×0.07=0.45; repo 0.75×0.13=0.95; openers 1.00×0.09=0.90; decision 0.50×0.09=0.45; options 0.52×0.07=0.37; freedom 0.90×0.07=0.65; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.18×0.07=0.13; sim 0.87×0.11=0.94; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 16 hamle (3 yer değiştirme), tahmini süre 25 s / limit 74 s; zorunlu hamle payı 38%; en az ghost geçişi 2.
- En kısa yol: r2↗, b2↗, r3↗, b5↗, b4→(3,0), b6→(3,2), g1↗, b4↗, r4↗, b6↗, r5↗, b1↗, b3→(0,3), r1↗, b3↗, y1↗
- Karar adımları: adım 5 b4: 7 seçenekten 2 en kısada; adım 6 b6: 13 seçenekten 2 en kısada; adım 13 b3: 13 seçenekten 13 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 17%, medyan hamle 29 (+13), medyan süre 56 s, süre aşımı 167, takılma 137; ilk dokunuş r2 100%; takılma noktaları {b1, r2}×102 {b1, r2, r3, b2}×27 {r2, r3, b2, b5}×8
  - dalgın 25%: geçme 13%, medyan hamle 28 (+12), medyan süre 55 s, süre aşımı 174, takılma 148; ilk dokunuş r2 100%; takılma noktaları {b1, r2}×103 {b1, r2, r3, b2}×29 {r2, r3, b2, b5}×16
  - rastgele: geçme 0%, süre aşımı 200, takılma 171; ilk dokunuş r2 100%; takılma noktaları {b1, r2}×99 {r2, b2}×33 {b1, r2, r3, b2}×17
  - ileri bakış 2: geçme 96%, medyan hamle 17 (+1), medyan süre 28 s, süre aşımı 8, takılma 8; ilk dokunuş r2 100%; takılma noktaları {b1, r2, r3, b2}×8
  - temkinli: geçme 27%, medyan hamle 19 (+3), medyan süre 32 s, süre aşımı 147, takılma 125; ilk dokunuş r2 100%; takılma noktaları {b1, r2}×102 {b1, r2, r3, b2}×23
- Motor: en kısa solved (915 durum, tarama tam, 16 ms); sıra skipped (0 makro, 0 mikro, 1 ms); sim 494 ms.

## L75 (a) v1 — indeks 5.9

- Bölüm: reference; niyet: Block Out L75 kopyası, referans. Lift, Connected ve Arrow düşürüldü; turuncu bloklar mavi; alt kapılar 7.
- Özellikler (değer × ağırlık = katkı): moves 1.00×0.07=0.72; repo 1.00×0.13=1.26; openers 1.00×0.09=0.90; decision 0.67×0.09=0.60; options 0.66×0.07=0.48; freedom 0.48×0.07=0.35; gates 1.00×0.05=0.54; ghost 0.00×0.09=0.00; time 0.26×0.07=0.19; sim 0.26×0.11=0.28; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 24 hamle (4 yer değiştirme), tahmini süre 49 s / limit 120 s; zorunlu hamle payı 38%; en az ghost geçişi 0.
- En kısa yol: b2↗, r3↗, g1→(2,4), b1↗, y1↗, r1→(2,1), g1↗, r1↗, r2↗, r5↗, p1↗, b3↗, y2→(0,10), p2↗, r4↗, r6↗, b5↗, y2↗, r7→(1,11), b4↗, g2↗, g3↗, r7↗, g4↗
- Karar adımları: adım 3 g1: 5 seçenekten 3 en kısada; adım 6 r1: 17 seçenekten 5 en kısada; adım 13 y2: 13 seçenekten 4 en kısada; adım 19 r7: 54 seçenekten 8 en kısada
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 3411340992 / 2432902008176640000; serbestlik 52%; zorunlu öncelik 39; ölü uç 0.
- Kapılar (2 bölge):
  - e1 (Ice Door, sarı, sayaç 3): bölgede arz 4, borç 0, açılabilir evet; ardında y1; açıldığında her sırada çıkmış b2, r3
  - e2 (Ice Door, yeşil, sayaç 2): bölgede arz 3, borç 0, açılabilir evet; ardında g1; açıldığında her sırada çıkmış b2
  - e4 (Ice Door, kırmızı, sayaç 1): bölgede arz 1, borç 0, açılabilir evet; ardında r1, r2, r3; açıldığında her sırada çıkmış b2
  - e5 (Ice Door, kırmızı, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında r4, r5, r6, r7; açıldığında her sırada çıkmış b1, b2, g1, r1, r2, r3, y1
  - e6 (Ice Door, mor, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında p1, p2; açıldığında her sırada çıkmış b1, b2, g1, r1, r2, r3, y1
  - e7 (Ice Door, mavi, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında b3, b4, b5; açıldığında her sırada çıkmış b1, b2, g1, r1, r2, r3, y1
  - e8 (Ice Door, sarı, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında y2; açıldığında her sırada çıkmış b1, b2, g1, r1, r2, r3, y1
  - e9 (Ice Door, yeşil, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında g2, g3, g4; açıldığında her sırada çıkmış b1, b2, g1, r1, r2, r3, y1
  - e10 (Ice Door, mavi, sayaç 7): bölgede arz 0, borç 7, açılabilir evet; ardında b3, b4, b5; açıldığında her sırada çıkmış b1, b2, g1, r1, r2, r3, y1
- Simüle oyuncular:
  - açgözlü: geçme 88%, medyan hamle 35 (+11), medyan süre 76 s, süre aşımı 25; ilk dokunuş b2 100%
  - dalgın 25%: geçme 74%, medyan hamle 41 (+17), medyan süre 93 s, süre aşımı 52, takılma 8; ilk dokunuş b2 84%, y1 10%, r3 7%; takılma noktaları {y1, b1, b2, r3}×3 {b2, r3}×2 {y1, r1, b1, r2, b2, g1, r3, r4, g2, r5, g3, r6, p1, b3}×1
  - rastgele: geçme 0%, süre aşımı 200, takılma 92; ilk dokunuş b2 36%, y1 34%, r3 31%; takılma noktaları {başlangıç}×19 {b2, r3}×18 {b2}×12
  - ileri bakış 2: geçme 100%, medyan hamle 24 (+0), medyan süre 49 s; ilk dokunuş b2 100%
  - temkinli: geçme 100%, medyan hamle 24 (+0), medyan süre 50 s; ilk dokunuş b2 100%
- Gerçek veri (v1): 2 oyuncu, medyan deneme -, ilk denemede geçme 0% (küçük örneklem).
- Motor: en kısa solved (841 durum, tarama tam, 69 ms); sıra complete (2221 makro, 927267 mikro, 1822 ms); sim 2168 ms.
