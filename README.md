# Tatil Rota Planlayıcı (Travel Assistant)

Ücretsiz, API anahtarı gerektirmeyen mobil öncelikli seyahat rota planlayıcı PWA.

- **Harita**: Leaflet + OpenStreetMap (tek kiremit katmanı)
- **Yer arama**: Nominatim (anahtar gerekmez; Enter/Ara ile tetiklenir)
- **Rota**: Numaralı duraklar + büyük daire yayları (antimeridian güvenli)
- **En kısa sıra**: ≤8 durakta tüm permütasyonlar, daha fazlasında en yakın komşu
- **Kayıt**: localStorage'da çoklu gezi (JSON içe/dışa aktarma dahil)
- **Kurulum**: Telefon ana ekranına eklenebilir (PWA)

## Geliştirme

```bash
npm install
npm run dev        # geliştirme sunucusu
npm run build      # tsc -b + derleme (dist/)
npm run lint       # oxlint
node scripts/test-great-circle.mjs   # büyük daire testleri
```

## Yayın (GitHub Pages)

Yayın **yalnızca GitHub Actions** ile yapılır; `gh-pages` paketi kullanılmaz.

1. Repoyu GitHub'a gönderin (dal: `main`).
2. Repoda **Settings → Pages → Source: GitHub Actions** seçin.
3. `.github/workflows/deploy.yml` her push'ta otomatik derleyip yayınlar.

> **Önemli — base yolu:** `vite.config.ts` içindeki `base` (`/travel-assistant/`)
> ve manifest'teki `start_url`/`scope` **repo adıyla aynı** olmalıdır.
> Repoyu farklı bir adla kopyalarsanız üçünü de güncelleyin
> (manifest `vite.config.ts` içinde tanımlıdır, ayrı dosya yoktur).

Uygulama adresi: `https://<kullanıcı>.github.io/travel-assistant/`

## Nominatim kullanım ilkeleri

Uygulama [Nominatim kullanım politikasına](https://operations.osmfoundation.org/policies/nominatim/) uyar:

- Arama **yalnızca** Enter tuşu veya "Ara" düğmesi ile tetiklenir (otomatik tamamlama yok).
- İstekler arasında en az 1 saniye beklenir.
- Sonuç `limit=5` ile sınırlandırılır, `accept-language=tr` gönderilir.
- Sonuçlar uygulama içinde (localStorage, en fazla 200 kayıt) önbelleklenir; **servis çalışanı Nominatim yanıtlarını önbelleklemez**.
- Kullanıcı-Agent başlığı tarayıcı tarafından atanır; `no-referrer` politikası kullanılmaz (Referer başlığı gider).

## Veri ve gizlilik

- Tüm gezi verileri yalnızca cihazda (localStorage) tutulur; sunucu yoktur.
- Arama sorguları Nominatim'e iletilir (coğrafi kodlama için zorunlu).
- JSON dışa/içe aktarma kullanıcı tarafından başlatılır.

## Proje yapısı

```
src/
  components/   TripList, TripEditor, StopList, LocationSearch, MapView
  hooks/        useTrips (localStorage), useNominatim (arama + önbellek)
  utils/        geocode, optimizer, greatCircle, distance, storage, id
  types/        trip.ts
scripts/        test-great-circle.mjs (Node testleri)
.github/        workflows/deploy.yml (Pages yayını)
```
