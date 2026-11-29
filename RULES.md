# RULES.md: oyun kuralları

Kural motoru yalnızca bu dosyaya göre yazılır. Tüm maddeler proje sahibi tarafından onaylanmıştır. Burada yazmayan ya da belirsiz kalan bir durumla karşılaşırsan varsayma, proje sahibine sor.

## 1. Tahta

- Tahta hücrelerden oluşan bir ızgaradır.
- Tahtalar varsayılan olarak tam doludur. Boş hücre yalnızca tanıtım ve nefes level'larında ve bölmeleri birbirine bağlayan koridorlarda bulunur.
- Tahta dikdörtgen olmak zorunda değildir. Duvarlarla düzensiz şekiller ve koridorla bağlanan bölmeler kurulabilir.
- Prototipte genişlik 5–6 hücre, yükseklik 6–9 hücre.

## 2. Bloklar

- Bloklar bir ya da birden çok hücreden oluşur. Döndürülemezler.
- Prototipteki temel şekiller: 1x1, 1x2, 2x1, 1x3, 3x1, 2x2 ve L. Bunların dışında, hücreleri kenardan bitişik olan her şekil (büyük L, 2x3, 2x4 gibi) de kullanılabilir (netleştirme 12).
- Beş renk kullanılır ve renkler birbirinden kolay ayrılır. Birbirine yakın iki ton (örneğin iki ayrı mavi) kullanılmaz.

## 3. Hareket

- Oyuncu bloğa dokunup sürükler. Blok parmağı iki eksende de izler ve tek sürüklemede köşe dönebilir.
- Blok yalnızca boş hücrelerden geçebilir. Başka blokların ve duvarların içinden geçemez.
- Parmak bırakılınca blok en yakın geçerli hücreye oturur.
- Aynı anda yalnızca bir blok sürüklenebilir. İkinci parmak yok sayılır.
- Bir hamle, parmağın basılıp bırakılması arasındaki sürüklemedir.

## 4. Çıkışlar

- Çıkışlar tahtanın kenarındadır, renklidir ve bir ya da birkaç hücre uzunluğundadır.
- Blok yalnızca kendi rengindeki çıkıştan çıkar.
- Bloğun çıkışa bakan kenarı çıkıştan uzunsa blok çıkamaz.
- Çıkmak için oyuncunun bloğu çıkışa doğru, dışarı itmesi gerekir. Blok çıkışa değmekle kendiliğinden çıkmaz.
- Çıkış başladıysa tamamlanır: bloğun tamamı çıkar.
- Blok, ancak çıkışa bakan kenarının tamamı çıkışın hizasındaysa çıkmaya başlar.

## 5. Kazanma ve kaybetme

- Tüm bloklar çıkınca level kazanılır.
- Tek kaybetme nedeni sürenin bitmesidir.
- Her tahta çözülebilir kurulur. Sayaçlı Ghost (§13), Flip Door (§14) ve planlanan tek yönlü Arrow dışında yanlış sıra oyunu kilitlemez, yalnızca yolu uzatır; çözücü bunu her level için doğrular. Kilitleyen öğeli level'larda çözücü kilit payını ölçer (Normal 0, Hard en çok %30, Super Hard en çok %60); kilitlenen oyuncu yeniden başlatır, geri alma yoktur.

## 6. Süre ve ekran

- Süre ilk dokunuşla başlar. Oyuncu dokunmadan önce tahtayı istediği kadar inceleyebilir.
- Üstte ortada süre göstergesi ve bir yeniden başlat düğmesi vardır. Geri alma yoktur.
- Yeni bir engel ilk kez göründüğünde level'ın başında bir tanıtım ekranı açılır: arka plan kararır, engelin adı, engelin resmi, tek cümlelik kural ve bir kapatma düğmesi gösterilir. Süre bu ekranda işlemez.
- Süre biterken çıkış yapmakta olan blok sayılır.
- Süre ayarı için başlangıç noktası: blok başına 4–10 saniye.
- Arayüz dili Türkçedir.

## 7. Ice Door

- Üzerinde sayı olan kapalı bir çıkıştır. Tahtadan toplam N blok çıkınca açılır ve altındaki renkli çıkış görünür.
- Sayaç tahtanın neresinden olursa olsun tüm çıkışları sayar.
- Üzerindeki sayı her çıkışta bir azalır.
- Tanıtım cümlesi: "Üzerindeki sayı kadar blok çıkınca Ice Door açılır."

