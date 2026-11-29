# Zorluk raporu

Üretim: 2026-11-29T17:40:28.034Z. Ağırlıklar: varsayılan. Simülasyon: ajan başına 100 koşu. Gerçek veri: analysis/levels.csv.

İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost ya da Flip Door olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.

| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 13 | L13 a v1 | 3.4 | 3 | - | 13 / 0 | 2 | 30% | 0 | zorunlu (2 geçiş) | - | 3.4× | 100% / 0% | tamam |
| 13 | L13 b v1 | 3.2 | 3 | - | 13 / 0 | 2 | 46% | 0 | zorunlu (2 geçiş) | - | 4.4× | 100% / 0% | tamam |
| 13 | L13 c v1 | 5.2 | 3 | - | 15 / 2 | 3 | 38% | 2 | zorunlu (3 geçiş) | - | 2.9× | 59% / 0% | tamam |
| 13 | L13 d v1 | 4.5 | 3 | - | 15 / 2 | 2 | 34% | 2 | zorunlu (1 geçiş) | - | 3.2× | 99% / 0% | tamam |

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

## L13 (a) v1 — indeks 3.4

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.48×0.07=0.34; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.70×0.07=0.50; gates 0.70×0.05=0.38; ghost 1.00×0.09=0.90; time 0.11×0.07=0.08; sim 0.00×0.11=0.00; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 13 hamle (0 yer değiştirme), tahmini süre 16 s / limit 54 s; zorunlu hamle payı 54%; en az ghost geçişi 2.
- En kısa yol: r1↗, r3↗, b1↗, b2↗, r4↗, b4↗, b6↗, r5↗, g1↗, b3↗, r2↗, b5↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 900 / 6227020800; serbestlik 30%; zorunlu öncelik 17; ölü uç 0.
- Kapılar (2 bölge):
  - e5 (Ice Door, yeşil, sayaç 8): bölgede arz 7, borç 1, açılabilir evet; ardında yok; açıldığında her sırada çıkmış b1, b2, b4, r3, r4
  - e6 (Ice Door, sarı, sayaç 12): bölgede arz 0, borç 12, açılabilir evet; ardında y1; açıldığında her sırada çıkmış b1, b2, b3, b4, b5, b6, g1, r1, r2, r3, r4, r5
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 13 (+0), medyan süre 16 s; ilk dokunuş r3 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 16 (+3), medyan süre 22 s; ilk dokunuş r3 54%, r1 46%
  - rastgele: geçme 0%, süre aşımı 100, takılma 43; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3, b1, b2}×16 {r1, r3}×8 {r1, r3, b1}×7
  - ileri bakış 2: geçme 100%, medyan hamle 13 (+0), medyan süre 17 s; ilk dokunuş r3 100%
  - temkinli: geçme 100%, medyan hamle 13 (+0), medyan süre 16 s; ilk dokunuş r3 52%, r1 48%
- Motor: en kısa solved (14 durum, tarama tam, 6 ms); sıra complete (57 makro, 7283 mikro, 18 ms); sim 17 ms.

## L13 (b) v1 — indeks 3.2

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.48×0.07=0.34; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.54×0.07=0.39; gates 0.60×0.05=0.32; ghost 1.00×0.09=0.90; time 0.03×0.07=0.02; sim 0.00×0.11=0.00; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 13 hamle (0 yer değiştirme), tahmini süre 17 s / limit 74 s; zorunlu hamle payı 46%; en az ghost geçişi 2.
- En kısa yol: r1↗, r3↗, b2↗, b1↗, r4↗, b4↗, b6↗, g1↗, b3↗, r2↗, b5↗, r5↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 35634 / 6227020800; serbestlik 46%; zorunlu öncelik 19; ölü uç 0.
- Kapılar (2 bölge):
  - e6 (Ice Door, sarı, sayaç 12): bölgede arz 0, borç 12, açılabilir evet; ardında y1; açıldığında her sırada çıkmış b1, b2, b3, b4, b5, b6, g1, r1, r2, r3, r4, r5
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 13 (+0), medyan süre 17 s; ilk dokunuş r3 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 16 (+3), medyan süre 23 s; ilk dokunuş r3 54%, r1 46%
  - rastgele: geçme 0%, süre aşımı 100, takılma 44; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3, b2}×10 {r1, r3}×9 {r1, r3, b1, b2}×7
  - ileri bakış 2: geçme 100%, medyan hamle 13 (+0), medyan süre 21 s; ilk dokunuş r3 100%
  - temkinli: geçme 100%, medyan hamle 13 (+0), medyan süre 17 s; ilk dokunuş r3 52%, r1 48%
- Motor: en kısa solved (14 durum, tarama tam, 5 ms); sıra complete (204 makro, 65587 mikro, 142 ms); sim 27 ms.

