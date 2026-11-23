# Karar günlüğü

Her level ayarı için bir kayıt. Yeni kayıt en üste. Sürümü artırmadan yerleşim değiştirme; `levels:pull` zaten durdurur.

Rapor: `npm run analyze` → `analysis/report.md`, "Sürüm karşılaştırması" bölümü.

---

## Şablon

### LXX — vN → vN+1 (tarih)

- **Ne değişti:** (örn. sağ Ice Door 3'ten 2'ye indi; sarı 1x3 blok 1x2 oldu)
- **Neden:** rapordaki hangi sayı? (örn. medyan deneme 4, hedef 2; "az kaldı" kayıpları %60: oyuncular çözümü buluyor ama süre yetmiyor)
- **Beklenti:** değişiklikten sonra hangi sayı nereye gelmeli?
- **Önceki sonuç (vN):** oyuncu, medyan deneme, ilk denemede geçme, geç oranı, az kaldı
- **Sonraki sonuç (vN+1):** aynı alanlar, veri gelince doldurulur
- **Karar:** kaldı / geri alındı / bir tur daha

---

## Kayıtlar

(henüz yok)

---

## Motor notları

### 2026-11-24 — Hızlı kural aynası (`src/engine`)

- **Karar:** Analiz araçları için `src/core`'un typed array aynası yazıldı. Durum = blok başına sol üst köşe hücresi; aynı şekil, renk ve ghost bayrağındaki bloklar bir "sınıf"tır ve değiştirilebilir; karma Zobrist toplamıdır. `src/core` değişmedi, kuralların tek tanımı olmaya devam ediyor.
- **Neden:** Core'un ayrık hamle API'si saniyede 15–40 bin durum işliyordu; en kısa çözüm ve sıra taraması için yetersiz. Motor aynı level'larda 350 bin–1 milyon durum/s (`npm run bench:engine`).
- **Sigorta:** `tests/engine` her tahtada motor ile core'un aynı hamle kümesini ürettiğini doğrular: elle yazılmış tahtalar, `levels.json` üzerinde rastgele yürüyüş ve 300 rastgele küçük tahta. Kural değişikliği önce core'a girer; bu testler kırılınca motor güncellenir.

### 2026-11-24 — Çekirdek düzeltmesi: iç duvar çıkışının öbür tarafı

- **Hata:** `findExit` çıkış kenarının ötesindeki her hücreyi çıkış alanı sayıyordu. İç duvar çıkışının (`#r>`) öbür bölmesindeki aynı renkli blok, çıkışa doğru dokunulduğunda yerinden oynamadan "çıkmış" sayılabiliyordu. L75'te kırmızı alt/üst iç çıkışların ötesinde kırmızı bloklar var; motor aynası yazılırken fark edildi.
- **Düzeltme:** Çıkış yalnızca bloğun ön kenarı çıkış kenarında ya da gerisindeyken bulunur. Test: `tests/core/exits.test.ts` "iç duvar çıkışı".
- **Etki:** 13 level'ın çözülebilirlik sonucu değişmedi.

### 2026-11-24 — Çekirdek düzeltmesi: aynı şeritte iki çıkış

- **Hata:** Aynı renk ve yönde, şeritleri çakışan iki çıkış varken (frame çıkışı ve iç duvar çıkışı aynı sütunda) `findExit` level sırasındaki ilkini seçiyordu. Blok öndeki çıkışın kenarında olsa bile sıradaki çıkış onu gölgeliyor, oyuncu oradan hiç çıkamıyordu. Rastgele tahta fuzz testi buldu; mevcut level'larda böyle bir çift yok.
- **Düzeltme:** Uyan açık çıkışlar arasında hareket yönünde en yakın olan seçilir; eşitlikte level'daki ilk. Test: `tests/core/exits.test.ts` "aynı şeritte iki çıkış".

