# ŞarjApi Örnekleri — Türkiye Şarj İstasyonu API'si

[ŞarjApi](https://www.sarjapi.com), Türkiye ve Avrupa'daki elektrikli araç şarj ağlarının (ZES, Eşarj, Trugo, WAT,
Astor…) istasyon, soket, fiyat ve anlık doluluk verisini tek bir REST API ve tek bir JSON şemasıyla sunar.
Bu repoda API'nin çalışan, açık kaynak örnek uygulamaları var.

| Örnek | Teknoloji | API anahtarı nerede durur? |
|---|---|---|
| [**nextjs**](nextjs) | Next.js 16 (App Router), TypeScript | Server Component, Route Handler ve Server Action |
| [**react-native**](react-native) | React Native, Expo SDK 58, Expo Router, TypeScript | Expo Router API route (`+api.ts`) |

Her klasör tek başına çalışır; ihtiyacınız olanı kopyalayıp kendi projenize taşıyabilirsiniz.

## Hızlı başlangıç

1. [sarjapi.com](https://www.sarjapi.com/register)'da ücretsiz hesap açın → **Projeler → Yeni proje** →
   **API anahtarları → Yeni anahtar**. Anahtar (`sk_live_…`) yalnızca bir kez gösterilir.
2. Repoyu klonlayıp bir örneğe girin:

   ```bash
   git clone https://github.com/SarjAgCOM/sarjag-console-example.git
   cd sarjag-console-example/nextjs         # ya da: cd sarjag-console-example/react-native
   npm install
   cp .env.example .env.local               # SARJAG_API_KEY değerini yazın
   ```

3. Çalıştırın:
   - **nextjs:** `npm run dev` → <http://localhost:3200>
   - **react-native:** `npm start` → QR kodu Expo Go ile okutun; `i` iOS, `a` Android, `w` tarayıcı

## Örneklerde neler var?

| Özellik | Uç nokta | nextjs | react-native |
|---|---|:-:|:-:|
| Şarj ağları ve çalışma durumları | `GET /providers`, `GET /status` | ✓ | ✓ |
| İstasyon listesi; şehir, AC/DC ve ülke filtresi | `GET /providers/:provider/stations` | ✓ | ✓ |
| İstasyon detayı, fiyatlar, fotoğraflar, çevredeki noktalar | `GET /providers/:provider/stations/:stationId` | ✓ | ✓ |
| Anlık soket durumu | `GET /providers/:provider/status` | ✓ | ✓ |
| Elektrikli araç kataloğu | `GET /vehicles` | ✓ | ✓ |
| Şarj duraklarıyla rota planı | `POST /routes/plan` | ✓ | ✓ |
| Proje, bakiye ve fiyatlar | `GET /me` | ✓ | — |
| Street View görseli | `data.streetView` | ✓ | — |

Uç noktaların ve hata kodlarının özeti [nextjs/README.md](nextjs/README.md#api-uç-noktaları) içinde, tam referans
[sarjapi.com/docs](https://www.sarjapi.com/docs) adresinde.

## API anahtarını istemciye koymayın

Tarayıcıya ya da telefona giden her şey okunabilir; mobil uygulama paketinden anahtar çıkarmak da dakikalar sürer.
İki örnekte de anahtar yalnızca sunucudadır, istemci kendi sunucunuzu çağırır:

```
Tarayıcı / telefon ──► sizin sunucunuz (SARJAG_API_KEY burada) ──► ŞarjApi
```

## English

Open-source example apps for [ŞarjApi](https://www.sarjapi.com), a single REST API for EV charging stations in Türkiye
and Europe: [Next.js](nextjs) and [React Native (Expo)](react-native). Both list networks and stations, show live
connector availability, browse the EV catalogue and plan routes with charging stops, while keeping the API key on the
server. Each folder is self-contained: `npm install`, copy `.env.example` to `.env.local`, add your key and start.
