# Zorluk raporu

Üretim: 2026-11-27T08:21:57.018Z. Ağırlıklar: varsayılan. Simülasyon: ajan başına 100 koşu. Gerçek veri: analysis/levels.csv.

İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.

| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | T-CG a v1 | 0.6 | 1 | - | 5 / 0 | 5 | 100% | 0 | var | - | 8.6× | 100% / 5% | tamam |
| 8 | L08 b v1 | 2.2 | 1 | - | 6 / 0 | 3 | 94% | 0 | zorunlu (1 geçiş) | - | 4.9× | 100% / 0% | tamam |
| 8 | L08 c v1 | 3.2 | 1 | - | 5 / 0 | 1 | 14% | 0 | zorunlu (1 geçiş) | - | 5.0× | 100% / 3% | tamam |
| 8 | L08 d v1 | 2.8 | 1 | - | 5 / 0 | 3 | 37% | 0 | zorunlu (2 geçiş) | - | 5.0× | 100% / 3% | tamam |
| 8 | L08 e v1 | 3.3 | 1 | - | 6 / 1 | 2 | 37% | 1 | zorunlu (1 geçiş) | - | 4.9× | 100% / 10% | tamam |
| 8 | L08 f v1 | 2.5 | 1 | - | 8 / 0 | 2 | 88% | 0 | zorunlu (1 geçiş) | - | 4.9× | 100% / 6% | tamam |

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

## T-CG (a) v1 — indeks 0.6

- Bölüm: tanitim; niyet: Sayaçlı Ghost tanıtımı: iki bölmeyi yalnız 2. satırdaki hayalet bağlar; kırmızı blok sağ çıkışa hayaletin içinden gider. İki blok çıkınca hayalet katılaşır, o yüzden kırmızı önce geçmeli.
- Özellikler (değer × ağırlık = katkı): moves 0.10×0.07=0.07; repo 0.00×0.13=0.00; openers 0.00×0.09=0.00; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.00×0.07=0.00; gates 0.00×0.05=0.00; ghost 0.00×0.09=0.00; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.95×0.05=0.51; lock 0.00×0.10=0.00
- En kısa çözüm: 5 hamle (0 yer değiştirme), tahmini süre 7 s / limit 60 s; zorunlu hamle payı 20%; en az ghost geçişi 0.
- En kısa yol: r1↗, g1↗, b1↗, y1↗, p1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 120 / 120; serbestlik 100%; zorunlu öncelik 0; ölü uç 0.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 5 (+0), medyan süre 7 s; ilk dokunuş b1 24%, r1 20%, p1 20%
  - dalgın 25%: geçme 100%, medyan hamle 6 (+1), medyan süre 9 s; ilk dokunuş g1 28%, p1 23%, y1 21%
  - rastgele: geçme 5%, medyan hamle 26 (+21), medyan süre 51 s, süre aşımı 95, takılma 8; ilk dokunuş y1 26%, p1 24%, g1 21%; takılma noktaları {g1, b1, y1, p1}×2 {g1, b1, y1}×1 {r1, b1, p1}×1
  - ileri bakış 2: geçme 100%, medyan hamle 5 (+0), medyan süre 7 s; ilk dokunuş b1 24%, r1 20%, p1 20%
  - temkinli: geçme 100%, medyan hamle 5 (+0), medyan süre 7 s; ilk dokunuş b1 24%, r1 20%, p1 20%
- Motor: en kısa solved (6 durum, tarama tam, 6 ms); sıra complete (32 makro, 41 mikro, 1 ms); sim 29 ms.

