# Zorluk raporu

Üretim: 2026-11-27T08:37:03.985Z. Ağırlıklar: varsayılan. Simülasyon: ajan başına 100 koşu. Gerçek veri: analysis/levels.csv.

İndeks = 10 × Σ ağırlık × özellik; her özellik 0–1, toplam ağırlık 1. Kilitleyen öğesiz tahtalarda çıkışlar her zaman güvenlidir (bkz. docs/karar-gunlugu.md): zorluk yer değiştirme anlarından, çıkışı fark etmekten ve süreden gelir; sayaçlı Ghost olan tahtalarda kilit payı da sayılır. Ağırlıklar ilk tahmindir; `--calibrate` gerçek medyan denemeyle uyarlar.

| Sıra | Level | Tahmini indeks | Hedef medyan deneme | Gerçek medyan deneme | En kısa (hamle / yer değ.) | Açılışta çıkabilen | Sıra serbestliği | Karar adımı | Ghost | Kilit payı | Süre oranı | Sim geçme (dalgın / rastgele) | Durum |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | T-CG a v1 | 0.6 | 1 | - | 5 / 0 | 5 | 97% | 0 | var | 0% | 8.6× | 100% / 5% | kilit payı kestirim |
| 8 | L08 b v1 | 2.2 | 1 | - | 8 / 0 | 3 | 53% | 0 | zorunlu (1 geçiş) | 0% | 4.9× | 94% / 10% | tamam |
| 8 | L08 c v1 | 2.8 | 1 | - | 7 / 0 | 2 | 16% | 0 | zorunlu (3 geçiş) | 0% | 4.8× | 100% / 3% | tamam |
| 8 | L08 d v1 | 2.9 | 1 | - | 8 / 1 | 3 | 31% | 1 | zorunlu (2 geçiş) | 0% | 4.9× | 100% / 17% | tamam |
| 8 | L08 e v1 | 2.4 | 1 | - | 7 / 0 | 3 | 23% | 0 | zorunlu (1 geçiş) | 0% | 4.8× | 100% / 3% | tamam |
| 8 | L08 f v1 | 2.6 | 1 | - | 8 / 0 | 2 | 38% | 0 | zorunlu (1 geçiş) | 0% | 4.9× | 99% / 3% | tamam |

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
- Motor: en kısa solved (32 durum, tarama tam, 6 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 24 ms.

## L08 (b) v1 — indeks 2.2

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.47×0.07=0.34; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.01×0.07=0.00; sim 0.06×0.11=0.06; random 0.90×0.05=0.49; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (0 yer değiştirme), tahmini süre 13 s / limit 62 s; zorunlu hamle payı 25%; en az ghost geçişi 1.
- En kısa yol: r1↗, r2↗, g1↗, r3↗, b1↗, r4↗, b2↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 34%, r1 33%, r2 33%
  - dalgın 25%: geçme 94%, medyan hamle 10 (+2), medyan süre 16 s, süre aşımı 6, takılma 6; ilk dokunuş r2 41%, g1 32%, r1 18%; takılma noktaları {r1, r2, b1, r3, g1, r4}×6
  - rastgele: geçme 10%, medyan hamle 26.5 (+18.5), medyan süre 55 s, süre aşımı 90, takılma 16; ilk dokunuş g1 28%, r4 24%, r2 23%; takılma noktaları {başlangıç}×6 {r1}×2 {r1, r2}×2
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş r2 100%
  - temkinli: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 34%, r1 33%, r2 33%
- Motor: en kısa solved (35 durum, tarama tam, 9 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 16 ms.

## L08 (c) v1 — indeks 2.8

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.19×0.07=0.14; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.84×0.07=0.60; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.01×0.07=0.01; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 7 hamle (0 yer değiştirme), tahmini süre 8 s / limit 39 s; zorunlu hamle payı 43%; en az ghost geçişi 3.
- En kısa yol: r1↗, r4↗, b1↗, b2↗, r2↗, r3↗, g1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 7 (+0), medyan süre 8 s; ilk dokunuş r4 52%, r1 48%
  - dalgın 25%: geçme 100%, medyan hamle 8 (+1), medyan süre 11 s; ilk dokunuş r4 48%, r1 46%, b1 6%
  - rastgele: geçme 3%, medyan hamle 22 (+15), medyan süre 39 s, süre aşımı 97, takılma 22; ilk dokunuş r1 46%, r4 32%, b1 22%; takılma noktaları {başlangıç}×10 {r1}×4 {r1, b1, r4}×4
  - ileri bakış 2: geçme 100%, medyan hamle 7 (+0), medyan süre 9 s; ilk dokunuş r4 100%
  - temkinli: geçme 100%, medyan hamle 7 (+0), medyan süre 8 s; ilk dokunuş r4 52%, r1 48%
- Motor: en kısa solved (11 durum, tarama tam, 10 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 9 ms.

## L08 (d) v1 — indeks 2.9

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.25×0.13=0.32; openers 0.50×0.09=0.45; decision 0.17×0.09=0.15; options 0.00×0.07=0.00; freedom 0.69×0.07=0.50; gates 0.00×0.05=0.00; ghost 1.00×0.09=0.90; time 0.01×0.07=0.00; sim 0.00×0.11=0.00; random 0.83×0.05=0.45; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (1 yer değiştirme), tahmini süre 10 s / limit 49 s; zorunlu hamle payı 25%; en az ghost geçişi 2.
- En kısa yol: r1↗, b1↗, r4↗, b2↗, r2→(0,3), r3↗, r2↗, g1↗
- Karar adımları: adım 5 r2: 2 seçenekten 2 en kısada
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 8 (+0), medyan süre 10 s; ilk dokunuş r4 34%, r1 33%, b1 33%
  - dalgın 25%: geçme 100%, medyan hamle 10 (+2), medyan süre 14 s; ilk dokunuş b1 39%, r4 32%, r1 29%
  - rastgele: geçme 17%, medyan hamle 25 (+17), medyan süre 42 s, süre aşımı 83, takılma 39; ilk dokunuş r1 41%, b1 32%, r4 27%; takılma noktaları {başlangıç}×5 {r1, b1, r3, r4, b2}×5 {r1, b1, r4}×5
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 10 s; ilk dokunuş r4 34%, r1 33%, b1 33%
  - temkinli: geçme 100%, medyan hamle 8 (+0), medyan süre 10 s; ilk dokunuş r4 34%, r1 33%, b1 33%
- Motor: en kısa solved (113 durum, tarama tam, 5 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 11 ms.

## L08 (e) v1 — indeks 2.4

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.19×0.07=0.14; repo 0.00×0.13=0.00; openers 0.50×0.09=0.45; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.77×0.07=0.56; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.01×0.07=0.01; sim 0.00×0.11=0.00; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 7 hamle (0 yer değiştirme), tahmini süre 8 s / limit 39 s; zorunlu hamle payı 43%; en az ghost geçişi 1.
- En kısa yol: r1↗, r4↗, r5↗, b1↗, r2↗, r3↗, g1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 7 (+0), medyan süre 8 s; ilk dokunuş r5 34%, r1 33%, r4 33%
  - dalgın 25%: geçme 100%, medyan hamle 9 (+2), medyan süre 12 s; ilk dokunuş r4 41%, r5 35%, r1 24%
  - rastgele: geçme 3%, medyan hamle 20 (+13), medyan süre 35 s, süre aşımı 97, takılma 12; ilk dokunuş r4 41%, r5 36%, r1 23%; takılma noktaları {başlangıç}×4 {r4}×2 {r1}×1
  - ileri bakış 2: geçme 100%, medyan hamle 7 (+0), medyan süre 9 s; ilk dokunuş r5 34%, r1 33%, r4 33%
  - temkinli: geçme 100%, medyan hamle 7 (+0), medyan süre 8 s; ilk dokunuş r5 34%, r1 33%, r4 33%
- Motor: en kısa solved (15 durum, tarama tam, 2 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 11 ms.

## L08 (f) v1 — indeks 2.6

- Bölüm: tanitim; niyet: üretici: L08, seed 1
- Özellikler (değer × ağırlık = katkı): moves 0.24×0.07=0.17; repo 0.00×0.13=0.00; openers 0.75×0.09=0.67; decision 0.00×0.09=0.00; options 0.00×0.07=0.00; freedom 0.62×0.07=0.45; gates 0.00×0.05=0.00; ghost 0.80×0.09=0.72; time 0.01×0.07=0.00; sim 0.01×0.11=0.01; random 0.97×0.05=0.52; lock 0.00×0.10=0.00
- En kısa çözüm: 8 hamle (0 yer değiştirme), tahmini süre 12 s / limit 57 s; zorunlu hamle payı 13%; en az ghost geçişi 1.
- En kısa yol: r2↗, g1↗, r1↗, r3↗, b1↗, r4↗, b2↗, y1↗
- Karar adımı yok: her an en az bir blok çıkabiliyor.
- Simüle oyuncular:
  - açgözlü: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 52%, r2 48%
  - dalgın 25%: geçme 99%, medyan hamle 10 (+2), medyan süre 16 s, süre aşımı 1, takılma 1; ilk dokunuş g1 50%, r2 42%, r4 6%; takılma noktaları {r2, b1, r3, g1, r4, b2}×1
  - rastgele: geçme 3%, medyan hamle 27 (+19), medyan süre 50 s, süre aşımı 97, takılma 12; ilk dokunuş g1 32%, r2 30%, r4 27%; takılma noktaları {başlangıç}×6 {r4}×2 {r2, r4}×1
  - ileri bakış 2: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 52%, r2 48%
  - temkinli: geçme 100%, medyan hamle 8 (+0), medyan süre 12 s; ilk dokunuş g1 52%, r2 48%
- Motor: en kısa solved (27 durum, tarama tam, 2 ms); sıra skipped (0 makro, 0 mikro, 0 ms); sim 14 ms.
