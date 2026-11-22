# LEVELS.md: level brief'leri ve taslaklar

Bu dosya iki şey içerir: 16 level'ın brief planı ve ilk on level'ın çizilmiş, doğrulanmış taslakları. Taslakların makine tarafından okunur hali `levels_draft.json` dosyasındadır.

## Claude Code için

- `levels_draft.json` içindeki level'ları projenin kendi level biçimine çevir ve Sheet'e ya da `levels.json` dosyasına ekle. Bu level'lar proje sahibinin onayıyla hazırlandı, yerleşimlerini değiştirme.
- Koordinatlar: `x` soldan, `y` üstten sıfırdan başlar. Bir çıkışın `start` değeri, sol ve sağ kenarda satır, üst ve alt kenarda sütun numarasıdır. `ice` sıfırsa çıkış açıktır, sıfırdan büyükse o kadar çıkıştan sonra açılan bir Ice Door'dur. Shutter'ın `cells` alanı örttüğü hücreleri, `counter` alanı sayacını verir.
- 7. level'ın üç kaydı vardır: `variant` alanı a, b ve c. Üçünde tahta ve çıkışlar aynıdır, yalnızca hangi bloğun hayalet olduğu değişir.
- Her level'ın `check` alanı bağımsız bir çözücünün sonucudur: çözülebilir mi, açılışta kaç blok çıkabiliyor, hayalet geçişi zorunlu mu, çözümde kaç yer değiştirme hamlesi gerekiyor. `npm run levels:check` sonucun bundan farklıysa dur ve farkı bildir. Fark, iki çözücüden birinin `RULES.md`'yi farklı yorumladığını gösterir.
- `predictedIndex` boş bırakıldı. Proje sahibi dolduracak. Boş değeri raporda "tahmin yok" olarak göster.
- 7. level'ın analizinde üç versiyonu yalnızca geçme oranıyla değil, medyan tamamlama süresi ve hamle sayısıyla da karşılaştır.

## Brief planı

| Level | Bölüm | Amaç | Hedef medyan deneme | Hedef ilk denemede geçme | Durum |
|---|---|---|---|---|---|
| L01 | Isınma | Sürükleme, köşe dönme ve çıkışa itme | 1 | %95 | Hazır |
| L02 | Isınma | Tam dolu tahtada sıra fikri | 1 | %90 | Hazır |
| L03 | Isınma | Ice Door tanıtımı, boşaltılmış tahta | 1 | %90 | Hazır |
| L04 | Isınma | Tam dolu tahtada iki Ice Door | 1 | %85 | Hazır |
| L05 | Tanıtım | Ghost: iki bölmeyi bağlayan tek geçit | 1 | %70 | Hazır |
| L06 | Normal | Tam dolu tahtada hayalet koridoru ve beş Ice Door | 2 | %60 | Hazır |
| L07 a/b/c | Konum testi | Aynı tahta: hayalet koridorda, köşede, hayaletsiz | Tahmini siz yazın | Tahmini siz yazın | Hazır |
| L08 | Hard | Borçlu sayaç: kapı ancak öbür bölmeden gelenler çıkınca açılır | 3 | %30 | Hazır |
| L09 | Nefes ve tanıtım | Shutter, boşaltılmış tahta | 1 | %85 | Hazır |
| L10 | Normal | Örtünün altındaki geçit | 2 | %55 | Hazır |
| L11 | Normal | Çapraz hayaletler | 2 | %50 | Sırada |
| L12 | Super Hard | Hayaletin ardındaki örtü ve sayaçlı kapı | 5 | %15 | Sırada |
| L13 | Nefes | Az blok, bol süre | 1 | %90 | Sırada |
| L14 | Normal | Örtünün altındaki takım | 2 | %55 | Sırada |
| L15 | Hard | Sahte kısayol | 4 | %25 | Sırada |
| L16 | Super Hard | Final: iki bölme, örtü altında geçit ve borçlu sayaç | 6 | %10 | Sırada |

Hedefler öneridir. Medyan deneme aralıkları case'teki teşhis panelinden alındı: Normal 1–2, Hard 3–4, Super Hard 5–6. Tanıtım level'ının %70 hedefi de case'teki lansman ölçüm planından.

