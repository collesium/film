---
name: ricks-tarzi-animasyonlu-short
description: Ricks Clips tarzında, 2D karakterlerin renkli bir 3D dünyada dolaştığı, tek tuhaf cümleyle açılan 40-78 saniyelik dikey animasyonlu short'u Claude Code ile baştan sona üretir. Referansı ölçer, kural listesi çıkarır, kaynaklı hikâye ve senaryo yazar, ses kaydına bağlı tek bir plan dosyası kurar, render öncesi kontrolleri koşar, Remotion + three.js ile filmi üretir ve her turda referansın ortancalarına karşı ölçer. Tetikleyiciler - "Ricks Clips tarzı video", "animasyonlu short yap", "2D karakter 3D dünya", "tarih short'u animasyon", "Ricks Clips style animated short", "make an animated history short with Claude".
---

# Ricks Clips tarzı animasyonlu short

Bu skill, Ricks Clips formatında bir dikey animasyonlu short'u **ölçerek** üretir. Temel ilke: bir referansın neye
benzediğini değil, nasıl çalıştığını kopyala. Gözle "benziyor" demek yetmez; her tur aynı araçla ölçülür ve referansın
ortancalarıyla karşılaştırılır.

Ayrıntılı sayılar ve kurallar:
- `references/kurallar.md`: 20 Ricks short'unun ölçülmüş görüntü ve senaryo kuralları, hedef ortancalar.
- `references/kontroller.md`: plan dosyasına render'dan önce koşulacak kontroller (kapılar).
- `references/tuzaklar.md`: önceki üretimde turlara mal olan hatalar ve çözümleri.
- `scripts/olcum.py`: bir videonun kesme, parlaklık, gölge, doygunluk, detay ve kamera hareketini ölçen araç.

## Değişmez kurallar

1. **Sadece format alınır.** 2D karakter + 3D dünya, tek cümlelik açılış, az kesme, tek kelimelik altyazı. Ricks
   Clips'in (ya da başka bir kanalın) karakterleri, hikâyeleri, sahneleri ve görüntüleri kopyalanmaz, filmde
   kullanılmaz. Karakterleri kullanıcının kültürüne göre sıfırdan tasarla.
2. **Referans videolar sadece ölçüm için indirilir** ve indirmeden önce kullanıcıdan izin alınır (ne, nereden, kaç MB).
3. **Gerçekler kaynaklıdır.** Her bilgi için en az bir kaynak. Doğrulanamayan ayrıntı köşeli parantezle işaretlenir ve
   ya çıkarılır ya da "anlatılanlara göre" denir. Uydurma diyaloglar "canlandırma" olarak ayrıca listelenir.
4. **Her adımın sonunda kullanıcıya göster ve onay bekle.** Uzun render'lardan önce süreyi söyle.
5. **Kontrollerin hepsi geçmeden render yok.** Bulunan her yeni hata önce bir kontrole dönüşür, sonra düzeltilir.
6. **Tek kareye göre değil, ortancaya göre ayar.** Renk ve ışık, referansın tek bir karesine göre ayarlanmaz.

## Süreç

### 1. Referansı ölç
- Kullanıcının onayıyla kanalın en yeni ~20 short'unu indir (yt-dlp). Bilgilerini (başlık, izlenme, tarih) kaydet.
- Her video için `scripts/olcum.py` çalıştır (numpy gerekiyor, `python3 -m venv` ile kur).
- Kesmeleri ffmpeg sahne tespitiyle de say (`select='gt(scene,0.35)'`).
- Konuşmayı kelime kelime yazıya dök (Whisper large-v3 ya da whisper.cpp, kelime zamanlarıyla).
- 3 saniyede bir kare alıp kontakt baskı yap ve bak.
- Sonuç: kendi kural listen. `references/kurallar.md` ile karşılaştır; fark varsa yeni ölçüm kazanır.

### 2. Hikâye adayları
- Kullanıcının konusundan / ülkesinin tarihinden **3 aday** çıkar. Her adayda:
  - açılış cümlesi (birinin tuhaf görünen bir eylemi, ~14 kelime, somut sayı ya da nesne),
  - "Bakın," cümlesi (yer, yıl, kim),
  - son cümle (tuhaflığın nedenini açar),
  - kaynaklar, güçlü yanı, riski,
  - referansta aynı mekanikle tutmuş bir örnek (ör. "mekân insanı sakinleştiriyor", "sistemin tuhaf mantığı").
- Kaynakları zayıf ya da çelişkili olan adayı açıkça işaretle.

### 3. Senaryo
- 55-60 saniye. İngilizcede ~230 kelime; Türkçede aynı tempoyla ~130-140 kelime.
- İskelet: 0:00 tuhaf eylem → ~0:09 "Bakın," → şimdiki zamanda tırmanış → kısa bir diyalog → son cümlede dönüş.
- Giriş yok, selam yok, çağrı yok ("takip et, yorum yaz" yok). Video dönüş cümlesinde biter.
- Senaryonun altına iki liste yaz: **doğrulananlar** (kaynaklarıyla) ve **canlandırılanlar**.
- Ses kaydı notu ver: sessiz oda, telefon yeterli; kayda başladıktan bir saniye sonra ilk cümleye gir; hızlı,
  merak ettirerek, satır sonlarında durmadan; sayıların okunuşları.

### 4. Ses
- Kayıt gelince Whisper ile kelime zamanlarını çıkar. Kayıt yoksa zamanları hecelerden tahmin et
  (Türkçede saniyede ~6,9 hece, virgülden sonra ~0,12 sn, noktadan sonra ~0,32 sn nefes) ve kayıt gelince değiştir.