## 8. Shutter

- Üzerinde sayı olan bir örtü, tahtanın bir bölgesini kapatır. Toplam N çıkıştan sonra kalkar ve altındaki bloklar görünür.
- Örtü kalktığı anda altındaki bloklar oynatılabilir.
- Örtü kalkana kadar altındaki bloklar görünmez ve hareket etmez. Diğer bloklar örtülü hücrelere giremez.
- Üzerindeki sayı Ice Door gibi her çıkışta bir azalır.
- Tanıtım cümlesi: "Üzerindeki sayı kadar blok çıkınca örtü kalkar."

## 9. Ghost Block

- Ghost yarı saydam bir bloktur. Diğer bloklar onun kapladığı hücrelerden, hücreler boşmuş gibi geçer.
- Bir blok ghost'un içinde duramaz. Ya öbür tarafa geçer ya da ghost'tan önce durur.
- Ghost'un kendisi normal bir blok gibi hareket eder ve kendi rengindeki çıkıştan çıkar.
- İki ghost birbirinin içinden geçebilir.
- Bir tahtada en fazla iki ghost bulunur.
- Ghost, Ice Door ve Shutter sayaçları için bir çıkış sayılır.
- Ghost bir Shutter'ın altında gizlenebilir.
- Geçiş tek yönlüdür: başkaları ghost'tan geçer, ghost normal blokların ve duvarların içinden geçemez.
- Bir blok ghost'un içinden geçerek doğrudan çıkışa ulaşabilir ve çıkabilir.
- Geçiş için ghost'un öbür tarafında bloğun tamamına yetecek boş yer ya da uygun bir çıkış olmalıdır. Yoksa blok ghost'un üstünde bırakılamaz.
- Blok, ghost hücrelerinin üstündeyken de köşe dönebilir.
- Parmak blok ghost'un üstündeyken bırakılırsa blok en yakın geçerli konuma oturur. Eşitlikte sürüklemenin başladığı tarafa döner.
- Ghost'un kendi çıkışı Ice Door olabilir.
- Tanıtım cümlesi: "Bloklar hayaletin içinden geçer. Hayalet kendi çıkışından çıkar."

## 10. Görsel kimlik

- Görseller sade ve özgündür: düz renkli bloklar, sade çıkışlar, sade sayaçlar.
- Block Out'un logosu, blok dokusu, desenleri, yazı tipi ve ekran düzeni taklit edilmez. Alınan şey kurallar ve tanıtım ekranının biçimidir, görseller değil.

## 11. Bu prototipte olmayacaklar

Booster, can sistemi, mağaza, reklam, ses, diğer Block Out engelleri (Gem, Layer, Generator, Lift, Star, Connected, Hay). Tasarım dokümanında planlanan engeller (Arrow Block, Lock & Key, Sabit blok; yedek Bomb) motora girdikçe bu dosyaya kendi bölümleriyle eklenir; eklenene kadar motorda yoktur.

## 12. Netleştirmeler

Aşağıdaki maddeler 1. aşama başında sorulmuş ve proje sahibi tarafından onaylanmıştır. Kural motoru bunlara da göre yazılır.

### Tahta ve bloklar

