# Render öncesi kontroller (kapılar)

Plan dosyasını okuyan bir script yaz ve her kapıyı GEÇTİ / KALDI / UYARI olarak raporla. KALDI varsa render yok.
G01 ve G02 her anahtar kelime için ayrı sayılır (önceki üretimde toplam 97 kapı).

| Kod | Kontrol | Eşik | Neden |
|---|---|---|---|
| S01 | Film süresi | 40-78 sn | Ricks 41-78, ortanca 63 |
| S02 | Anlatım ilk karede başlıyor | ≤ 0,1 sn | 20/20 short 0,0 sn'de başlıyor |
| S03 | Her kamera olayı var olan bir durağa gidiyor | hepsi | plan tutarlılığı |
| S04 | Kamera olayları kelime sırasında | hepsi | plan tutarlılığı |
| S05 | Hareketler üst üste binmiyor | 0 | plan tutarlılığı |
| K01 | Kesme sıklığı | ≤ 0,4 / 10 sn | Ricks ortanca 0,17, CB 0,4 |
| K02 | Ortanca çekim süresi | ≥ 10 sn | CB tipik 17,5 sn |
| C01 | Kameranın durduğu zaman | ≥ %55 | Ricks ~%61 neredeyse sabit |
| C02 | Her duruş en az | 0,5 sn (uyarı) | çok kısa duruş zıplama gibi görünür |
| C03 | Lens dikey açısı | 60-80° (uyarı) | CB 73°, geniş açı + yakın kamera |
| C04 | Kamera tepe hızı | ≤ 140 px/kare (≤ 200 uyarı) | Ricks ortanca tepe 68, en yüksek 165 |
| C05 | Kamera kandil, zincir gibi ince nesnelere girmiyor | ≥ 0,35 m | kameranın içinden geçmesi |
| C06 | Kamera duvara girmiyor | duvar perdesinden önce durur | kameranın duvarın arkasını görmesi |
| Y01 | İlk yüz | ≤ 1 sn | CB'nin başarısız filminde 14,5 sn |
| Y02 | Duruşlarda yüz oranı | ≥ %60 (uyarı) | izleyici yüze bağlanır |
| Y03 | Büyük yüz ifadesi | tam 1 kez, zirvede | abartı sadece zirvede |
| Y04 | Cümle başına karakter başına duygu | 1 | okunur oyunculuk |
| G01 | Adı geçen her şey söylendiği anda ekranda | her kelime | CB: 19 cümleden 6'sı ekrandaydı |
| G02 | Anahtar kelimede kamera durmuş | her kelime | kelime hareket sırasında söylenmez |
| B01 | Karakter bir eşyanın içinden geçmiyor | 0 çakışma | gövde masanın içinde hatası |
| I01 | Hikâye dönünce ışık değişiyor | ≥ 4 ışık durumu, dönüşte değişim | dönüşü görünür kılar |
| M01 | Metinde uzun tire yok | 0 | dil tercihi |
| M02 | Metinde çağrı yok ("takip et", "abone ol", "yorum yaz", "beğen") | 0 | Ricks 0/20 |

Render sonrası (film üzerinde, `scripts/olcum.py`):

| Kod | Kontrol | Hedef |
|---|---|---|
| L01 | Parlaklık (Y ortalama) | 96-137 (ortanca 112) |
| L02 | Gölge (Y %10) | 45-79 (ortanca 60) |
| L03 | Doygunluk | 15-43 (ortanca 28) |
| L04 | Kenar yoğunluğu | ≥ 0,02, hedef ~0,03 |
| L05 | Kesme / 10 sn | ≤ 0,4 |

Yeni bir hata bulunduğunda: önce onu yakalayan kapıyı bu tabloya ve script'e ekle, sonra düzelt.
