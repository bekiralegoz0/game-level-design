# Analiz raporu

Üretim: 2026-11-21T16:55:46.578Z

Toplam 20 olay; 0 gerçek satırı ayrıldı. Analiz edilen oyuncu: 3.

`*` işareti küçük örneklem: level'a ulaşan oyuncu sayısı 10'un altında.

## Level bazında

| Sıra | Level | Oyuncu | Deneme | Medyan deneme | Hedef | İlk denemede geçme | Hedef | Kazanırken kalan süre (medyan / %10) | Orta faz payı | Az kaldı kayıpları | Ghost kullanımı | İnceleme süresi | Geç oranı |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 a v1 * | 2 | 3 | 1 | – | 100% | – | 36.9 s / 34.6 s | – | 0% | 0% | 8.9 s | 50% |

Tanımlar: medyan deneme = oyuncu başına level'ı geçene ya da "geç" diyene kadarki deneme sayısının medyanı. İlk denemede geçme = ilk denemesi kazanç olan oyuncular / level'a başlayan oyuncular. Orta faz payı = son Ice Door ya da Shutter'ın açılma zamanı / deneme süresi. Az kaldı = 2 ya da daha az blok kalmış süre bitimi kayıpları / tüm kayıplar. Ghost kullanımı = en az bir ghost geçişi olan denemeler. İnceleme süresi = ilk dokunuştan önceki süre (medyan).

![Medyan deneme](charts/medyan-deneme.svg)

## Kesitler

### Deneyimli oyuncular

| Sıra | Level | Oyuncu | Deneme | Medyan deneme | Hedef | İlk denemede geçme | Hedef | Kazanırken kalan süre (medyan / %10) | Orta faz payı | Az kaldı kayıpları | Ghost kullanımı | İnceleme süresi | Geç oranı |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 a v1 * | 2 | 3 | 1 | – | 100% | – | 36.9 s / 34.6 s | – | 0% | 0% | 8.9 s | 50% |

### Yeni oyuncular

Veri yok.

### Varyantlar yan yana

Birden fazla varyantı olan level için henüz veri yok.

### Tahmini zorluk ve medyan deneme

`predictedIndex` ve medyan deneme birlikte olan level yok.

## Huni

| Sıra | Level | Ulaşan oyuncu |
|---|---|---|
| 1 | L01 | 2 |

![Huni](charts/huni.svg)

## Level içi tempo

Kazanılan denemelerde çıkış sırasına göre çıkışlar arası medyan süre. Uzun aralık düşünme anını, kısa aralık akışı gösterir.

### L01 a v1

Aralıklar (s): 0.2 → 0.7 → 0.5 → 1.0 → 0.5

![Tempo L01 a v1](charts/tempo-L01-a-v1.svg)


> Bu rapor `--test` ile yalnızca test satırlarından üretildi.