## Tasarım kuralı: hayaleti sabitle

Hayalet de bir bloktur ve sürüklenebilir. Yanında boş yer açılırsa oyuncu onu kenara çekip yolu açar ve içinden hiç geçmeden level'ı bitirir. Geçişin gerçekten gerekli olması için hayaletin, geçiş yapılacağı sırada hareket edememesi gerekir. Üç yöntem var:

- **Duvarla sabitleme:** Hayalet iki bölme arasındaki geçide oturur, ucu duvarların arasındadır (L05, L08, L10).
- **Komşuyla sabitleme:** Hayaletin yanındaki bloklar, çıkışları Ice Door olduğu için yerinden kalkamaz (L06).
- **Örtüyle sabitleme:** Hayalet Shutter'ın altındadır, örtü kalkana kadar ne görünür ne oynar (L10).

Dikkat: hayaletin altında ya da üstünde açılabilecek bir boşluk da onu serbest bırakır. L08'in ilk taslağında hayalet aşağı kayıp geçidi boşaltabiliyordu. Her hayaletli level'da çözücü bunu sınar: hayalet katı blok sayıldığında level hâlâ çözülüyorsa geçiş zorunlu değildir.

Konum testinde (L07) geçiş bilerek zorunlu tutulmadı. Orada ölçülen şey hayaletin yerinin zorluğu nasıl değiştirdiğidir.

## Taslaklar

Harfler blok kimliğidir. `#` duvar, `.` boş hücredir. Hayalet olan blok her level'ın blok listesinde belirtilir.

### L01 · Isınma

Sürüklemeyi, köşe dönmeyi ve bloğu kendi rengindeki çıkışa itmeyi öğretir.

```
. . . . .
. A A . .
. . . . .
. . . B .
. . . B .
C . . . .
```

- **Bloklar:** A kırmızı, B mavi, C sarı
- **Çıkışlar:** üst kenar 1–2, kırmızı; sağ kenar 3–4, mavi; üst kenar 4, sarı
- **Süre:** 60 saniye
- **Kontrol:** çözülebilir, açılışta 3 blok çıkabiliyor
- **Bir çözüm sırası:** A → B → C

### L02 · Isınma

Tam dolu tahtada sıra fikrini öğretir: önce çıkışa komşu bloklar, sonra arkadakiler.

```
A A B B C
A A D D C
E E D D C
F G G H H
F I I H H
J J K K K
```

- **Bloklar:** A kırmızı, B mavi, C sarı, D kırmızı, E mavi, F mor, G yeşil, H sarı, I yeşil, J mor, K yeşil
- **Çıkışlar:** sol kenar 0–1, kırmızı; üst kenar 2–3, mavi; sağ kenar 0–2, sarı; alt kenar 2–4, yeşil; alt kenar 0–1, mor
- **Süre:** 90 saniye
- **Kontrol:** çözülebilir, açılışta 5 blok çıkabiliyor
- **Bir çözüm sırası:** A → B → C → D → E → H → J → F → K → G → I

### L03 · Isınma

Ice Door tanıtımı: boşaltılmış tahtada, üç blok çıkınca açılan tek bir Ice Door.

```
. . B B .
A . . . .
A . . . C
. . . . C
. D D . .
. D D . .
```

- **Bloklar:** B mavi, A kırmızı, C sarı, D yeşil
- **Çıkışlar:** sol kenar 1–2, kırmızı; üst kenar 2–3, mavi; sağ kenar 2–3, sarı; alt kenar 1–2, yeşil, Ice Door 3
- **Süre:** 60 saniye
- **Kontrol:** çözülebilir, açılışta 3 blok çıkabiliyor
- **Bir çözüm sırası:** B → A → C → D

### L04 · Isınma

Tam dolu tahtada iki Ice Door: sayaçların sırayı nasıl belirlediğini gösterir.

```
A A A B B
C D D B B
C D D E E
F F G G H
I I G G H
J J J K K
```

