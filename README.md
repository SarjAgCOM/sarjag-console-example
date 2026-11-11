# Şarjağ API Next.js Örneği — Türkiye Şarj İstasyonu API'si (Eşarj, ZES, Trugo, WAT, Astor)

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Şarjağ API](https://img.shields.io/badge/%C5%9Earja%C4%9F-API%20v1-2563eb)](https://console.sarjag.com)

**Türkiye'deki elektrikli araç (EV) şarj istasyonlarını tek bir API ile listeleyen, istasyon detayını ve
soketlerin anlık doluluk durumunu gösteren açık kaynak Next.js örnek uygulaması.**

Bu repo, [Şarjağ](https://console.sarjag.com) şarj istasyonu API'sini bir **Next.js App Router** projesinde
güvenli ve token dostu şekilde nasıl kullanacağınızı adım adım gösterir. Eşarj, ZES, Trugo, WAT ve diğer
şarj ağlarının istasyonları **aynı JSON şemasıyla** gelir; her ağ için ayrı entegrasyon yazmanız gerekmez.

> 🇬🇧 **English:** An open-source Next.js (App Router, TypeScript) example for the Şarjağ EV charging API.
> List charging stations from Turkish networks (Eşarj, ZES, Trugo, WAT) with one unified schema, show station
> details and fetch live connector availability — while keeping your API key on the server.
> See [English summary](#english-summary).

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

- ⚡ **Şarj ağlarını listeleme** — desteklenen tüm markalar (`GET /providers`, ücretsiz)
- 🗺️ **İstasyon kataloğu** — bir ağın tüm istasyonları; **şehir** ve **AC / DC** filtresi, sayfalama
- 🔌 **İstasyon detayı** — adres, konum, soketler, soket standardı (CCS2, Type 2, CHAdeMO), güç (kW) ve kWh fiyatı
- 🟢 **Anlık soket durumu** — müsait / dolu / arızalı bilgisini canlı çekme
- 🔐 **API anahtarını gizleme** — anahtar yalnızca sunucuda; tarayıcı kendi proxy uç noktanızı çağırır
- 💸 **Token tasarrufu** — Next.js veri önbelleği (`revalidate`) ile tekrar eden istekler ücretsiz
- 📊 **Kullanım takibi** — `X-Token-Cost`, `X-Token-Balance`, `X-RateLimit-Remaining` header'ları

| Sayfa | Kullanılan uç nokta | Maliyet |
|---|---|---|
| `/` | `GET /me`, `GET /providers` | ücretsiz |
| `/providers/[provider]` | `GET /providers/:provider/stations?city=&powerType=` | token |
| `/providers/[provider]/stations/[stationId]` | `GET /providers/:provider/stations/:stationId` | token |
| "Anlık durumu getir" butonu | `GET /providers/:provider/status?ids=…` (`/api/status` proxy'si ile) | istasyon başına token |

## Hızlı başlangıç

**Gereksinimler:** Node.js 20+ ve bir Şarjağ API anahtarı.

1. [Şarjağ Console](https://console.sarjag.com/register)'da ücretsiz hesap açın →
   **Projeler → Yeni proje** → **API anahtarları → Yeni anahtar**.
   Anahtar (`sk_live_…`) yalnızca bir kez gösterilir; kopyalayın.
2. Repoyu klonlayıp bağımlılıkları kurun:

   ```bash
   git clone https://github.com/SarjAgCOM/sarjag-console-example.git
   cd sarjag-console-example
   npm install
   ```

3. Ortam değişkenlerini ayarlayın:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   SARJAG_API_KEY=sk_live_...
   SARJAG_API_URL=https://console.sarjag.com/api/v1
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
  anahtarı ekleyip isteği API'ye iletir. Gerçek bir uygulamada burada kendi kullanıcı oturumunuzu da kontrol edin.
- **Önbellek ile token tasarrufu.** İstasyon listesi 10 dk, istasyon detayı 2 dk, marka listesi 1 saat
  Next.js veri önbelleğinde tutulur. Önbellekten dönen istekler API'ye gitmez, token harcamaz.
  Anlık soket durumu önbelleğe alınmaz.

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

| Metot | Yol | Açıklama |
|---|---|---|
| `GET` | `/me` | Proje, token bakiyesi, fiyatlandırma, son 30 gün kullanım |
| `GET` | `/providers` | Desteklenen şarj ağları |
| `GET` | `/providers/{provider}/stations` | Ağın tüm istasyonları (`?city=`, `?powerType=AC\|DC`) |
| `GET` | `/providers/{provider}/stations/{stationId}` | Tek istasyon: konum, soketler, fiyatlar |
| `GET` | `/providers/{provider}/status?ids=A,B` | En fazla 50 istasyonun anlık soket durumu |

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

Soket durumları: `AVAILABLE`, `OCCUPIED`, `RESERVED`, `OUT_OF_ORDER`, `UNAVAILABLE`, `OFFLINE`, `UNKNOWN`.
Tüm tipler: [`lib/types.ts`](lib/types.ts).

## Hata kodları

Hatalı isteklerde gövde şu biçimdedir:

```json
{ "error": { "code": "INSUFFICIENT_TOKENS", "message": "…", "balance": 0, "required": 5 } }
```

| HTTP | Kod | Anlamı |
|---|---|---|
| 401 | `UNAUTHORIZED`, `INVALID_API_KEY` | Anahtar yok, hatalı, iptal edilmiş veya süresi dolmuş |
| 402 | `INSUFFICIENT_TOKENS` | Token bakiyesi yetersiz |
| 403 | `PROJECT_SUSPENDED`, `ORIGIN_NOT_ALLOWED` | Proje askıda / izin verilmeyen origin |
| 404 | `PROVIDER_NOT_FOUND`, `NOT_FOUND` | Marka veya istasyon bulunamadı |
| 429 | `RATE_LIMITED` | Dakikalık limit aşıldı (`Retry-After` header'ına bakın) |
| 502 | `MINER_*` | Ağdan veri alınamadı; harcanan token otomatik iade edilir |

Hata mesajları varsayılan olarak Türkçedir; İngilizce için `Accept-Language: en` gönderin.

## Proje yapısı

```
app/
  page.tsx                                   # /me + /providers
  providers/[provider]/page.tsx              # istasyon listesi + şehir / AC-DC filtresi
  providers/[provider]/stations/[stationId]/
    page.tsx                                 # istasyon detayı
    live-status.tsx                          # anlık soket durumu (client component)
  api/status/route.ts                        # API anahtarını gizleyen proxy
lib/
  sarjag.ts                                  # tipli API istemcisi (server-only)
  types.ts                                   # yanıt tipleri (ev-charging/v1)
components/ui.tsx                            # durum rozeti, hata kutusu
```

## Sık sorulan sorular

**Şarjağ API nedir?**
Türkiye'deki elektrikli araç şarj ağlarının (Eşarj, ZES, Trugo, WAT…) istasyon, soket, fiyat ve anlık doluluk
verisini tek bir REST API ve tek bir JSON şemasıyla sunan servistir.

**Ücretli mi?**
Kayıt ücretsizdir ve başlangıç token'ı verilir. Marka listesi ve `/me` ücretsizdir; istasyon ve durum istekleri
token harcar. Başarısız istekler ücretlendirilmez.

**API anahtarını React / tarayıcı kodunda kullanabilir miyim?**
Hayır. Anahtar gizli bir sırdır; bu örnekteki gibi sunucuda (Server Component, Route Handler, Server Action) kullanın.

**Başka framework'lerle kullanılabilir mi?**
Evet. API düz REST + JSON'dur; Node.js, Python, PHP, Go, mobil uygulamalar veya cURL ile çağrılabilir.
Bu repo yalnızca Next.js için hazır bir başlangıç noktasıdır.

## English summary

**Şarjağ API Next.js example** — a minimal, open-source starter that shows how to use the
[Şarjağ](https://console.sarjag.com) EV charging station API from a Next.js 16 App Router app with TypeScript.

- One unified schema for Turkish charging networks: **Eşarj, ZES, Trugo, WAT** and more
- List stations by city and AC/DC, show station details (connectors, CCS2/Type 2, kW, price per kWh)
- Fetch **live connector availability**
- Keeps the API key **server-side** (Server Components + a Route Handler proxy)
- Saves tokens with Next.js data cache (`revalidate`)

```bash
git clone https://github.com/SarjAgCOM/sarjag-console-example.git
cd sarjag-console-example && npm install
cp .env.example .env.local   # add SARJAG_API_KEY
npm run dev                  # http://localhost:3200
```

Get a free API key at [console.sarjag.com](https://console.sarjag.com/register).

---

**Anahtar kelimeler:** şarj istasyonu API, elektrikli araç şarj API, EV charging API Türkiye, Eşarj API, ZES API,
Trugo API, WAT API, şarj soket durumu, Next.js örnek, TypeScript, REST API.
