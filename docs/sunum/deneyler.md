# Engel deneyleri: aynı hat, iki fikir

## Aynı hat, iki fikir

| Adım | Sayaçlı Ghost | Flip Door |
|---|---|---|
| Kural | RULES.md §13 | RULES.md §14 |
| Veri alanı | `BlockDef.ghostCounter` | `ExitDef.flip` |
| Hücre kodu | `g1*3` | `r~` |
| Kilit kaynağı | sayaç dolunca hayalet katılaşır | her çıkışta kapı döner (parite) |
| Tanıtım cümlesi | Sayı sıfırlanınca hayalet katılaşır. | Her çıkışta kapı açılır ya da kapanır. |
| Ölçülen tahta | 2 | 4 |
| Δ indeks | +0.7 | +1.5 |
| Δ yer değiştirme | +0.5 | +1.0 |
| Δ kilit payı | +13 puan | +0 puan |
| Δ dalgın geçme | -32 puan | -74 puan |
| Ayırt eden ajan | 3 / 5 | 3 / 5 |

## Simüle oyuncular neyi ayırt ediyor

| Ajan | Sayaçlı Ghost: Δ geçme | hüküm | Flip Door: Δ geçme | hüküm |
|---|---|---|---|---|
| Açgözlü | -30 puan | ayırt ediyor | -69 puan | ayırt ediyor |
| Dalgın (%25) | -32 puan | ayırt ediyor | -74 puan | ayırt ediyor |
| Rastgele | +0 puan | ayırt etmiyor | +0 puan | ayırt etmiyor |
| 2 adım ileri bakan | +0 puan | ayırt etmiyor | -1 puan | ayırt etmiyor |
| Temkinli | -21 puan | ayırt ediyor | -70 puan | ayırt ediyor |

- Sayaçlı Ghost: 2 tahtada indeks +0.7, yer değiştirme +0.5; kilit payı +13 puan: yanlış sıra kilitliyor; dalgın geçme -32 puan.
- Flip Door: 4 tahtada indeks +1.5, yer değiştirme +1.0; kilit payı değişmedi: dikkatsiz oyunda kilit nadir, zorluk sıra ve yer değiştirmeden geliyor; dalgın geçme -74 puan.

- Açgözlü, Dalgın (%25), Temkinli: Sayaçlı Ghost ve Flip Door deneylerinin hepsinde önce/sonra farkını görüyor; engel fikri elemede bu ajanlara bakılır.
- Rastgele: her iki durumda da hemen hep kaybediyor (taban etkisi); bu ajan engel kararına girdi vermez.
- 2 adım ileri bakan: doğru sırayı iki durumda da buluyor (tavan etkisi); engelin "çözülebilir ama dikkatsizi yakalar" olduğunu doğrular, farkı ölçmez.

Eşik: |Δ geçme| ≥ 10 puan "ayırt ediyor". Yön çözücüyle uyum: indeks artınca geçme düşmeli.
