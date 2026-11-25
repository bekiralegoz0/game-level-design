# Analiz raporu

Üretim: 2026-11-25T21:36:01.571Z

Toplam 102 olay; 56 test satırı ayrıldı. Analiz edilen oyuncu: 2.

`*` işareti küçük örneklem: level'a ulaşan oyuncu sayısı 10'un altında.

## Veri kalitesi

2 hata, 1 uyarı. `npm run analyze -- --strict` bu durumda 2 ile çıkar; hata satırları düzelene ya da ayıklanana kadar karşılaştırma bölümlerine güvenme.

| Kontrol | Durum | Sayı | Not ve örnekler |
|---|---|---|---|
| Zorunlu alanlar (`schema.required`) | temiz | 0 / 46 |  |
| Sabit değer alanları (`schema.enum`) | temiz | 0 / 107 |  |
| Sayısal alan aralıkları (`schema.range`) | temiz | 0 / 7 |  |
| Çıkış zamanları (`schema.exitTimes`) | **HATA** | 2 / 7 | örnek: 8bdd8b9c L01a#1 ts=1795280641774 (blok sayısından çok, win ama 5/3 çıkış); a54ebbf2 L01a#2 ts=1795374954661 (blok sayısından çok, win ama 5/3 çıkış) |
| Olay şeması sürümü (`schema.version`) | temiz | 0 / 46 | 46 satırda sürüm yok, v1 sayıldı. |
| Hamle kaydı tutarlı (`movelog.consistency`) | temiz | 0 / 0 |  |
| Deneme numaraları ardışık (`sequence.attemptNo`) | uyarı | 1 / 4 | örnek: a54ebbf2 L01a#2 ts=1795374954661 (sıra: 2) |
| Başlangıcı olmayan bitiş (`orphan.levelEnd`) | temiz | 0 / 7 |  |
| Bitişi olmayan başlangıç (`orphan.levelStart`) | bilgi | 12 / 22 | Sekmeyi kapatan oyuncular; çok ise beacon gönderimi incelenmeli. örnek: 8bdd8b9c L75a#2 ts=1795374860627 (level_end yok); 8bdd8b9c L75a#2 ts=1795374934041 (level_end yok); a54ebbf2 L75a#5 ts=1795378782381 (level_end yok); a54ebbf2 L02a#1 ts=1795379095136 (level_end yok); a54ebbf2 L02a#1 ts=1795379290240 (level_end yok) |
| session_start olmayan oturum (`session.noStart`) | bilgi | 0 / 17 |  |
| Yinelenen satır oranı (`dedupe.rate`) | bilgi | 5 / 107 | %4.7; %5 üstü yeniden gönderim sorunu demektir. |
| levels.json ve history'de olmayan level (`levels.unknown`) | temiz | 0 / 29 |  |
| Oyuncu başına tek varyant (`variant.sticky`) | temiz | 0 / 5 |  |
| Zaman damgaları makul (`clock.sanity`) | temiz | 0 / 46 |  |
| Gönderim gecikmesi (`received.lag`) | bilgi | 0 / 46 | medyan 3 s, %95 9 s; 1 günden geç gelen satır sayısı. |
| Hem test hem gerçek oyuncu (`test.leakage`) | **HATA** | 2 / 6 | örnek: a54ebbf2 ts=1795279399495; 8bdd8b9c ts=1795280637154 |
| Geliştirme derlemesinden gerçek satır (`test.devBuild`) | temiz | 0 / 46 |  |
| Derleme dağılımı (`build.mix`) | bilgi | 9 / 102 | cffb82f-2026-11-25: 20 satır, 2026-11-25 – 2026-11-25; 9936701-2026-11-21: 17 satır, 2026-11-21 – 2026-11-25; 8222a2a-2026-11-25: 2 satır, 2026-11-25 – 2026-11-25; 3506acf-2026-11-24: 8 satır, 2026-11-24 – 2026-11-24; 4bf8120-2026-11-23: 2 satır, 2026-11-23 – 2026-11-23; 19ffff4-2026-11-23: 2 satır, 2026-11-23 – 2026-11-23; 9936701-2026-11-22: 29 satır, 2026-11-22 – 2026-11-22; 31797f6-2026-11-21: 14 satır, 2026-11-21 – 2026-11-21; test: 8 satır, 1970-07-27 – 1970-07-27 |

