# Zorluk raporu

Üretim: 2026-11-27T08:21:56.266Z. Ağırlıklar: varsayılan. Simülasyon: ajan başına 100 koşu. Gerçek veri: analysis/levels.csv.

İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.

| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | T-CG a v1 | 0.6 | 1 | - | 5 / 0 | 5 | 97% | 0 | var | 0% | 8.6× | 100% / 5% | kilit payı kestirim |
| 8 | L08 b v1 | 1.9 | 1 | - | 6 / 0 | 3 | 86% | 0 | zorunlu (1 geçiş) | 0% | 4.9× | 100% / 1% | tamam |
| 8 | L08 c v1 | 2.9 | 1 | - | 5 / 0 | 1 | 0% | 0 | zorunlu (1 geçiş) | 0% | 5.0× | 100% / 3% | tamam |
| 8 | L08 d v1 | 2.5 | 1 | - | 5 / 0 | 3 | 27% | 0 | zorunlu (2 geçiş) | 0% | 5.0× | 100% / 3% | tamam |
| 8 | L08 e v1 | 2.9 | 1 | - | 6 / 1 | 2 | 37% | 1 | zorunlu (1 geçiş) | 0% | 4.9× | 100% / 10% | tamam |
| 8 | L08 f v1 | 2.4 | 1 | - | 8 / 0 | 2 | 59% | 0 | zorunlu (1 geçiş) | 0% | 4.9× | 100% / 8% | tamam |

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
- uyarı: kilit payı kestirim
- Özellikler (değer × ağırlık = katkı): moves 0.10×0.07=0.07; repo 0.00×0.13=0.00; openers 0.00×0.09=0.00; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.03×0.07=0.02; gates 0.00×0.05=0.00; ghost 0.00×0.09=0.00; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.95×0.05=0.51; lock 0.00×0.10=0.00
- En kısa çözüm: 5 hamle (0 yer değiştirme), tahmini süre 7 s / limit 60 s; zorunlu hamle payı 20%; en az ghost geçişi 0.
- En kısa yol: r1↗, g1↗, b1↗, y1↗, p1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 5 (+0), medyan süre 7 s; ilk dokunuş b1 24%, r1 20%, p1 20%
  - dalgın 25%: geçme 100%, medyan hamle 6 (+1), medyan süre 9 s; ilk dokunuş g1 28%, p1 23%, y1 21%
  - rastgele: geçme 5%, medyan hamle 26 (+21), medyan süre 51 s, süre aşımı 95, takılma 5; ilk dokunuş y1 26%, p1 24%, g1 21%; takılma noktaları {g1, b1, y1, p1}×2 {g1, b1, y1}×1 {b1}×1
  - ileri bakış 2: geçme 100%, medyan hamle 5 (+0), medyan süre 7 s; ilk dokunuş b1 24%, r1 20%, p1 20%
  - temkinli: geçme 100%, medyan hamle 5 (+0), medyan süre 7 s; ilk dokunuş b1 24%, r1 20%, p1 20%
