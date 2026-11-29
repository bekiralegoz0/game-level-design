# Zorluk raporu

Üretim: 2026-11-29T17:40:20.556Z. Ağırlıklar: varsayılan. Simülasyon: ajan başına 100 koşu. Gerçek veri: analysis/levels.csv.

İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost ya da Flip Door olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.

| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 13 | L13 a v1 | 5.2 | 3 | - | 14 / 1 | 2 | 0% | 1 | zorunlu (2 geçiş) | 0% | 2.9× | 21% / 0% | kilit payı kestirim |
| 13 | L13 b v1 | 6.3 | 3 | - | 16 / 3 | 1 | 10% | 3 | zorunlu (2 geçiş) | 0% | 2.9× | 15% / 0% | kilit payı kestirim |
| 13 | L13 c v1 | 5.4 | 3 | - | 15 / 2 | 3 | 20% | 2 | zorunlu (3 geçiş) | 0% | 2.9× | 16% / 0% | kilit payı kestirim |
| 13 | L13 d v1 | 5.4 | 3 | - | 15 / 2 | 2 | 8% | 2 | zorunlu (1 geçiş) | 0% | 2.9× | 11% / 0% | kilit payı kestirim |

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

## L13 (a) v1 — indeks 5.2

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.52×0.07=0.38; repo 0.25×0.13=0.32; openers 0.75×0.09=0.67; decision 0.17×0.09=0.15; options 0.70×0.07=0.50; freedom 1.00×0.07=0.72; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.18×0.07=0.13; sim 0.79×0.11=0.85; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 14 hamle (1 yer değiştirme), tahmini süre 18 s / limit 54 s; zorunlu hamle payı 79%; en az ghost geçişi 2.
- En kısa yol: r3↗, b1↗, r1↗, b2↗, r4↗, b4↗, b6→(3,1), r5↗, b6↗, g1↗, b3↗, r2↗, b5↗, y1↗
- Karar adımları: adım 7 b6: 10 seçenekten 3 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 27%, medyan hamle 16 (+2), medyan süre 22 s, süre aşımı 73, takılma 65; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3}×65
  - dalgın 25%: geçme 21%, medyan hamle 22 (+8), medyan süre 35 s, süre aşımı 79, takılma 76; ilk dokunuş r3 54%, r1 46%; takılma noktaları {r1, r3}×75 {r1, r3, b1, b2, b4, r4}×1
  - rastgele: geçme 0%, süre aşımı 100, takılma 82; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3}×66 {r3, b1}×6 {r1, r3, b1, b2}×4
  - ileri bakış 2: geçme 100%, medyan hamle 14 (+0), medyan süre 18 s; ilk dokunuş r3 100%
  - temkinli: geçme 31%, medyan hamle 15 (+1), medyan süre 20 s, süre aşımı 69, takılma 65; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3}×65