Önem: HATA satırları analizi bozar (şema, bilinmeyen level, test sızıntısı, varyant kayması); uyarı satırları eksik ya da şüpheli veri; bilgi satırları yalnız sayım. Örnek biçimi: oyuncu kimliğinin ilk 8 hanesi, level ve deneme, zaman damgası.

## Level bazında

| Sıra | Level | Oyuncu | Deneme | Medyan deneme | Hedef | İlk denemede geçme | Hedef | Kazanırken kalan süre (medyan / %10) | Orta faz payı | Az kaldı kayıpları | Ghost kullanımı | İnceleme süresi | Geç oranı |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 a v1 * | 2 | 2 | 1 | 1 | 50% | 95% | 35.8 s / 35.3 s | – | – | 0% | 54.7 s | 0% |
| 2 | L02 a v1 * | 1 | 0 | – | 1 | 0% | 90% | – / – | – | – | – | – | 0% |
| 75 | L75 a v1 * | 2 | 5 | – | – | 0% | – | – / – | 29% | 0% | 0% | 2.4 s | 0% |

Tanımlar: medyan deneme = oyuncu başına level'ı geçene ya da "geç" diyene kadarki deneme sayısının medyanı. İlk denemede geçme = ilk denemesi kazanç olan oyuncular / level'a başlayan oyuncular. Orta faz payı = son Ice Door ya da Shutter'ın açılma zamanı / deneme süresi. Az kaldı = 2 ya da daha az blok kalmış süre bitimi kayıpları / tüm kayıplar. Ghost kullanımı = en az bir ghost geçişi olan denemeler. İnceleme süresi = ilk dokunuştan önceki süre (medyan).

![Medyan deneme](charts/medyan-deneme.svg)

## Kesitler

### Deneyimli oyuncular

| Sıra | Level | Oyuncu | Deneme | Medyan deneme | Hedef | İlk denemede geçme | Hedef | Kazanırken kalan süre (medyan / %10) | Orta faz payı | Az kaldı kayıpları | Ghost kullanımı | İnceleme süresi | Geç oranı |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L01 a v1 * | 2 | 2 | 1 | 1 | 50% | 95% | 35.8 s / 35.3 s | – | – | 0% | 54.7 s | 0% |
| 2 | L02 a v1 * | 1 | 0 | – | 1 | 0% | 90% | – / – | – | – | – | – | 0% |
| 75 | L75 a v1 * | 2 | 5 | – | – | 0% | – | – / – | 29% | 0% | 0% | 2.4 s | 0% |

### Yeni oyuncular

Veri yok.

### Varyantlar yan yana

Birden fazla varyantı olan level için henüz veri yok.

### Tahmini zorluk ve medyan deneme

`predictedIndex` ve medyan deneme birlikte olan level yok.

## Varyant karşılaştırması

Gözlem birimi oyuncu: ilk denemede geçme, çözüme kadar deneme, ilk kazançtaki süre ve hamle. Her varyant için oynanan en yeni sürüm alınır. Güven aralığı %95, çoklu karşılaştırmada Holm. 10 oyuncu altı yalnız betimleyici, 30 altı ön sonuç.

Birden fazla varyantı oynanmış level yok.

## Sürüm karşılaştırması

Birden fazla sürümü oynanmış level yok.

## Hamle günlüğü

Hamle kaydı olan denemelerden (olay şeması v2). Boşa hamle = yerinde bırakma, çıkıştan uzaklaşan hamle ve daha önce durulan hücreye dönüş / tüm girişler; yanal hamle nötr. Hamle / en kısa = kazananlarda (hamle + çıkış) / en kısa çözüm. Takılma noktası = kayıplarda bir bloğu bıraktıktan sonraki uzun bekleme; "(son)" süre bitene kadar bekleme. Dondu = son beklemesi sürenin dörtte birini aşan kayıplar.

Hamle kaydı olan deneme yok (Apps Script dağıtımı ve istemci sürümü v2 olmalı).

## Huni

| Sıra | Level | Ulaşan oyuncu |
|---|---|---|
| 1 | L01 | 2 |
| 2 | L02 | 1 |
| 75 | L75 | 2 |

![Huni](charts/huni.svg)

## Level içi tempo

Kazanılan denemelerde çıkış sırasına göre çıkışlar arası medyan süre. Uzun aralık düşünme anını, kısa aralık akışı gösterir.

### L01 a v1

Aralıklar (s): 0.2 → 1.1 → 1.0 → 0.8 → 0.9

![Tempo L01 a v1](charts/tempo-L01-a-v1.svg)