- Duvar hücre bazlıdır. Her hücre ya zemindir ya duvardır.
- Çıkış, zeminin duvara ya da tahta dışına baktığı her kenara konabilir; iç duvarlar dahil.
- L bloğu 3 hücredir (2x2 eksi bir köşe). Tasarımcı dört yönde de yerleştirebilir, oyun içinde dönmez.
- Blok şekli serbesttir: hücreleri kenardan bitişik olduğu sürece her boyut ve biçim olabilir. Temel liste yalnızca öneri. (2. aşamada, Block Out referans level'ı için eklendi.)
- Renk adları: red, blue, green, yellow, purple.

### Hareket

- Sürükleme süreklidir. Blok boş hücrelerin oluşturduğu alanda fiziksel bir cisim gibi kayar, hücreler arasında kalabilir, bırakılınca en yakın geçerli hücreye oturur.
- Süreyi bir bloğa dokunmak başlatır. Boş alana dokunmak süreyi başlatmaz.
- Bir sürükleme ancak blok farklı bir hücrede biterse hamle sayılır.

### Çıkışlar

- Blok yarım hücre dışarı taşınca çıkış başlar, o sürükleme biter ve çıkış animasyonla tamamlanır. Yarım hücreden önce geri çekilirse çıkış olmaz.
- L gibi düz olmayan bloklarda "çıkışa bakan kenar", bloğun o yöndeki izdüşümünün tamamıdır. İzdüşümün tamamı çıkışın hizasında olmalıdır.
- 1 hücre genişliğindeki blok 2 hücrelik çıkışın her konumundan çıkabilir. Aynı renkte birden fazla çıkış olabilir.
- Ice Door kapalıyken altındaki çıkışın rengi görünmez, yalnızca sayı görünür.
- Flip Door kapalıyken de rengi görünmez; açıkken normal çıkış gibi davranır.

### Süre ve yeniden başlatma

- Süre biterken çıkış yapmakta olan blok son bloksa level kazanılır.
- Süre bittiğinde sürüklenmekte olan blok en yakın geçerli hücreye oturur ve kaybetme ekranı açılır.
- Süre başladıktan sonra yeniden başlatmak denemeyi `restart` sonucuyla kapatır ve deneme numarası artar. Süre başlamadan yeniden başlatmak hiçbir şey kaydetmez.

### Ghost (2. aşama)

- Duruş konumunda blok ghost ile hiçbir hücrede çakışamaz. Kısmi çakışma da yasaktır.
- Blok ghost hücrelerinin üstündeyken kenara ulaşırsa çıkış oradan başlayabilir.
- İki ghost birbirinin içinden geçer ama üst üste duramaz.
- `ghostPasses`, hamlenin ghost'un öbür tarafında bitmesini sayar.

### Shutter (2. aşama)

- Shutter bölgesi dikdörtgendir. Altındaki bloklar bölgenin tamamen içindedir. Bölgede boş hücre olabilir.

### Çözücü (2. aşama)

- Çözücü önce yalnızca başlangıç durumundan çözüm arar. Çıkmaz taraması ayrı bir seçenek olarak sonra eklenir.

## 13. Sayaçlı Ghost

- Ghost'un üzerinde bir sayı olabilir. Tahtadan her blok çıktığında sayı bir azalır; Ice Door ve Shutter gibi tahtanın neresinden olursa olsun tüm çıkışlar sayılır.
- Sayı sıfır olunca ghost katılaşır: artık normal bir bloktur, içinden geçilmez, hücreleri doludur. Kendi rengindeki çıkıştan yine çıkar ve çıkışı sayılır.
- Katılaşma geri dönmez.
- Katılaşma anında hiçbir blok ghost'un içinde olamaz (bloklar ghost içinde duramaz, çıkış sürüklemeyi bitirir). Sürükleme sırasında katılaşırsa sürüklenen blok en yakın geçerli konuma oturur.
- Sayaçsız ghost §9'daki gibidir. "En fazla iki ghost" sınırı sayaçlı ghost için de geçerlidir. Sayaç diğer blok sayısından büyükse ghost hiç katılaşmaz; araç bunu uyarı olarak söyler.
- Sheet hücre kodu: `g1*3` (yıldızdan sonra sayı; bloğun her hücresinde aynı).
- Tanıtım cümlesi: "Sayı sıfırlanınca hayalet katılaşır."

## 14. Flip Door

- Flip Door bir çıkıştır. Oyun başında kapalıdır. Tahtadan her blok çıktığında durumu değişir: açıksa kapanır, kapalıysa açılır. Ice Door ve Shutter gibi tahtanın neresinden olursa olsun tüm çıkışlar sayılır.
- Yani çıkmış blok sayısı tek iken açık, çift iken kapalıdır. Ayrı durum tutulmaz; açıklık çıkmış blok sayısının fonksiyonudur.
- Kapalıyken altındaki renk görünmez; açıkken normal çıkış gibi davranır. Kapı yeniden kapanabildiği için oyunu kilitleyebilir: kalan son bloğun tek çıkışı Flip Door ise ve kapı kapalıysa oyuncu yeniden başlatır. §5'teki kilit payı bantları buna da uygulanır.
- Bir çıkış aynı anda hem Flip Door hem Ice Door olamaz.
- Sheet hücre kodu: renk harfinden sonra `~` (`r~`; iç duvarda `#r~>`).
- Tanıtım cümlesi: "Her çıkışta kapı açılır ya da kapanır."
