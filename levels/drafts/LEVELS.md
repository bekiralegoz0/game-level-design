# LEVELS.md: level brief'leri ve taslaklar

Bu dosya iki şey içerir: 16 level'ın brief planı ve ilk altı level'ın çizilmiş, doğrulanmış taslakları. Taslakların makine tarafından okunur hali `levels_draft.json` dosyasındadır.

## Claude Code için

- `levels_draft.json` içindeki level'ları projenin kendi level biçimine çevir ve Sheet'e ya da `levels.json` dosyasına ekle. Bu level'lar proje sahibinin onayıyla hazırlandı, yerleşimlerini değiştirme.
- Koordinatlar: `x` soldan, `y` üstten sıfırdan başlar. Bir çıkışın `start` değeri, sol ve sağ kenarda satır, üst ve alt kenarda sütun numarasıdır. `ice` sıfırsa çıkış açıktır, sıfırdan büyükse o kadar çıkıştan sonra açılan bir Ice Door'dur.
- Her level'ın `check` alanı bağımsız bir çözücünün sonucudur: çözülebilir mi, açılışta kaç blok çıkabiliyor, hayalet geçişi zorunlu mu. `npm run levels:check` sonucun bundan farklıysa dur ve farkı bildir. Fark, iki çözücüden birinin `RULES.md`'yi farklı yorumladığını gösterir.
- `predictedIndex` boş bırakıldı. Proje sahibi dolduracak. Boş değeri raporda "tahmin yok" olarak göster.

## Brief planı

| Level | Bölüm | Amaç | Hedef medyan deneme | Hedef ilk denemede geçme | Durum |
|---|---|---|---|---|---|
| L01 | Isınma | Sürükleme, köşe dönme ve çıkışa itme | 1 | %95 | Hazır |
| L02 | Isınma | Tam dolu tahtada sıra fikri | 1 | %90 | Hazır |
| L03 | Isınma | Ice Door tanıtımı, boşaltılmış tahta | 1 | %90 | Hazır |
| L04 | Isınma | Tam dolu tahtada iki Ice Door | 1 | %85 | Hazır |
| L05 | Tanıtım | Ghost: iki bölmeyi bağlayan tek geçit | 1 | %70 | Hazır |
| L06 | Normal | Tam dolu tahtada hayalet koridoru ve beş Ice Door | 2 | %60 | Hazır |
| L07 a/b/c | Konum testi | Aynı tahta: hayalet koridorda, köşede, hayaletsiz | Tahmini siz yazın | Tahmini siz yazın | Sırada |
| L08 | Hard | Hayalet tek geçit değil: yanlış sıra süreyi yer | 3 | %30 | Sırada |
| L09 | Nefes | Az blok, bol süre, açık çıkışlar | 1 | %90 | Sırada |
| L10 | Normal | İki hayalet: hangi geçit hangi çıkışa | 2 | %55 | Sırada |
| L11 | Normal | İki bölme, iki hayalet, çok Ice Door | 2 | %50 | Sırada |
| L12 | Super Hard | Çok bölmeli tahta, yüksek sayaçlar, iki hayalet | 5 | %15 | Sırada |
| L13 | Nefes ve tanıtım | Shutter, boşaltılmış tahta | 1 | %85 | Sırada |
| L14 | Normal | Shutter ve Ice Door birlikte | 2 | %55 | Sırada |
| L15 | Hard | Shutter altından çıkan hayalet | 4 | %25 | Sırada |
| L16 | Super Hard | Üç engel birlikte, final | 6 | %10 | Sırada |

Hedefler öneridir. Medyan deneme aralıkları case'teki teşhis panelinden alındı: Normal 1–2, Hard 3–4, Super Hard 5–6. Tanıtım level'ının %70 hedefi de case'teki lansman ölçüm planından.

## Tasarım kuralı: hayaleti sabitle

Hayalet de bir bloktur ve sürüklenebilir. Yanında boş yer açılırsa oyuncu onu kenara çekip yolu açar ve içinden hiç geçmeden level'ı bitirir. Geçişin gerçekten gerekli olması için hayaletin, geçiş yapılacağı sırada hareket edememesi gerekir. İki yöntem var:

- **Duvarla sabitleme:** Hayalet iki bölme arasındaki geçide oturur ve çevresi duvardır (L05).
- **Komşuyla sabitleme:** Hayaletin yanındaki bloklar, çıkışları Ice Door olduğu için yerinden kalkamaz (L06).

Her hayaletli level'da çözücü bunu sınar: hayalet katı blok sayıldığında level hâlâ çözülüyorsa geçiş zorunlu değildir.

## Taslaklar

Harfler blok kimliğidir. `g` hayalet, `#` duvar, `.` boş hücredir.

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