## L13 (c) v1 — indeks 5.2

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.57×0.07=0.41; repo 0.50×0.13=0.63; openers 0.50×0.09=0.45; decision 0.33×0.09=0.30; options 0.81×0.07=0.58; freedom 0.62×0.07=0.44; gates 0.70×0.05=0.38; ghost 1.00×0.09=0.90; time 0.18×0.07=0.13; sim 0.41×0.11=0.44; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 15 hamle (2 yer değiştirme), tahmini süre 26 s / limit 75 s; zorunlu hamle payı 20%; en az ghost geçişi 3.
- En kısa yol: r1↗, r2↗, b3↗, g1→(1,0), g2→(0,2), b5↗, b1↗, b2↗, b4↗, r3↗, r4↗, g2↗, g1↗, r5↗, y1↗
- Karar adımları: adım 4 g1: 7 seçenekten 2 en kısada; adım 5 g2: 10 seçenekten 1 en kısada
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 5664 / 6227020800; serbestlik 38%; zorunlu öncelik 20; ölü uç 0.
- Kapılar (2 bölge):
  - e3 (Ice Door, mavi, sayaç 4): bölgede arz 1, borç 3, açılabilir evet; ardında b1, b2, b4; açıldığında her sırada çıkmış b3, b5, r1, r2
  - e6 (Ice Door, sarı, sayaç 12): bölgede arz 0, borç 12, açılabilir evet; ardında y1; açıldığında her sırada çıkmış b1, b2, b3, b4, b5, g1, g2, r1, r2, r3, r4, r5
- Simüle oyuncular:
  - açgözlü: geçme 72%, medyan hamle 23 (+8), medyan süre 42 s, süre aşımı 28, takılma 48; ilk dokunuş b3 34%, r1 33%, r2 33%; takılma noktaları {r1, r2, b3}×48
  - dalgın 25%: geçme 59%, medyan hamle 27 (+12), medyan süre 52 s, süre aşımı 41, takılma 59; ilk dokunuş r2 41%, b3 32%, r1 27%; takılma noktaları {r1, r2, b3}×59
  - rastgele: geçme 0%, süre aşımı 100, takılma 87; ilk dokunuş b3 34%, r1 33%, r2 33%; takılma noktaları {r1, r2, b3}×60 {r2, b3}×7 {r1, r2}×7
  - ileri bakış 2: geçme 100%, medyan hamle 15 (+0), medyan süre 26 s; ilk dokunuş b3 34%, r1 33%, r2 33%
  - temkinli: geçme 100%, medyan hamle 16.5 (+1.5), medyan süre 29 s, takılma 3; ilk dokunuş b3 34%, r1 33%, r2 33%; takılma noktaları {r1, r2, b3}×3
- Motor: en kısa solved (40 durum, tarama tam, 6 ms); sıra complete (78 makro, 22216 mikro, 49 ms); sim 44 ms.

## L13 (d) v1 — indeks 4.5

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.57×0.07=0.41; repo 0.50×0.13=0.63; openers 0.75×0.09=0.67; decision 0.33×0.09=0.30; options 0.40×0.07=0.29; freedom 0.66×0.07=0.48; gates 0.70×0.05=0.38; ghost 0.80×0.09=0.72; time 0.14×0.07=0.10; sim 0.01×0.11=0.01; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 15 hamle (2 yer değiştirme), tahmini süre 20 s / limit 66 s; zorunlu hamle payı 47%; en az ghost geçişi 1.
- En kısa yol: r1↗, r3↗, b2↗, b1↗, r4↗, b4↗, b6↗, r5↗, g1→(4,4), b5↗, b3→(0,3), r2↗, b3↗, g1↗, y1↗
- Karar adımları: adım 9 g1: 12 seçenekten 12 en kısada; adım 11 b3: 15 seçenekten 3 en kısada
- Çıkış sıraları (adım başına en fazla 2 yer değiştirme): 2120 / 6227020800; serbestlik 34%; zorunlu öncelik 16; ölü uç 0.
- Kapılar (2 bölge):
  - e5 (Ice Door, yeşil, sayaç 10): bölgede arz 7, borç 3, açılabilir evet; ardında yok; açıldığında her sırada çıkmış b2, b4, b6, r1, r2, r3, r4
  - e6 (Ice Door, sarı, sayaç 12): bölgede arz 0, borç 12, açılabilir evet; ardında y1; açıldığında her sırada çıkmış b1, b2, b3, b4, b5, b6, g1, r1, r2, r3, r4, r5
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 17 (+2), medyan süre 25 s, takılma 1; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3, b1, b2, b4, r4, b5, b6, r5}×1
  - dalgın 25%: geçme 99%, medyan hamle 20 (+5), medyan süre 32 s, süre aşımı 1, takılma 5; ilk dokunuş r3 54%, r1 46%; takılma noktaları {r1, r3, b1, b2, b4, r4, b5, b6, r5}×5
  - rastgele: geçme 0%, süre aşımı 100, takılma 41; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3, b2}×10 {r1, r3}×9 {r1, r3, b1, b2, r4}×6
  - ileri bakış 2: geçme 100%, medyan hamle 15 (+0), medyan süre 23 s; ilk dokunuş r3 100%
  - temkinli: geçme 100%, medyan hamle 15 (+0), medyan süre 21 s; ilk dokunuş r3 52%, r1 48%
- Motor: en kısa solved (220 durum, tarama tam, 28 ms); sıra complete (64 makro, 10577 mikro, 21 ms); sim 180 ms.