- **Bloklar:** A kırmızı, B mavi, C yeşil, D mavi, E kırmızı, F yeşil, G sarı, H sarı, I mor, J mor, K sarı
- **Çıkışlar:** üst kenar 0–2, kırmızı; sağ kenar 0–1, mavi; alt kenar 3–4, sarı; sol kenar 1–2, yeşil, Ice Door 3; alt kenar 0–2, mor, Ice Door 2
- **Süre:** 90 saniye
- **Kontrol:** çözülebilir, açılışta 3 blok çıkabiliyor
- **Bir çözüm sırası:** A → B → D → C → E → F → J → I → K → H → G

### L05 · Tanıtım

Ghost tanıtımı: iki bölmeyi yalnızca hayalet bağlar. Soldaki kırmızı blok tek sürüklemeyle hayaletin içinden geçip sağdaki çıkıştan çıkar.

```
A A # C C
A A # C C
. . # . .
B B g . .
B B g . .
# # g # #
```

- **Bloklar:** A mavi, C mavi, B kırmızı, g mor (hayalet)
- **Çıkışlar:** sağ kenar 0–1, mavi; sağ kenar 3–4, kırmızı; alt kenar 2, mor, Ice Door 3
- **Süre:** 60 saniye
- **Kontrol:** çözülebilir, açılışta 2 blok çıkabiliyor, hayalet geçişi zorunlu (geçiş olmadan en fazla 1 çıkış)
- **Bir çözüm sırası:** C → B → A → g
- **Not:** Boşaltılmış tanıtım tahtası. Hayalet duvarlarla sabitlenmiştir, yana çekilemez: geçiş zorunludur.

### L06 · Normal

Tam dolu tahtada hayalet koridoru: sol taraftaki bloklar sağdaki çıkışlara ancak orta sütundaki hayaletin içinden geçerek ulaşır. Sırayı beş Ice Door belirler.

```
A A A C C
B B g D D
B B g D D
E E g F F
J J I F F
K K I L L
```

- **Bloklar:** A sarı, C sarı, B kırmızı, g mor (hayalet), D kırmızı, E kırmızı, F mavi, J yeşil, I mor, K yeşil, L yeşil
- **Çıkışlar:** sağ kenar 1–2, kırmızı; sağ kenar 3–4, mavi, Ice Door 3; alt kenar 3–4, yeşil, Ice Door 4; üst kenar 2–4, sarı, Ice Door 7; alt kenar 2, mor, Ice Door 9
- **Süre:** 120 saniye
- **Kontrol:** çözülebilir, açılışta 1 blok çıkabiliyor, hayalet geçişi zorunlu (geçiş olmadan en fazla 1 çıkış)
- **Bir çözüm sırası:** D → B → E → F → L → J → K → C → A → I → g
- **Not:** Hayalet komşu bloklarla sabitlenmiştir: sağındaki mavi blok ve üstündeki sarı blok Ice Door açılana kadar çıkamaz.

### L07 · Konum testi (a, b, c)

Üç versiyonda tahta, bloklar ve çıkışlar aynıdır. Yalnızca hangi bloğun hayalet olduğu değişir.

```
A A B B C C
D D E E F F
D D E E G G
# # X X # #
H H I I J J
K K I I L L
M M N N Z Z
```

- **Bloklar:** A kırmızı, B yeşil, C mavi, D kırmızı, E yeşil, F mavi, G mavi, X kırmızı, H yeşil, I mor, J sarı, K yeşil, L sarı, M yeşil, N mor, Z mavi
- **Çıkışlar:** üst kenar 0–1, kırmızı; üst kenar 4–5, mavi; alt kenar 0–1, yeşil; alt kenar 2–3, mor; alt kenar 4–5, sarı; sağ kenar 6, mavi, Ice Door 6
- **Süre:** 120 saniye, üç versiyonda aynı
- **Düzen:** X, iki bölmeyi bağlayan koridoru dolduran kırmızı bloktur ve çıkışı üst bölmededir. Z, sarı çıkışın önünde duran mavi bloktur ve kendi çıkışı altı bloktan sonra açılır. Yeşil B ve E blokları üst bölmeden alt bölmeye geçmek zorundadır.
- **Versiyon a, hayalet koridorda (X):** çözülebilir, açılışta 4 blok çıkabiliyor, çözümde 0 yer değiştirme hamlesi gerekiyor. Bir çözüm sırası: A → C → D → F → G → M → K → H → N → I → E → B → X → Z → J → L
- **Versiyon b, hayalet köşede (Z):** çözülebilir, açılışta 5 blok çıkabiliyor, çözümde 1 yer değiştirme hamlesi gerekiyor. Bir çözüm sırası: A → C → D → F → G → L → J → M → K → H → N → I → Z → X → B → E
- **Versiyon c, hayalet yok:** çözülebilir, açılışta 4 blok çıkabiliyor, çözümde 1 yer değiştirme hamlesi gerekiyor. Bir çözüm sırası: A → C → D → F → G → M → K → H → N → I → Z → J → L → X → B → E