### 5. Plan dosyası (tek dosya, kelimelere bağlı)
Bütün film tek bir veri dosyasında durur (örnek: `film/plan.ts`). Hem Remotion hem kontrol script'i okur.
- `SCRIPT` ve `WORDS` (kelime dizisi), `wi(kelime, kaçıncı)` yardımcısı.
- `TIMES`: kelime başına başlangıç-bitiş; kayıt varsa Whisper'dan, yoksa tahmin.
- `STATIONS`: kameranın durduğu yerler (konum, bakış, dikey açı 60-80°), her durakta görünen yüzler ve eşyalar.
- `CAMERA`: `{ at: wi('havuz'), to: 'C3', move: 'yaklaş' }` gibi olaylar; hareket, kelimeden önce biter.
- `LIGHTS`: ışık değişimleri (hikâye dönünce ışık da döner).
- `FACES`: her cümlede karakter başına tek duygu; büyük yüz ifadesi sadece zirvede, bir kez.
- `NAMED`: senaryoda adı geçen her şey ve ekranda göründüğü durak (ör. "havuz" → havuz kadrajda).
- Kesme sadece gerçek bir zaman ya da mekân atlamasında (60 saniyede en fazla 2).

### 6. Kontroller
`references/kontroller.md` içindeki kapıları bir script olarak yaz (ör. `node tools/check_plan.ts`) ve plana koş.
Bir kapı kalırsa planı düzelt; render'a geçme. Okunabilir bir plan tablosu da üret (sn, durak, kamera, görüntü,
o sırada söylenen) ve kullanıcıya göster.

### 7. Dünya, karakterler, görünüm
Teknik yığın (sürümleri birebir sabitle):
`remotion` 4.x, `three@0.181.2`, `@react-three/fiber@9.4.0`, `@remotion/three` (remotion ile aynı sürüm),
`@react-three/postprocessing@3.0.4`, `postprocessing@6.38.0`, `@types/three@0.181.0`. Kurmadan önce kullanıcıya sor.
- **Dünya kodla kurulur:** her mekân bir bileşen (salon, kemerler, kubbe, havuz, odalar, dış mekân). Eşyalar
  (yatak, çalgı, kandil, tabela) basit geometrilerden. Kare başına detay referansın kenar yoğunluğuna (~0,03)
  ulaşana kadar artırılır.
- **Karakterler kendi tasarımın:** her karede bir pozdan canvas'a yeniden çizilir (baş eğimi, gözler, kaşlar, ağız,
  eklemli kollar), 3D dünyada kameraya dönük kart olarak durur, kendi ışıklıdır (sahne ışığı yüz rengini
  değiştirmesin). Konuşurken ağız hecelere göre açılır-kapanır. Poza oturunca donar: nefes, zıplama ve konuşurken göz
  kırpma yok.
- **Kamera:** geniş açı (dikey ~70-75°), karaktere yakın; karakter kadrajın %50-70'i. Kamera gider, iner, durur;
  önemli kelime kamera dururken söylenir. Duruşlarda kayma yok. Tepe hız ~140 px/kareyi geçmez.
- **Işık:** aydınlık gün ışığı, alçak güneş, uzun gölgeler, gölgelerde mavi-mor, hafif pus. Hikâye döndüğünde ışık
  değişir (ör. gece).
- **Görünüm geçişleri (render sonrası):** dünyaya ince, koyu renkli kontur (karakter kartları işaretlenir, kontur
  yüzlerden geçmez; karakterde kalın kontur); derinlikten lens bulanıklığı sadece yakın planlarda, odak gözlerde;
  bloom sadece parlak lambalarda; renk ayarında sıcak ışık + mor-mavi gölge, yumuşak omuz, cilt tonu korunur.
- **Altyazı:** her seferinde tek kelime, beyaz, kalın, siyah konturlu, ortalı, kadraj yüksekliğinin ~%70'inde.
  Seçtiğin fontun dilin bütün harflerini (Türkçede ğ, ş, ı, İ) içerdiğini kontrol et.
- Dikey kadraj dar: büyük bir yapıyı bütün görmek için kamerayı yeterince geri koy (bir kemer için ~6 m).

### 8. Storyboard, sonra film
- Önce her durağın bir karesiyle storyboard (tek görselde kontakt baskı). Kullanıcı onaylamadan tam film yok.
- Tam filmi render et (önce sessiz olabilir). Render ederken eşzamanlılığı makinenin belleğine göre sınırla.
- Remotion'da `--gl=angle` ile render et; `public` klasöründe symlink yerine hard link kullan.

### 9. Ölç ve düzelt (döngü)
- Filmi `scripts/olcum.py` ile ölç; değerleri referansın ortancalarıyla yan yana tablo yap.
- En büyük üç farkı söyle, nedenini bul, düzelt. Her düzeltmeden sonra o hatayı yakalayan kontrolü ekle.
- Hedef aralıklar (`references/kurallar.md`): Y ortalama ~112 (96-137), gölge Y %10 ~60 (45-79), doygunluk ~28,
  kenar yoğunluğu ~0,03, kesme 10 sn'de ≤ 0,4.
- Gerçekçi beklenti: gerçek zamanlı three.js ile referansın birebir aynısı zor; hedef, sayıların aralık içinde ve
  filmin okunur, aydınlık, detaylı olması.

## Teslim
- Final video (1080x1920, 30 fps), plan tablosu, kontrol raporu (geçen / kalan kapılar), son ölçüm tablosu,
  senaryonun doğrulananlar ve canlandırılanlar listesi.
