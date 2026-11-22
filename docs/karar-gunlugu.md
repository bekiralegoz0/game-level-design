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