### L08 · Hard

Borçlu sayaç: sol üstteki mor kapının sayacı 10, ama sol bölmede yalnızca dört blok var. Kapı ancak sağ bölme boşalıp soldaki bloklar hayaletten geçerek çıkınca açılır.

```
C C # D D D
C C # E E F
A A # H H F
A A # I I F
B B g G G J
B B g G G J
c # g # K K
```

- **Bloklar:** C mor, D kırmızı, E kırmızı, F sarı, A kırmızı, H sarı, I yeşil, B mavi, g mor (hayalet), G mavi, J mavi, c sarı, K yeşil
- **Çıkışlar:** üst kenar 3–5, kırmızı; sağ kenar 1–3, sarı; sağ kenar 4–5, mavi; alt kenar 4–5, yeşil; sol kenar 0–1, mor, Ice Door 10; alt kenar 2, mor, Ice Door 12
- **Süre:** 105 saniye
- **Kontrol:** çözülebilir, açılışta 4 blok çıkabiliyor, hayalet geçişi zorunlu (geçiş olmadan en fazla 8 çıkış)
- **Bir çözüm sırası:** D → E → F → H → J → G → B → c → K → I → C → A → g
- **Not:** Hayalet duvarlarla sabitlenmiştir. Geçiş olmadan en fazla sekiz blok çıkabilir, mor kapı ise on ister.

### L09 · Nefes ve tanıtım

Nefes ve Shutter tanıtımı: iki blok çıkınca örtü kalkar ve altındaki iki blok görünür.

```
A A . . .
. . . B B
. . . . .
. C C d .
. C C d .
. . . . .
```

- **Bloklar:** A kırmızı, B mavi, C yeşil, d sarı
- **Çıkışlar:** üst kenar 0–1, kırmızı; sağ kenar 1, mavi; alt kenar 1–2, yeşil; alt kenar 3, sarı
- **Shutter:** sütun 1–3, satır 3–4, sayaç 2
- **Süre:** 60 saniye
- **Kontrol:** çözülebilir, açılışta 2 blok çıkabiliyor
- **Bir çözüm sırası:** A → B → C → d

### L10 · Normal

Örtünün altındaki geçit: iki bölme ayrı oynanır. Dört blok çıkınca örtü kalkar, altından hayalet çıkar ve bölmeleri bağlar.

```
A A # D D
B B # D D
B B # E E
C C g F F
C C g G G
# # g # #
```

- **Bloklar:** A kırmızı, D sarı, B mavi, E kırmızı, C yeşil, g mor (hayalet), F mavi, G mavi
- **Çıkışlar:** üst kenar 0–1, kırmızı; sol kenar 3–4, yeşil; üst kenar 3–4, sarı; sağ kenar 3–4, mavi; alt kenar 2, mor, Ice Door 7
- **Shutter:** sütun 2–2, satır 3–5, sayaç 4
- **Süre:** 75 saniye
- **Kontrol:** çözülebilir, açılışta 5 blok çıkabiliyor, hayalet geçişi zorunlu (geçiş olmadan en fazla 5 çıkış)
- **Bir çözüm sırası:** A → D → C → F → G → B → E → g
- **Not:** Örtü kalkana kadar geçit kapalıdır. Hayalet duvarlarla sabitlenmiştir.