- Motor: en kısa solved (52 durum, tarama tam, 6 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 52 ms.

## L13 (b) v1 — indeks 6.3

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.62×0.07=0.45; repo 0.75×0.13=0.95; openers 1.00×0.09=0.90; decision 0.50×0.09=0.45; options 0.52×0.07=0.37; freedom 0.90×0.07=0.65; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.18×0.07=0.13; sim 0.85×0.11=0.92; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 16 hamle (3 yer değiştirme), tahmini süre 25 s / limit 74 s; zorunlu hamle payı 38%; en az ghost geçişi 2.
- En kısa yol: r3↗, b2↗, b1↗, r4↗, b4→(3,0), b6→(3,2), g1↗, b4↗, b5↗, b6↗, r5↗, r1↗, b3→(0,3), r2↗, b3↗, y1↗
- Karar adımları: adım 5 b4: 7 seçenekten 2 en kısada; adım 6 b6: 13 seçenekten 2 en kısada; adım 13 b3: 13 seçenekten 13 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 15%, medyan hamle 28 (+12), medyan süre 52 s, süre aşımı 85, takılma 67; ilk dokunuş r3 100%; takılma noktaları {r1, r3}×46 {r1, r3, b1, b2}×14 {r3, b1, b2, r4}×7
  - dalgın 25%: geçme 15%, medyan hamle 30 (+14), medyan süre 57 s, süre aşımı 85, takılma 75; ilk dokunuş r3 100%; takılma noktaları {r1, r3}×48 {r1, r3, b1, b2}×16 {r3, b1, b2, r4}×11
  - rastgele: geçme 0%, süre aşımı 100, takılma 85; ilk dokunuş r3 100%; takılma noktaları {r1, r3}×44 {r3, b2}×18 {r1, r3, b1, b2}×10
  - ileri bakış 2: geçme 96%, medyan hamle 16 (+0), medyan süre 27 s, süre aşımı 4, takılma 6; ilk dokunuş r3 100%; takılma noktaları {r1, r3, b1, b2}×6
  - temkinli: geçme 28%, medyan hamle 18.5 (+2.5), medyan süre 32 s, süre aşımı 72, takılma 58; ilk dokunuş r3 100%; takılma noktaları {r1, r3}×46 {r1, r3, b1, b2}×12
- Motor: en kısa solved (915 durum, tarama tam, 12 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 243 ms.

## L13 (c) v1 — indeks 5.4

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.57×0.07=0.41; repo 0.50×0.13=0.63; openers 0.50×0.09=0.45; decision 0.33×0.09=0.30; options 0.81×0.07=0.58; freedom 0.80×0.07=0.58; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.18×0.07=0.13; sim 0.84×0.11=0.91; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 15 hamle (2 yer değiştirme), tahmini süre 26 s / limit 75 s; zorunlu hamle payı 33%; en az ghost geçişi 3.
- En kısa yol: r1↗, r2↗, b3↗, g1→(1,0), g2→(0,2), b5↗, b1↗, b2↗, b4↗, r3↗, r4↗, g2↗, r5↗, g1↗, y1↗
- Karar adımları: adım 4 g1: 7 seçenekten 2 en kısada; adım 5 g2: 10 seçenekten 1 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 39%, medyan hamle 23 (+8), medyan süre 42 s, süre aşımı 61, takılma 48; ilk dokunuş b3 34%, r1 33%, r2 33%; takılma noktaları {r1, r2, b3}×48
  - dalgın 25%: geçme 16%, medyan hamle 25 (+10), medyan süre 47 s, süre aşımı 84, takılma 59; ilk dokunuş r2 41%, b3 32%, r1 27%; takılma noktaları {r1, r2, b3}×59
  - rastgele: geçme 0%, süre aşımı 100, takılma 87; ilk dokunuş b3 34%, r1 33%, r2 33%; takılma noktaları {r1, r2, b3}×60 {r2, b3}×7 {r1, r2}×7
  - ileri bakış 2: geçme 100%, medyan hamle 15 (+0), medyan süre 26 s; ilk dokunuş b3 34%, r1 33%, r2 33%
  - temkinli: geçme 40%, medyan hamle 17 (+2), medyan süre 30 s, süre aşımı 60, takılma 4; ilk dokunuş b3 34%, r1 33%, r2 33%; takılma noktaları {r1, r2, b3}×3 {r1, r2, b1, b2, b3, b4, r3, r4, b5, r5}×1
- Motor: en kısa solved (190 durum, tarama tam, 5 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 157 ms.

## L13 (d) v1 — indeks 5.4

- Bölüm: hard; niyet: üretici: FD-hard, seed 1
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.57×0.07=0.41; repo 0.50×0.13=0.63; openers 0.75×0.09=0.67; decision 0.33×0.09=0.30; options 0.47×0.07=0.34; freedom 0.92×0.07=0.67; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.18×0.07=0.13; sim 0.89×0.11=0.96; random 1.00×0.05=0.54; lock 0.00×0.10=0.00
- En kısa çözüm: 15 hamle (2 yer değiştirme), tahmini süre 23 s / limit 66 s; zorunlu hamle payı 67%; en az ghost geçişi 1.
- En kısa yol: r3↗, b2↗, r4↗, b4↗, r1↗, b6↗, r5↗, b1↗, g1→(3,4), b3→(0,3), r2↗, b3↗, g1↗, b5↗, y1↗
- Karar adımları: adım 9 g1: 12 seçenekten 12 en kısada; adım 10 b3: 15 seçenekten 1 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 15%, medyan hamle 25 (+10), medyan süre 44 s, süre aşımı 85, takılma 74; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3}×69 {r1, r3, b2, r4}×5
  - dalgın 25%: geçme 11%, medyan hamle 22 (+7), medyan süre 37 s, süre aşımı 89, takılma 79; ilk dokunuş r3 54%, r1 46%; takılma noktaları {r1, r3}×75 {r1, r3, b2, r4}×2 {r1, r2, r3, b1, b2, r4}×1
  - rastgele: geçme 0%, süre aşımı 100, takılma 84; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3}×70 {r1, r3, b1, b2}×3 {r3, b2, r4}×3
  - ileri bakış 2: geçme 100%, medyan hamle 16 (+1), medyan süre 24 s; ilk dokunuş r3 100%
  - temkinli: geçme 21%, medyan hamle 16 (+1), medyan süre 24 s, süre aşımı 79, takılma 74; ilk dokunuş r3 52%, r1 48%; takılma noktaları {r1, r3}×69 {r1, r3, b2, r4}×5
- Motor: en kısa solved (2046 durum, tarama tam, 22 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 319 ms.