## L08 (b) v1 — indeks 2.2

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.14×0.07=0.10; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.06×0.07=0.04; gates 0.70×0.05=0.38; ghost 0.80×0.09=0.72; time 0.01×0.07=0.01; sim 0.00×0.11=0.00; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 6 hamle (0 yer değiştirme), tahmini süre 9 s / limit 42 s; zorunlu hamle payı 0%; en az ghost geçişi 1.
- En kısa yol: r2↗, r3↗, r1↗, r4↗, b1↗, r5↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 480 / 720; serbestlik 94%; zorunlu öncelik 0; ölü uç 0.
- Kapılar (2 bölge):
  - e1 (Ice Door, kırmızı, sayaç 2): bölgede arz 4, borç 0, açılabilir evet; ardında yok; açıldığında her sırada çıkmış yok
  - e3 (Ice Door, mavi, sayaç 2): bölgede arz 0, borç 2, açılabilir evet; ardında b1; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 6 (+0), medyan süre 9 s; ilk dokunuş r4 34%, r2 33%, r3 33%
  - dalgın 25%: geçme 100%, medyan hamle 8 (+2), medyan süre 12 s; ilk dokunuş r3 40%, r4 30%, r2 30%
  - rastgele: geçme 0%, süre aşımı 100, takılma 1; ilk dokunuş r2 44%, r3 40%, r4 16%; takılma noktaları {başlangıç}×1
  - ileri bakış 2: geçme 100%, medyan hamle 6 (+0), medyan süre 9 s; ilk dokunuş r3 100%
  - temkinli: geçme 100%, medyan hamle 6 (+0), medyan süre 9 s; ilk dokunuş r4 34%, r2 33%, r3 33%
- Motor: en kısa solved (7 durum, tarama tam, 5 ms); sıra complete (58 makro, 4156 mikro, 12 ms); sim 22 ms.

## L08 (c) v1 — indeks 3.2

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.10×0.07=0.07; repo 0.00×0.13=0.00; openers 1.00×0.09=0.90; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.86×0.07=0.62; gates 0.70×0.05=0.38; ghost 0.80×0.09=0.72; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 5 hamle (0 yer değiştirme), tahmini süre 6 s / limit 31 s; zorunlu hamle payı 80%; en az ghost geçişi 1.
- En kısa yol: r1↗, r4↗, r2↗, r3↗, b1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 2 / 120; serbestlik 14%; zorunlu öncelik 4; ölü uç 0.
- Kapılar (2 bölge):
  - e2 (Ice Door, kırmızı, sayaç 2): bölgede arz 1, borç 1, açılabilir evet; ardında r2, r3; açıldığında her sırada çıkmış r1, r4
  - e3 (Ice Door, mavi, sayaç 4): bölgede arz 0, borç 4, açılabilir evet; ardında b1; açıldığında her sırada çıkmış r1, r2, r3, r4
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r1 100%
  - dalgın 25%: geçme 100%, medyan hamle 6 (+1), medyan süre 8 s; ilk dokunuş r1 85%, r4 12%, r3 2%
  - rastgele: geçme 3%, medyan hamle 16 (+11), medyan süre 28 s, süre aşımı 97, takılma 7; ilk dokunuş r4 52%, r1 38%, r3 7%; takılma noktaları {başlangıç}×3 {r1}×2 {r1, r2, r4}×1
  - ileri bakış 2: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r1 100%
  - temkinli: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r1 100%
- Motor: en kısa solved (6 durum, tarama tam, 5 ms); sıra complete (7 makro, 409 mikro, 1 ms); sim 7 ms.

## L08 (d) v1 — indeks 2.8

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.10×0.07=0.07; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.63×0.07=0.45; gates 0.70×0.05=0.38; ghost 1.00×0.09=0.90; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 5 hamle (0 yer değiştirme), tahmini süre 6 s / limit 31 s; zorunlu hamle payı 40%; en az ghost geçişi 2.
- En kısa yol: r2↗, r3↗, r4↗, r1↗, b1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 / 120; serbestlik 37%; zorunlu öncelik 4; ölü uç 0.
- Kapılar (2 bölge):
  - e1 (Ice Door, kırmızı, sayaç 3): bölgede arz 2, borç 1, açılabilir evet; ardında r1; açıldığında her sırada çıkmış r2, r3, r4
  - e3 (Ice Door, mavi, sayaç 4): bölgede arz 0, borç 4, açılabilir evet; ardında b1; açıldığında her sırada çıkmış r1, r2, r3, r4
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r4 34%, r2 33%, r3 33%
  - dalgın 25%: geçme 100%, medyan hamle 6 (+1), medyan süre 8 s; ilk dokunuş r3 40%, r4 30%, r2 30%
  - rastgele: geçme 3%, medyan hamle 14 (+9), medyan süre 25 s, süre aşımı 97, takılma 2; ilk dokunuş r2 44%, r3 40%, r4 16%; takılma noktaları {r4}×1 {r2}×1
  - ileri bakış 2: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r4 34%, r2 33%, r3 33%
  - temkinli: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r4 34%, r2 33%, r3 33%