- Motor: en kısa solved (32 durum, tarama tam, 6 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 23 ms.

## L08 (b) v1 — indeks 1.9

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.14×0.07=0.10; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.14×0.07=0.10; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.01×0.07=0.01; sim 0.00×0.11=0.00; random 0.99×0.05=0.53; lock 0.00×0.10=0.00
- En kısa çözüm: 6 hamle (0 yer değiştirme), tahmini süre 9 s / limit 42 s; zorunlu hamle payı 0%; en az ghost geçişi 1.
- En kısa yol: r2↗, r3↗, r1↗, r4↗, b1↗, r5↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 6 (+0), medyan süre 9 s; ilk dokunuş r4 34%, r2 33%, r3 33%
  - dalgın 25%: geçme 100%, medyan hamle 8 (+2), medyan süre 13 s; ilk dokunuş r3 40%, r4 30%, r2 30%
  - rastgele: geçme 1%, medyan hamle 12 (+6), medyan süre 23 s, süre aşımı 99, takılma 1; ilk dokunuş r2 44%, r3 40%, r4 16%; takılma noktaları {başlangıç}×1
  - ileri bakış 2: geçme 100%, medyan hamle 6 (+0), medyan süre 9 s; ilk dokunuş r3 100%
  - temkinli: geçme 100%, medyan hamle 6 (+0), medyan süre 9 s; ilk dokunuş r4 34%, r2 33%, r3 33%
- Motor: en kısa solved (44 durum, tarama tam, 5 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 20 ms.

## L08 (c) v1 — indeks 2.9

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.10×0.07=0.07; repo 0.00×0.13=0.00; openers 1.00×0.09=0.90; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 1.00×0.07=0.72; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 5 hamle (0 yer değiştirme), tahmini süre 6 s / limit 31 s; zorunlu hamle payı 80%; en az ghost geçişi 1.
- En kısa yol: r1↗, r4↗, r2↗, r3↗, b1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r1 100%
  - dalgın 25%: geçme 100%, medyan hamle 6 (+1), medyan süre 8 s; ilk dokunuş r1 85%, r4 12%, r3 2%
  - rastgele: geçme 3%, medyan hamle 16 (+11), medyan süre 28 s, süre aşımı 97, takılma 7; ilk dokunuş r4 52%, r1 38%, r3 7%; takılma noktaları {başlangıç}×3 {r1}×2 {r1, r2, r4}×1
  - ileri bakış 2: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r1 100%
  - temkinli: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r1 100%
- Motor: en kısa solved (6 durum, tarama tam, 6 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 8 ms.

## L08 (d) v1 — indeks 2.5

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.10×0.07=0.07; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.73×0.07=0.53; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 5 hamle (0 yer değiştirme), tahmini süre 6 s / limit 31 s; zorunlu hamle payı 40%; en az ghost geçişi 2.
- En kısa yol: r2↗, r3↗, r4↗, r1↗, b1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r4 34%, r2 33%, r3 33%
  - dalgın 25%: geçme 100%, medyan hamle 6 (+1), medyan süre 8 s; ilk dokunuş r3 40%, r4 30%, r2 30%
  - rastgele: geçme 3%, medyan hamle 14 (+9), medyan süre 25 s, süre aşımı 97, takılma 2; ilk dokunuş r2 44%, r3 40%, r4 16%; takılma noktaları {r4}×1 {r2}×1
  - ileri bakış 2: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r4 34%, r2 33%, r3 33%
  - temkinli: geçme 100%, medyan hamle 5 (+0), medyan süre 6 s; ilk dokunuş r4 34%, r2 33%, r3 33%
- Motor: en kısa solved (10 durum, tarama tam, 2 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 10 ms.

## L08 (e) v1 — indeks 2.9

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.14×0.07=0.10; repo 0.25×0.13=0.32; openers 0.75×0.09=0.67; decision 0.17×0.09=0.15; options 0.00×0.07=0.00; freedom 0.63×0.07=0.45; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.90×0.05=0.49; lock 0.00×0.10=0.00
- En kısa çözüm: 6 hamle (1 yer değiştirme), tahmini süre 8 s / limit 38 s; zorunlu hamle payı 17%; en az ghost geçişi 1.
- En kısa yol: r1↗, r2↗, r3→(3,3), r4↗, r3↗, b1↗
- Karar adımları: adım 3 r3: 4 seçenekten 4 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 6 (+0), medyan süre 8 s; ilk dokunuş r2 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 7 (+1), medyan süre 10 s; ilk dokunuş r2 52%, r1 42%, r3 6%
  - rastgele: geçme 10%, medyan hamle 17 (+11), medyan süre 31 s, süre aşımı 90, takılma 13; ilk dokunuş r2 46%, r1 33%, r3 21%; takılma noktaları {başlangıç}×5 {r2}×3 {r1, r2}×2
  - ileri bakış 2: geçme 100%, medyan hamle 6 (+0), medyan süre 8 s; ilk dokunuş r2 52%, r1 48%
  - temkinli: geçme 100%, medyan hamle 6 (+0), medyan süre 8 s; ilk dokunuş r2 52%, r1 48%
- Motor: en kısa solved (68 durum, tarama tam, 4 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 26 ms.

## L08 (f) v1 — indeks 2.4

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.41×0.07=0.30; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.00×0.07=0.00; sim 0.00×0.11=0.00; random 0.92×0.05=0.50; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (0 yer değiştirme), tahmini süre 12 s / limit 60 s; zorunlu hamle payı 0%; en az ghost geçişi 1.
- En kısa yol: r1↗, r4↗, b1↗, r2↗, r3↗, r5↗, g1↗, r6↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 8 (+0), medyan süre 11 s; ilk dokunuş r5 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 10 (+2), medyan süre 15 s; ilk dokunuş r1 46%, r5 44%, r6 10%
  - rastgele: geçme 8%, medyan hamle 25.5 (+17.5), medyan süre 51 s, süre aşımı 92, takılma 19; ilk dokunuş r1 48%, r6 37%, r5 15%; takılma noktaları {başlangıç}×8 {r1, r5}×3 {r5}×3
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 13 s; ilk dokunuş r1 100%
  - temkinli: geçme 100%, medyan hamle 8 (+0), medyan süre 11 s; ilk dokunuş r5 52%, r1 48%
- Motor: en kısa solved (57 durum, tarama tam, 3 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 16 ms.
