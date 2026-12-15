# ŞarjApi React Native (Expo) Örneği

[![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)](https://expo.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![ŞarjApi](https://img.shields.io/badge/%C5%9EarjApi-v1-2563eb)](https://www.sarjapi.com)

**Türkiye ve Avrupa'daki elektrikli araç şarj istasyonlarını listeleyen, anlık soket durumunu gösteren ve şarj duraklarıyla
rota planlayan açık kaynak mobil uygulama örneği.** iOS, Android ve web'de çalışır.

> 🇬🇧 **English:** An Expo (React Native, TypeScript) example for [ŞarjApi](https://www.sarjapi.com), the EV charging
> station API. The API key stays in Expo Router API routes and never ships inside the app.
> See [English summary](#english-summary).

Web uygulaması mı geliştiriyorsunuz? [Next.js örneğine](../nextjs) bakın.

## Hızlı başlangıç

**Gereksinimler:** Node.js 22+, bir ŞarjApi anahtarı ve telefonunuzda [Expo Go](https://expo.dev/go) (ya da iOS
simülatörü / Android emülatörü).

1. [sarjapi.com](https://www.sarjapi.com/register)'da ücretsiz hesap açın → **Projeler → Yeni proje** →
   **API anahtarları → Yeni anahtar**.
2. Kurun ve anahtarınızı yazın:

   ```bash
   git clone https://github.com/SarjAgCOM/sarjag-console-example.git
   cd sarjag-console-example/react-native
   npm install
   cp .env.example .env.local     # SARJAG_API_KEY=sk_live_...
   ```

3. Başlatın:

   ```bash
   npm start
   ```

   Telefonla QR kodu okutun (bilgisayar ve telefon aynı ağda olmalı) ya da terminalde `i` (iOS), `a` (Android),
   `w` (tarayıcı) tuşuna basın.

## Ekranlar

| Ekran | Dosya | ŞarjApi uç noktası | Maliyet |
|---|---|---|---|
| Şarj ağları | `(tabs)/index.tsx` | `GET /providers`, `GET /status` | ücretsiz |
| İstasyonlar | `providers/[provider]/index.tsx` | `GET /providers/:provider/stations` | token |
| İstasyon detayı | `providers/[provider]/stations/[stationId].tsx` | `GET /providers/:provider/stations/:stationId` | token |
| "Anlık durumu getir" | aynı ekran | `GET /providers/:provider/status?ids=` | istasyon başına token |
| Araçlar | `(tabs)/vehicles.tsx` | `GET /vehicles/brands` (ücretsiz), `GET /vehicles` | sayfa başına token |
| Rota planı | `(tabs)/route-plan.tsx` | `GET /me/vehicles`, `POST /routes/plan` | token |

Güncel fiyatlar: [sarjapi.com/fiyatlar](https://www.sarjapi.com/fiyatlar)

## Nasıl çalışıyor?

```
Telefon (ekranlar) ──► /api/... (Expo Router API route) ──► ŞarjApi
                            ▲ SARJAG_API_KEY yalnızca burada
```

- **Anahtar uygulama paketine girmez.** `src/app/api/**/*+api.ts` dosyaları sunucuda çalışır; Expo bunları ve import
  ettiklerini (`src/server/`) uygulama paketinden çıkarır. `npm start` geliştirmede bu sunucuyu da başlatır, ayrı bir
  backend gerekmez.
- **`EXPO_PUBLIC_` öneki vermeyin.** O önekle başlayan değişkenler uygulamaya gömülür. `src/server/` altındaki dosyaları
  da ekranlardan import etmeyin.
- **Önbellek ile token tasarrufu.** İstasyon listesi 10 dk, istasyon detayı 2 dk, araç kataloğu 1 saat sunucu belleğinde
  tutulur. Liste telefona 50'şerlik sayfalarla, yalnızca gereken alanlarla gider; kaydırmak yeni token harcatmaz.
  Anlık durum ve rota planı önbelleğe alınmaz.

## Yayına alırken

Mağazadan inen uygulamada geliştirme sunucusu yoktur; API route'larını bir sunucuya koymanız gerekir.

1. Sunucu paketini üretin: `npx expo export --platform web`. `dist/` klasörünü
   [Expo Hosting](https://docs.expo.dev/eas/hosting/get-started/)'e ya da
   [kendi sunucunuza](https://docs.expo.dev/router/web/server-runtime/#hosting-on-third-party-services) koyun ve orada
   `SARJAG_API_KEY` değişkenini tanımlayın.
2. `app.json` içinde uygulamaya bu adresi verin:

   ```json
   "plugins": [["expo-router", { "origin": "https://api.sizin-alan-adiniz.com" }]]
   ```

3. **`/api/...` adreslerini koruyun.** Bu adresler internete açıktır ve her çağrı sizin token'ınızı harcar.
   [`src/server/handler.ts`](src/server/handler.ts) içinde kullanıcı oturumunu doğrulayın ve kullanıcı başına istek sınırı koyun.
4. Sunucusuz ortamda bellek içi önbellek örnekler arasında paylaşılmaz; Redis ya da KV kullanın.

Zaten bir backend'iniz varsa API route'ları yerine onu kullanabilirsiniz; [`src/server/sarjag.ts`](src/server/sarjag.ts)
standart `fetch` dışında bir şeye bağlı değildir.

## Proje yapısı

```
src/
  app/
    (tabs)/                    # sekmeler: şarj ağları, araçlar, rota planı
    providers/[provider]/      # istasyon listesi ve detayı
    api/                       # SUNUCU: anahtarı ekleyen proxy adresleri (+api.ts)
  server/                      # SUNUCU: ŞarjApi istemcisi, önbellek, hata çevirisi
  lib/
    api.ts                     # ekranların veri katmanı: useApi, usePages
    api-types.ts               # /api/... yanıt tipleri
    types.ts                   # ŞarjApi yanıt tipleri (ev-charging/v1)
  components/                  # metin, kart, düğme, seçim listesi, hata kutusu
```

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| `MISSING_API_KEY` | `.env.local` dosyasını `react-native/` klasöründe oluşturun ve `npm start`'ı yeniden çalıştırın |
| `INVALID_API_KEY` | Anahtarı kontrol edin; iptal edildiyse panelden yenisini oluşturun |
| `NETWORK_ERROR` (telefonda) | Telefon ve bilgisayar aynı ağda olmalı; değilse `npx expo start --tunnel` |
| Expo Go "SDK uyumsuz" diyor | Expo Go'yu güncelleyin ya da `npx expo run:ios` / `npx expo run:android` ile derleyin |

## English summary

An Expo SDK 58 app (Expo Router, TypeScript) for [ŞarjApi](https://www.sarjapi.com), one REST API for EV charging networks
in Türkiye and Europe.

- Networks with live health, stations by city, AC/DC and country, connector prices and **live availability**
- EV catalogue and **route planning** with charging stops
- The API key lives only in Expo Router API routes (`+api.ts`); the app calls those, never ŞarjApi directly
- In-memory server cache and slim, paged responses save tokens and mobile data

```bash
git clone https://github.com/SarjAgCOM/sarjag-console-example.git
cd sarjag-console-example/react-native && npm install
cp .env.example .env.local   # add SARJAG_API_KEY
npm start
```

For production, host the exported server, set `origin` in `app.json`, and add your own user authentication and rate
limiting to the API routes.
