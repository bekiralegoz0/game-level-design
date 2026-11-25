# Üretici adayları: ornek (seed 1)

Üretim: 2026-11-25T22:22:12.507Z. 45 aday huniye girdi, 45 tekil ölçüldü (0 yinelenen atlandı), 1 mutasyon turu, 3.3 s. Doğrulanamayan 0.

| Aşama | Giren | Elenen | Geçen |
|---|---|---|---|
| Şema geçerli | 45 | 0 | 45 |
| Çözülebilir | 45 | 35 | 10 |
| En kısa çözüm bulundu | 10 | 0 | 10 |
| Kilit / açılamayan kapı yok | 10 | 0 | 10 |
| Bantlar (yer değiştirme, açıcı, ghost, süre, indeks) | 10 | 6 | 4 |
| Simülasyon geçme bandı | 4 | 0 | 4 |
| Çeşitlilik seçimi | 4 | 1 | 3 |

Seçilen adaylar fitness artan sırada; "uygunluk" bant ortasına uzaklıktır (0 en iyi). Seçtiğin adayı Sheet'e almak için README "Level üretici" bölümü.

| Sıra | Level | Bölüm | İndeks | Hedef deneme | Gerçek deneme | En kısa | Açıcı | Uyarı |
|---|---|---|---|---|---|---|---|---|
| 7 | L07 d v1 | Normal | 3.8 | 1 | – | 14 (+2) | 1 | 2 uyarı |
| 7 | L07 e v1 | Normal | 1.5 | 1 | – | 12 | 2 | 2 uyarı |
| 7 | L07 f v1 | Normal | 1.9 | 1 | – | 12 | 1 | 2 uyarı |

`*` küçük örneklem (10 oyuncudan az).

## 7. L07 d v1 — Normal (draft)

![L07 d](ornek-1/L07-d-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme –.
- Niyet: üretici: ornek, seed 1
- Not: uygunluk 0.11; indeks 3.8, en kısa 14 hamle / 2 yer değiştirme, açıcı 1, dalgın geçme 0.86, süre oranı 2.9×
- 6×8, 12 blok (1 ghost), 2 çıkış (0 Ice Door), 0 Shutter, süre 76 s.

**Çözücü**

- Zorluk indeksi 3.8 / 10.
- En kısa çözüm 14 hamle, 2 yer değiştirme; karar adımı 2; zorunlu hamle 21%.
- Açılışta çıkabilen 1; sıra serbestliği 52% (35640 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 0, borç 0, açılamayan 0.
- Süre oranı 2.9× (tahmini en kısa 26 s). Simüle geçme: dalgın 86%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `variant.diff`: Varyant e ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.
- uyarı `variant.diff`: Varyant f ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.

## 7. L07 e v1 — Normal (draft)

![L07 e](ornek-1/L07-e-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme –.
- Niyet: üretici: ornek, seed 1
- Not: uygunluk 0.25; indeks 1.5, en kısa 12 hamle / 0 yer değiştirme, açıcı 2, dalgın geçme 0.98, süre oranı 2.9×
- 6×8, 12 blok (1 ghost), 2 çıkış (0 Ice Door), 0 Shutter, süre 56 s.

**Çözücü**

- Zorluk indeksi 1.5 / 10.
- En kısa çözüm 12 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 8%.
- Açılışta çıkabilen 2; sıra serbestliği 70% (1110900 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 0, borç 0, açılamayan 0.
- Süre oranı 2.9× (tahmini en kısa 19 s). Simüle geçme: dalgın 98%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `variant.diff`: Varyant d ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.
- uyarı `variant.diff`: Varyant f ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.

## 7. L07 f v1 — Normal (draft)

![L07 f](ornek-1/L07-f-v1.svg)

**Brief**

- Hedef medyan deneme 1, ilk denemede geçme –.
- Niyet: üretici: ornek, seed 1
- Not: uygunluk 0.22; indeks 1.9, en kısa 12 hamle / 0 yer değiştirme, açıcı 1, dalgın geçme 0.98, süre oranı 2.9×
- 6×8, 12 blok (1 ghost), 2 çıkış (1 Ice Door), 0 Shutter, süre 55 s.

**Çözücü**

- Zorluk indeksi 1.9 / 10.
- En kısa çözüm 12 hamle, 0 yer değiştirme; karar adımı 0; zorunlu hamle 17%.
- Açılışta çıkabilen 1; sıra serbestliği 61% (207876 sıra); ölü uç 0.
- Ghost zorunlu: hayır. Kapı 1, borç 0, açılamayan 0.
- Süre oranı 2.9× (tahmini en kısa 19 s). Simüle geçme: dalgın 98%, rastgele –.

**Gerçek veri**

Henüz yok.

**Uyarılar**

- uyarı `variant.diff`: Varyant d ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.
- uyarı `variant.diff`: Varyant e ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.

