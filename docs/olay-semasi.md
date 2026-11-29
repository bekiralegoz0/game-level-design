# Olay şeması

Oyun her olayı Sheet'in `events` sekmesine bir satır olarak gönderir. Alan listesi sürümlenir; `schemaVersion` alanı satırın hangi sürümle yazıldığını söyler. Analizör (`npm run analyze`) eksik `schemaVersion`'ı v1 sayar, desteklediğinden büyük sürümü veri kalitesinde hata olarak işaretler (`src/analysis/checks.ts`, `SUPPORTED_SCHEMA_VERSION`).

## Ortak alanlar (her olay)

| Alan | Tür | Anlam |
|---|---|---|
| `ts` | ms | Olayın istemcideki zamanı |
| `playerId` | metin | Tarayıcıda üretilen rastgele kimlik; kişisel veri yok |
| `sessionId` | metin | Sayfa açılışı başına kimlik |
| `build` | metin | Yayın kimliği (`commit-YYYY-MM-DD`), geliştirmede `dev` |
| `isTest` | boole | `?test=1` ile açılan oturum |
| `experienced` | boole ya da boş | Açılış sorusunun cevabı |
| `event` | `session_start`, `level_start`, `level_end` | |
| `device` | metin | Platform, uygulama içi tarayıcı, ekran boyutu |
| `schemaVersion` | sayı | v2'den itibaren; eksikse v1 |
| `receivedAt` | ISO metin | Apps Script'in satırı aldığı an (sunucu yazar) |

## Level olayları (`level_start`, `level_end`)

| Alan | Anlam |
|---|---|
| `levelId`, `levelVersion`, `variant`, `order` | Hangi level, sürüm, varyant, sıra (değişmez kural 4) |
| `attemptNo` | Oyuncunun bu level'daki deneme numarası, 1'den başlar |

## Deneme sonu (`level_end`)

| Alan | Anlam |
|---|---|
| `result` | `win`, `fail_time`, `skip`, `quit`, `restart` |
| `preTouchMs` | Tahta gösterildikten ilk dokunuşa kadar geçen süre |
| `durationMs` | Süre başlangıcından bitişe; süre sınırıyla sınırlı |
| `moves` | Hamle sayısı (yer değiştirme + çıkış) |
| `timeLeftMs` | Kalan süre |
| `blocksLeft` | Çıkmamış blok sayısı |
| `exitTimesMs` | Her çıkışın zamanı, sırayla |
| `lastGateOpenMs` | Son Ice Door ya da Shutter'ın açıldığı an; kapı yoksa boş. Flip Door sayılmaz (her çıkışta döner, tek bir son açılış anı yok) |
| `ghostPasses` | Ghost içinden geçiş sayısı |
| `moveLog` | v2: hamle kaydı (aşağıda) |
| `moveLogDropped` | v2: sınır yüzünden düşen en eski giriş sayısı; `-1` = tarayıcı depolama kotası dolunca kayıt silindi |

## Hamle kaydı (`moveLog`, v2)

Her bırakma ve her çıkış bir giriştir. Tel biçimi kısa anahtarlıdır (giriş ≈ 40 bayt):

```json
{ "t": 2400, "b": "b2", "k": "x", "f": [2, 0], "o": [2, -1], "g": 1, "e": "e2" }
```

| Anahtar | Anlam |
|---|---|
| `t` | Süre başlangıcından itibaren ms |
| `b` | Blok kimliği |
| `k` | `m` hamle (blok yer değiştirdi), `x` çıkış, `n` yerinde bırakma |
| `f`, `o` | Başlangıç ve bitiş konumu (bloğun sol üst hücresi); çıkışta `o` çıkış anındaki konum |
| `g` | 1 ise hamle ghost içinden geçti |
| `e` | Çıkışta çıkış kimliği |

Sınır deneme başına 200 giriş; aşınca en eski düşer ve `moveLogDropped` artar (kayıp anına yakın hamleler daha değerli). Sheet hücresi 49 000 karakteri aşarsa Apps Script kırpar ve `…#truncated` ekler; analizör böyle hücreyi bozuk sayar. Tarayıcı kuyruğu depolama kotasına takılırsa en eski kayıtların hamle kaydı silinir (`moveLogDropped = -1`), olayın kendisi gider.

Analizör (`src/analysis/movelog.ts`) tam kayıtlı denemelerden ilk dokunulan blok, boşa hamle, hamle / en kısa, ilk çıkışa kadar süre, takılma noktaları ve dokunuş ısısı çıkarır; kırpılmış kayıtlar yalnız sayılır.

## Sürüm günlüğü

- **v1** (ilk yayın): ortak alanlar (`schemaVersion` hariç), level olayları, deneme sonu alanları `ghostPasses`'a kadar.
- **v2** (2026-11-24): `schemaVersion`, `moveLog`, `moveLogDropped`. Apps Script sütunları sona ekler; eski satırlar değişmez.
