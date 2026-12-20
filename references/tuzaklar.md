# Tuzaklar: önceki üretimde turlara mal olan hatalar

## Kurgu ve kamera
1. **Çok kesme.** 10 çekimlik ilk plan referanstan 13 kat fazla kesiyordu. Mekân başına tek akan çekim; kesme sadece
   gerçek zaman ya da mekân atlamasında.
2. **Sürekli kayan kamera.** "Her bekleyişte kamera hafifçe ilerlesin" kuralı ölçümle yanlış çıktı. Kamera gider,
   iner, durur; önemli kelime dururken söylenir.
3. **Dar dikey kadraj.** 9:16'da büyük bir yapıyı (ör. bir kemer) bütün görmek için kamera ~6 m geride durmalı.

## Işık ve renk
4. **Tek kareye göre renk.** Bir referansın gece iç mekân karelerine göre ayarlanan film baştan sona karanlık çıktı
   (Y 67-79, gölge 19-26). Ayarı 20 filmin ortancasına göre yap: Ricks iç mekânları da aydınlık.
5. **Sahneden sahneye renk değiştiren yüzler.** Karakter kartları sahne ışığının %16'sını alınca güneşte iki kat
   parlak ve turuncu oldu. Kartları kendi ışıklı yap (sahne ışığı 0) ve renk ayarında cilt tonundaki doygunluk
   artışını geri tut.
6. **Neon gibi kemerler.** Sert kırpma + bloom eşiği 1,0. Renk ayarına yumuşak bir omuz (knee ~0,72) ekle, bloom
   eşiğini ~1,45'e çıkar, lambaların kendi ışığını ~5'e yükselt ki yine parlasınlar.
7. **Gri levha gibi ışık huzmesi.** Tek prizma yerine eksene doğru küçülen beş iç içe prizma; kenardan bakınca solan,
   boyunca azalan bir shader.
8. **Gri görünen kubbe.** Kubbenin içi ışık almayınca gri bir leke gibi durdu. İç yüzeye hafif kendi ışığını ver.

## three.js
9. **Siyah pikseller.** `THREE.AdditiveBlending` alfa kanalını da topluyor; üst üste parlamalar half-float tamponda
   alfayı 1'in çok üstüne çıkardı ve kontur kenarlarında pikseller siyaha döndü. Bütün parlamalarda alfaya dokunmayan
   özel karışım (CustomBlending) kullan.
10. **Kontur yüzleri kesiyor.** Ekran-uzayı dünya konturu karakterlerin üstünden geçti. Normal + derinlik ön
    geçişinde karakter kartlarını işaretle (ör. rgb = 0) ki kontur onlara dokunmasın.
11. **Hazır lens bulanıklığı konuyu bulandırdı.** Kendi "gather" lens bulanıklığını derinlikten hesapla
    (CoC = c * |1 - zOdak / z|), yakın alan konunun üstüne taşmasın; sadece yakın ve orta planlarda, odak gözlerde.
12. **GLSL smoothstep** edge0 > edge1 iken tanımsız; sırayı çevirip 1 - smoothstep kullan.

## Sahneleme
13. **Kapıyı tıkayan eşyalar.** Kemer ortalarına eşya koyma (bitkiler kapılarda durdu).
14. **Havuzun içindeki karakterler.** Karakterleri havuz kenarının (yarıçap + gövde) dışında tut; kontrol B01 bunu
    yakalar.
15. **İç içe çerçeve.** Bir çerçeve bileşeninin içindeki parça kendini aynı çerçeveye tekrar sarmasın (odalar
    kayboldu).

## Araçlar
16. **Ölçüm aracının körlüğü.** Kamera hareketi ölçümü yüze itmeyi görmez; hızlı hareket sırasındaki çapraz geçişi
    kesme sayar. Sonuçları bu bilgiyle oku.
17. **Remotion public klasörü.** Symlink'ler render'da 404 veriyor; büyük dosyaları hard link ile koy.
18. **Font harfleri.** Altyazı fontunun dilin bütün harflerini içerdiğini kontrol et (Türkçede ğ, ş, ı, İ); eksikse
    harfler başka bir fonta düşer ve farklı görünür.
