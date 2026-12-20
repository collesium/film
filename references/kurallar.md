# Ricks Clips formatı: ölçülmüş kurallar (Kasım 2026)

Ölçülen: Ricks Clips'in en yeni 20 short'u (18 Ekim-15 Kasım 2026). Kanal 192 bin abone (17 Kasım). 20 short toplam
222,7 milyon izlenme, short başına ortanca 9,8 milyon. Yaklaşık her 1,5 günde bir yeni short.

Yöntem: ffmpeg sahne değişimi (eşik 0,35) ile kesmeler; saniyede 2 karede parlaklık, doygunluk ve renk tonu,
videonun dört çeyreğinde ayrı ayrı; Whisper large-v3 ile kelime kelime transkript; 3 saniyede bir kare ile kontakt
baskı. Ayrıca `scripts/olcum.py` ile ortancalar.

## Görüntü

1. **Süre:** 56-78 sn, ortanca 63 sn (bir short 41 sn).
2. **Kesme:** 20 short'un 12'sinde hiç sert kesme yok; 5'inde 1-2; sadece 3'ünde 6 ya da fazlası. Sahne geçişini
   kamera yapıyor: drone gibi alçalma, sürücü koltuğundan bakış, yüze doğru itme.
3. **2D karakter, 3D dünya:** karakterler sade, kalın konturlu çizimler; şapka, kıyafet ya da bıyıktan tanınıyor.
   Dünya gerçek 3D; karakterler dünyanın ışığını alıyor ve gölge düşürüyor.
4. **Sahnede tek baskın renk:** doygunluk orta-yüksek (15-56, çoğu 25-35).
5. **Işık:** sadece 5 short'ta son çeyrekte görüntü belirgin kararıyor; çoğunda ışık sabit ya da artıyor.
6. **Altyazı:** tek kelime, beyaz, kalın, siyah konturlu, ortalı, kadraj yüksekliğinin ~%70'inde.

## Senaryo

7. **Giriş yok:** 20/20 short'ta anlatım 0,0. saniyede başlıyor.
8. **İlk cümle:** 15 short birinin tuhaf görünen bir eylemiyle açılıyor ("Tren rayına her 12 metrede bir boşluk
   kesti."), 5'i bir paradoksla ("Boş bir yolun kenarına ağaç dikersen arabalar ona çarpar."). Ortanca 14 kelime
   (6-21); çoğunda somut bir sayı ya da nesne.
9. **"You see" / "Bakın,":** 15 short'ta var, ilk geçişi ortanca 9. saniyede; bağlamı açıyor.
10. **Hız:** saniyede ortalama 3,75 kelime (3,35-4,49), 60 saniyede ~230 kelime; boşluk neredeyse yok.
11. **Zaman:** ilk cümle geçmiş zaman, sonrası şimdiki zaman.
12. **Diyalog:** 5 short'ta tırnak içinde kısa, komik bir diyalog.
13. **Bitiş:** son cümle ilk cümledeki tuhaflığın nedenini açıyor ve video orada bitiyor. 0/20 short'ta çağrı var.

## Hedef ortancalar (`scripts/olcum.py` ile, 20 film)

| Ölçü | Ortanca | Aralık |
|---|---|---|
| Kesme / 10 sn | 0,17 | 12 filmde hiç yok |
| Parlaklık (Y ortalama) | 112 | 96-137 |
| Gölge (Y %10) | 60 | 45-79 |
| Doygunluk | 28 | 15-43 |
| Kenar yoğunluğu | 0,030 | 0,02-0,05 |
| Kamera neredeyse sabit (< 0,3 px/kare) | %61 | |
| Yavaş sürünme (1-3 px/kare) | %9 | |
| Net hareket (≥ 3 px/kare) | %21 | |

AI with CB'nin 24 Ricks filmi ölçümü: kesme 10 sn'de 0,4; tipik çekim 17,5 sn; kameranın hareket ettiği kareler
%67,5 (yüze itmeler dahil); dikey lens ~73°; karakter indiği pozda donuyor, zıplama yok, konuşurken göz kırpma yok.

Ölçüm notu: `olcum.py` yan kaymayı (pan, tilt, yörünge) ölçer, yüze doğru itmeyi (zoom, dolly) saymaz. Hızlı kamera
hareketi sırasındaki geçişi kesme sayabilir. Kenar yoğunluğu sadece aynı araçla ölçülen videolar arasında kıyaslanır.

## Gözle görülenler

- Kamera karaktere çok yakın ve geniş açılı; karakter kadrajın yarısından fazlası, arkasında dolu bir dünya.
- Dünya konturu ince (~1,5-2,5 px) ve koyu renkli, siyah değil; uzaktaki nesneler pusla soluyor. Kalın siyah kontur
  sadece karakterlerde.
- Her setin kendi saati var (öğle, gün batımı, sıcak iç mekân, gece mavisi); iç mekânlar da aydınlık.
- Kare başına onlarca eşya; ön planda eşya (fiş, kart, kupa); yakın planlarda arka plan bulanık.
