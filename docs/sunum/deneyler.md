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

- Sayaçlı Ghost: 2 tahtada zorluk indeksi +0.7 değişti, en kısa çözümdeki yer değiştirme sayısı +0.5 değişti. Kilit payı 13 puan arttı; yani yanlış sıra oyuncuyu gerçekten kilitliyor. Dalgın oyuncunun geçme oranı 32 puan düştü.
- Flip Door: 4 tahtada zorluk indeksi +1.5 değişti, en kısa çözümdeki yer değiştirme sayısı +1.0 değişti. Kilit payı değişmedi: dikkatsiz oyunda kilit nadir, zorluk kilitten değil sıra ve yer değiştirmeden geliyor. Dalgın oyuncunun geçme oranı 74 puan düştü.

- Açgözlü, Dalgın (%25), Temkinli: bu oyuncular Sayaçlı Ghost ve Flip Door deneylerinin hepsinde engelsiz ve engelli tahta arasındaki farkı görüyor. Bir engel fikrini elerken bu oyunculara bakmak yeterli.
- Rastgele: bu oyuncu engel olsa da olmasa da hemen her zaman kaybediyor; geçme oranı tabanda olduğu için engel kararına bir şey katmıyor.
- 2 adım ileri bakan: bu oyuncu doğru sırayı iki durumda da buluyor. Bu, engelin çözülebilir kaldığını ve yalnız dikkatsiz oyuncuyu yakaladığını doğruluyor; ama farkı ölçmüyor.

Eşik: |Δ geçme| ≥ 10 puan "ayırt ediyor". Yön çözücüyle uyum: indeks artınca geçme düşmeli.
