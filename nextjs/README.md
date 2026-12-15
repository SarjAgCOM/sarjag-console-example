# Şarjağ API Next.js Örneği — Türkiye Şarj İstasyonu API'si (Eşarj, ZES, Trugo, WAT, Astor)

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Şarjağ API](https://img.shields.io/badge/%C5%9Earja%C4%9F-API%20v1-2563eb)](https://console.sarjag.com)

**Türkiye'deki elektrikli araç (EV) şarj istasyonlarını tek bir API ile listeleyen, istasyon detayını ve
soketlerin anlık doluluk durumunu gösteren açık kaynak Next.js örnek uygulaması.**

Bu örnek, [Şarjağ](https://console.sarjag.com) şarj istasyonu API'sini bir **Next.js App Router** projesinde
güvenli ve token dostu şekilde nasıl kullanacağınızı adım adım gösterir. Eşarj, ZES, Trugo, WAT ve diğer
şarj ağlarının istasyonları **aynı JSON şemasıyla** gelir; her ağ için ayrı entegrasyon yazmanız gerekmez.

> 🇬🇧 **English:** An open-source Next.js (App Router, TypeScript) example for the Şarjağ EV charging API.
> List charging stations from Turkish networks (Eşarj, ZES, Trugo, WAT) with one unified schema, show station
> details and fetch live connector availability — while keeping your API key on the server.
> See [English summary](#english-summary).

Mobil uygulama mı geliştiriyorsunuz? Aynı API'nin [React Native (Expo) örneğine](../react-native) bakın.

---

## İçindekiler

- [Neler gösteriliyor?](#neler-gösteriliyor)
- [Hızlı başlangıç](#hızlı-başlangıç)
- [Nasıl çalışıyor?](#nasıl-çalışıyor)
- [En kısa kullanım (fetch / cURL)](#en-kısa-kullanım)
- [API uç noktaları](#api-uç-noktaları)
- [Hata kodları](#hata-kodları)
- [Proje yapısı](#proje-yapısı)
- [Sık sorulan sorular](#sık-sorulan-sorular)
- [English summary](#english-summary)

## Neler gösteriliyor?

- ⚡ **Şarj ağlarını listeleme** — Türkiye ve Avrupa markaları (`GET /providers?region=`, ücretsiz)
- 🩺 **Marka durumu** — hangi ağın şu an çalıştığı (`GET /status`, ücretsiz)
- 🌍 **Ülkeler** — Türkiye + istasyonu olan Avrupa ülkeleri (`GET /countries`, ücretsiz)
- 🗺️ **İstasyon kataloğu** — bir ağın tüm istasyonları; **şehir**, **AC / DC** ve Avrupa markalarında **ülke** filtresi, sayfalama
- 🔌 **İstasyon detayı** — adres, konum, soketler, soket standardı (CCS2, Type 2, CHAdeMO), güç (kW) ve kWh fiyatı
- 📷 **İstasyon görselleri** — fotoğraflar ve Street View konum görseli
- ☕ **Çevredeki noktalar** — istasyon yakınındaki kafe, market, WC ve otoparklar (`?nearby=`)
- 🟢 **Anlık soket durumu** — müsait / dolu / arızalı bilgisini canlı çekme
- 🚗 **Elektrikli araç kataloğu** — batarya, tüketim, menzil, AC/DC şarj gücü (`GET /vehicles`)
- 🧭 **Şarj rota planı** — rota üzerindeki duraklar, şarj süreleri ve maliyet (`POST /routes/plan`, Server Action ile)
- 🔐 **API anahtarını gizleme** — anahtar yalnızca sunucuda; tarayıcı kendi proxy uç noktanızı / Server Action'ı çağırır
- 💸 **Token tasarrufu** — Next.js veri önbelleği (`revalidate`) ile tekrar eden istekler ücretsiz
- 📊 **Kullanım takibi** — `X-Token-Cost`, `X-Token-Balance`, `X-RateLimit-*` header'ları

| Sayfa | Kullanılan uç nokta | Maliyet |
|---|---|---|
| `/` | `GET /me`, `GET /countries`, `GET /providers?region=`, `GET /status?region=` | ücretsiz |
| `/providers/[provider]` | `GET /providers/:provider/stations?city=&powerType=&country=` | token |
| `/providers/[provider]/stations/[stationId]` | `GET /providers/:provider/stations/:stationId` (`?nearby=` isteğe bağlı) | token |
| "Anlık durumu getir" butonu | `GET /providers/:provider/status?ids=…` (`/api/status` proxy'si ile) | istasyon başına token |
| `/vehicles` | `GET /vehicles/brands` (ücretsiz), `GET /vehicles?brand=&q=` | sayfa başına token |
| `/route-plan` | `GET /me/vehicles`, `POST /routes/plan` (Server Action ile) | token |

## Hızlı başlangıç

**Gereksinimler:** Node.js 20+ ve bir Şarjağ API anahtarı.

1. [Şarjağ Console](https://console.sarjag.com/register)'da ücretsiz hesap açın →
   **Projeler → Yeni proje** → **API anahtarları → Yeni anahtar**.
   Anahtar (`sk_live_…`) yalnızca bir kez gösterilir; kopyalayın.
2. Repoyu klonlayıp bağımlılıkları kurun:

   ```bash
   git clone https://github.com/SarjAgCOM/sarjag-console-example.git
   cd sarjag-console-example/nextjs
   npm install
   ```

3. Ortam değişkenlerini ayarlayın:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   SARJAG_API_KEY=sk_live_...
   SARJAG_API_URL=https://console.sarjag.com/api/v1
   # opsiyonel: istasyon detayında Street View görseli için
   GOOGLE_MAPS_API_KEY=
   ```

4. Geliştirme sunucusunu başlatın ve <http://localhost:3200> adresini açın:

   ```bash
   npm run dev
   ```

## Nasıl çalışıyor?

```
Tarayıcı ──► Next.js (Server Component / Route Handler) ──► Şarjağ API
                     ▲ SARJAG_API_KEY yalnızca burada
```

- **API anahtarı gizlidir.** Tüm istekler sunucuda [`lib/sarjag.ts`](lib/sarjag.ts) üzerinden yapılır.
  Anahtarı asla `NEXT_PUBLIC_` önekiyle tanımlamayın ve tarayıcı kodunda kullanmayın.
- **Tarayıcıdan veri gerekiyorsa** kendi uç noktanızı açın: [`app/api/status/route.ts`](app/api/status/route.ts)
  anahtarı ekleyip isteği API'ye iletir. Form gönderimleri için Server Action da kullanılabilir:
  [`app/route-plan/actions.ts`](app/route-plan/actions.ts) rota planını sunucuda ister.
  Gerçek bir uygulamada her ikisinde de kendi kullanıcı oturumunuzu kontrol edin.
- **Önbellek ile token tasarrufu.** İstasyon listesi 10 dk, istasyon detayı 2 dk, araç kataloğu ve marka listesi
  1 saat Next.js veri önbelleğinde tutulur. Önbellekten dönen istekler API'ye gitmez, token harcamaz.
  Anlık soket durumu ve rota planı önbelleğe alınmaz.

## En kısa kullanım

```ts
const res = await fetch("https://console.sarjag.com/api/v1/providers/zes/stations?city=İstanbul", {
  headers: { Authorization: `Bearer ${process.env.SARJAG_API_KEY}` },
});
const { count, data } = await res.json(); // data: Station[]
```

```bash
curl "https://console.sarjag.com/api/v1/providers/zes/stations?city=İstanbul" \
  -H "Authorization: Bearer $SARJAG_API_KEY"
```

`Authorization: Bearer …` yerine `X-API-Key: …` başlığı da kabul edilir.

## API uç noktaları

Temel adres: `https://console.sarjag.com/api/v1`

| Metot | Yol | Açıklama | Maliyet | İstemci |
|---|---|---|---|---|
| `GET` | `/me` | Proje, token bakiyesi, fiyatlandırma, son 30 gün kullanım | ücretsiz | `sarjag.me()` |
| `GET` | `/countries` | Desteklenen ülkeler (`?lat=&lng=` ile koordinatın ülkesi) | ücretsiz | `sarjag.countries()` |
| `GET` | `/providers` | Şarj ağları (`?region=TR\|EU\|all`) | ücretsiz | `sarjag.providers()` |
| `GET` | `/status` | API ve her markanın çalışma durumu (`?region=`, `?country=`) | ücretsiz | `sarjag.apiStatus()` |
| `GET` | `/stations` | Tüm ağın istasyonları tek yanıtta (`?providers=`, `?city=`, `?powerType=`, `?country=`) | 25 token / marka | `sarjag.networkStations()` |
| `GET` | `/providers/{provider}/stations` | Bir ağın tüm istasyonları (`?city=`, `?powerType=AC\|DC`, Avrupa'da `?country=`) | 25 token | `sarjag.stations()` |
| `GET` | `/providers/{provider}/stations/{stationId}` | Tek istasyon: soketler, fiyatlar, `images`, `streetView` (`?nearby=`, `?nearbyRadius=`) | 2 token | `sarjag.station()` |
| `GET` | `/providers/{provider}/status?ids=A,B` | En fazla 50 istasyonun anlık soket durumu | 1 token / istasyon | `sarjag.status()` |
| `GET` | `/vehicles/brands` | Araç markaları | ücretsiz | `sarjag.vehicleBrands()` |
| `GET` | `/vehicles` | Araç kataloğu (`?brand=`, `?q=`, `?type=`, `?page=`, `?pageSize=`) | 5 token / sayfa | `sarjag.vehicles()` |
| `GET` | `/vehicles/{vehicleId}` | Tek araç | 1 token | `sarjag.vehicle()` |
| `GET` | `/me/vehicles` | Araç listeniz; `id` rota planında `vehicleId` olur | 5 token / sayfa | `sarjag.myVehicles()` |
| `POST` | `/me/vehicles` | Listeye araç ekle (`{ catalogId }` ya da özel araç) | ücretsiz | `sarjag.addMyVehicle()` |
| `DELETE` | `/me/vehicles/{vehicleId}` | Listeden araç çıkar | ücretsiz | `sarjag.removeMyVehicle()` |
| `GET` | `/map/{layer}` | Harita verisi: `parking`, `amenities`, `speed-limits`, `traffic-signs`, `radars`, `station-images` | ücretsiz | `sarjag.map()` |
| `POST` | `/routes/plan` | Şarj duraklarıyla rota planı | 30 token | `sarjag.planRoute()` |

Güncel maliyetler `GET /me` yanıtındaki `pricing` alanında döner. Tüm parametreler ve örnek yanıtlar:
[console.sarjag.com/docs](https://console.sarjag.com/docs) · yapay zeka araçları için tek dosya:
[llms-full.txt](https://console.sarjag.com/llms-full.txt).

Örnek istasyon yanıtı (kısaltılmış):

```json
{
  "provider": { "id": "zes", "name": "ZES" },
  "data": {
    "uid": "zes:TR-ZES-0438",
    "name": "Kadıköy Sahil",
    "location": { "city": "İstanbul", "district": "Kadıköy", "latitude": 40.98, "longitude": 29.02 },
    "summary": { "totalConnectors": 3, "availableConnectors": 2, "maxPowerKw": 180, "powerTypes": ["AC", "DC"] },
    "connectors": [
      { "standard": "CCS2", "maxPowerKw": 180, "powerType": "DC", "status": "AVAILABLE" },
      { "standard": "TYPE2", "maxPowerKw": 22, "powerType": "AC", "status": "OCCUPIED" }
    ]
  }
}
```

Tek istasyon yanıtında ayrıca `images` (fotoğraf linkleri, en fazla 8) ve `streetView`
(`imageUrl`, `panoId`, `heading`) gelir. `streetView.imageUrl` anahtarsızdır; göstermek için sonuna
`&key=<Google Maps anahtarınız>` ekleyin.

Soket durumları: `AVAILABLE`, `OCCUPIED`, `RESERVED`, `OUT_OF_ORDER`, `UNAVAILABLE`, `OFFLINE`, `UNKNOWN`.
Tüm tipler: [`lib/types.ts`](lib/types.ts).

## Hata kodları

Hatalı isteklerde gövde şu biçimdedir:

```json
{ "error": { "code": "INSUFFICIENT_TOKENS", "message": "…", "balance": 0, "required": 5 } }
```

| HTTP | Kod | Anlamı |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Eksik veya hatalı parametre |
| 401 | `UNAUTHORIZED`, `INVALID_API_KEY` | Anahtar yok, hatalı, iptal edilmiş veya süresi dolmuş |
| 402 | `INSUFFICIENT_TOKENS`, `TRIAL_EXPIRED` | Token bakiyesi yetersiz / deneme süresi doldu |
| 403 | `PROJECT_SUSPENDED`, `PROJECT_DISABLED`, `ORIGIN_NOT_ALLOWED` | Proje askıda veya kapalı / izin verilmeyen origin |
| 404 | `PROVIDER_NOT_FOUND`, `UNKNOWN_PROVIDER`, `NOT_FOUND` | Marka, istasyon ya da araç bulunamadı |
| 429 | `RATE_LIMITED` | Dakikalık limit aşıldı (`Retry-After` header'ına bakın) |
| 500 | `INTERNAL_ERROR` | Beklenmeyen sunucu hatası |
| 502 | `MINER_TIMEOUT`, `MINER_UNREACHABLE`, `MINER_ERROR`, `PROVIDER_MISMATCH` | Veri kaynağından yanıt alınamadı; harcanan token otomatik iade edilir |

Hata mesajları varsayılan olarak Türkçedir; İngilizce için `Accept-Language: en` gönderin.

Her yanıtta şu başlıklar gelir: `X-Token-Cost`, `X-Token-Balance`, `X-RateLimit-Limit`,
`X-RateLimit-Remaining`, `X-RateLimit-Reset` (429'da ayrıca `Retry-After`). İstemci bunları `usage` alanında döner.

## Proje yapısı

```
app/
  page.tsx                                   # /me + /countries + /providers + /status (TR / Avrupa)
  providers/[provider]/page.tsx              # istasyon listesi + şehir / AC-DC / ülke filtresi
  providers/[provider]/stations/[stationId]/
    page.tsx                                 # istasyon detayı, görseller, çevredeki noktalar
    live-status.tsx                          # anlık soket durumu (client component)
  vehicles/page.tsx                          # araç markaları + katalog
  route-plan/
    page.tsx                                 # araç listesi (/me/vehicles)
    route-plan-form.tsx                      # rota formu ve sonucu (client component)
    actions.ts                               # POST /routes/plan (Server Action)
  api/status/route.ts                        # API anahtarını gizleyen proxy
lib/
  sarjag.ts                                  # tipli API istemcisi (server-only)
  types.ts                                   # yanıt tipleri (ev-charging/v1)
components/ui.tsx                            # durum rozeti, hata kutusu
```

## Sık sorulan sorular

**Şarjağ API nedir?**
Türkiye'deki (ve Avrupa'daki) elektrikli araç şarj ağlarının (Eşarj, ZES, Trugo, WAT…) istasyon, soket, fiyat ve
anlık doluluk verisini tek bir REST API ve tek bir JSON şemasıyla sunan servistir. Ayrıca elektrikli araç kataloğu,
şarj rota planı ve istasyon çevresi için harita verisi (otopark, ihtiyaç noktası, hız sınırı, radar) sunar.

**Ücretli mi?**
Kayıt ücretsizdir ve başlangıç token'ı verilir. `/me`, `/countries`, `/providers`, `/status`, araç markaları ve
harita verisi ücretsizdir; istasyon, durum, araç kataloğu ve rota planı istekleri token harcar. Başarısız istekler
ücretlendirilmez. Güncel fiyatlar: [console.sarjag.com/fiyatlar](https://console.sarjag.com/fiyatlar).

**API anahtarını React / tarayıcı kodunda kullanabilir miyim?**
Hayır. Anahtar gizli bir sırdır; bu örnekteki gibi sunucuda (Server Component, Route Handler, Server Action) kullanın.

**Başka framework'lerle kullanılabilir mi?**
Evet. API düz REST + JSON'dur; Node.js, Python, PHP, Go, mobil uygulamalar veya cURL ile çağrılabilir.
Bu repoda Next.js'in yanında bir [React Native (Expo) örneği](../react-native) de var.

## English summary

**Şarjağ API Next.js example** — a minimal, open-source starter that shows how to use the
[Şarjağ](https://console.sarjag.com) EV charging station API from a Next.js 16 App Router app with TypeScript.

- One unified schema for Turkish charging networks (**Eşarj, ZES, Trugo, WAT** and more) and European networks
- Network health (`/status`), countries (`/countries`), stations by city, AC/DC and country
- Station details (connectors, CCS2/Type 2, kW, price per kWh, photos, Street View, nearby amenities and parking)
- Fetch **live connector availability**
- EV catalogue (`/vehicles`) and **charging route planning** (`POST /routes/plan`) via a Server Action
- Keeps the API key **server-side** (Server Components + a Route Handler proxy)
- Saves tokens with Next.js data cache (`revalidate`)

```bash
git clone https://github.com/SarjAgCOM/sarjag-console-example.git
cd sarjag-console-example/nextjs && npm install
cp .env.example .env.local   # add SARJAG_API_KEY
npm run dev                  # http://localhost:3200
```

Get a free API key at [console.sarjag.com](https://console.sarjag.com/register).

---

**Anahtar kelimeler:** şarj istasyonu API, elektrikli araç şarj API, EV charging API Türkiye, Eşarj API, ZES API,
Trugo API, WAT API, şarj soket durumu, Next.js örnek, TypeScript, REST API.