- Motor: en kısa solved (6 durum, tarama tam, 5 ms); sıra complete (10 makro, 1376 mikro, 3 ms); sim 10 ms.

## L08 (e) v1 — indeks 3.3

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.14×0.07=0.10; repo 0.25×0.13=0.32; openers 0.75×0.09=0.67; decision 0.17×0.09=0.15; options 0.00×0.07=0.00; freedom 0.63×0.07=0.45; gates 0.70×0.05=0.38; ghost 0.80×0.09=0.72; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.90×0.05=0.49; lock 0.00×0.10=0.00
- En kısa çözüm: 6 hamle (1 yer değiştirme), tahmini süre 8 s / limit 38 s; zorunlu hamle payı 17%; en az ghost geçişi 1.
- En kısa yol: r1↗, r2↗, r3→(3,3), r4↗, r3↗, b1↗
- Karar adımları: adım 3 r3: 4 seçenekten 4 en kısada
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 6 / 120; serbestlik 37%; zorunlu öncelik 4; ölü uç 0.
- Kapılar (2 bölge):
  - e2 (Ice Door, kırmızı, sayaç 3): bölgede arz 1, borç 2, açılabilir evet; ardında r3; açıldığında her sırada çıkmış r1, r2, r4
  - e3 (Ice Door, mavi, sayaç 4): bölgede arz 0, borç 4, açılabilir evet; ardında b1; açıldığında her sırada çıkmış r1, r2, r3, r4
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 6 (+0), medyan süre 8 s; ilk dokunuş r2 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 7 (+1), medyan süre 10 s; ilk dokunuş r2 52%, r1 42%, r3 6%
  - rastgele: geçme 10%, medyan hamle 17 (+11), medyan süre 31 s, süre aşımı 90, takılma 13; ilk dokunuş r2 46%, r1 33%, r3 21%; takılma noktaları {başlangıç}×5 {r2}×3 {r1, r2}×2
  - ileri bakış 2: geçme 100%, medyan hamle 6 (+0), medyan süre 8 s; ilk dokunuş r2 52%, r1 48%
  - temkinli: geçme 100%, medyan hamle 6 (+0), medyan süre 8 s; ilk dokunuş r2 52%, r1 48%
- Motor: en kısa solved (13 durum, tarama tam, 3 ms); sıra complete (10 makro, 691 mikro, 1 ms); sim 26 ms.

## L08 (f) v1 — indeks 2.5

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.12×0.07=0.08; gates 0.60×0.05=0.32; ghost 0.80×0.09=0.72; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.94×0.05=0.51; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (0 yer değiştirme), tahmini süre 12 s / limit 60 s; zorunlu hamle payı 0%; en az ghost geçişi 1.
- En kısa yol: r1↗, r4↗, b1↗, r2↗, r3↗, r5↗, g1↗, r6↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 11592 / 40320; serbestlik 88%; zorunlu öncelik 0; ölü uç 0.
- Kapılar (2 bölge):
  - e4 (Ice Door, yeşil, sayaç 5): bölgede arz 0, borç 5, açılabilir evet; ardında g1; açıldığında her sırada çıkmış yok
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 8 (+0), medyan süre 11 s; ilk dokunuş r5 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 10 (+2), medyan süre 16 s; ilk dokunuş r1 46%, r5 44%, r6 10%
  - rastgele: geçme 6%, medyan hamle 25 (+17), medyan süre 50 s, süre aşımı 94, takılma 18; ilk dokunuş r1 48%, r6 37%, r5 15%; takılma noktaları {başlangıç}×8 {r1, r5}×3 {r5}×3
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 13 s; ilk dokunuş r1 100%
  - temkinli: geçme 100%, medyan hamle 8 (+0), medyan süre 11 s; ilk dokunuş r5 52%, r1 48%
- Motor: en kısa solved (9 durum, tarama tam, 4 ms); sıra complete (151 makro, 15850 mikro, 29 ms); sim 17 ms.
