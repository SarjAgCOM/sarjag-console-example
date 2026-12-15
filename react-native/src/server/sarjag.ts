import type {
  ApiStatusResponse,
  CountriesResponse,
  MyVehiclesResponse,
  NearbyLayer,
  PowerType,
  ProvidersResponse,
  Region,
  RoutePlanRequest,
  RoutePlanResponse,
  StationResponse,
  StationsResponse,
  StatusResponse,
  VehicleBrandsResponse,
  VehiclesResponse,
} from "@/lib/types";
import type { Usage } from "@/lib/api-types";

/**
 * ŞarjApi istemcisi — YALNIZCA sunucuda çalışır.
 *
 * Bu dosyayı sadece `src/app/api/*+api.ts` dosyalarından import edin. Expo Router `+api.ts` dosyalarını
 * (ve import ettiklerini) uygulama paketine koymaz; böylece API anahtarı telefona hiç gitmez.
 * Ekranlar veriye bu uygulamanın kendi `/api/...` adresleri üzerinden ulaşır (src/lib/api.ts).
 *
 * Burada yalnızca örneğin kullandığı uç noktalar var. Tam liste: https://www.sarjapi.com/docs
 */

const BASE_URL = (process.env.SARJAG_API_URL || "https://www.sarjapi.com/api/v1").replace(/\/+$/, "");

/** API'nin döndürdüğü hata: `{ "error": { "code": "...", "message": "..." } }` */
export class SarjagError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryAfter?: number,
  ) {
    super(message);
    this.name = "SarjagError";
  }
}

export interface Result<T> {
  data: T;
  usage: Usage;
}

interface RequestOptions {
  method?: "GET" | "POST";
  /** Yanıtı kaç saniye bellekte tutalım? Önbellekten dönen istekler token harcamaz. `0` = her seferinde canlı. */
  ttl?: number;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
}

type Cache = Map<string, { expires: number; result: Promise<Result<unknown>> }>;

/**
 * Basit bellek içi önbellek. Aynı listeyi açan her kullanıcı için yeniden token harcanmasını önler.
 * `globalThis`'te durur, çünkü Expo geliştirme sunucusu bu dosyayı her istekte yeniden çalıştırır.
 * Sunucusuz (serverless) ortamda her örneğin belleği ayrıdır; orada Redis / KV gibi ortak bir önbellek kullanın.
 */
const store = globalThis as typeof globalThis & { __sarjagCache?: Cache };
const cache: Cache = (store.__sarjagCache ??= new Map());

async function request<T>(path: string, { method = "GET", ttl = 0, query = {}, body }: RequestOptions = {}): Promise<Result<T>> {
  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  if (method !== "GET" || ttl <= 0) return send<T>(url, method, body);

  const now = Date.now();
  const hit = cache.get(url.href);
  if (hit && hit.expires > now) {
    const { data, usage } = (await hit.result) as Result<T>;
    return { data, usage: { ...usage, cached: true } };
  }

  for (const [k, v] of cache) if (v.expires <= now) cache.delete(k);
  const result = send<T>(url, method);
  cache.set(url.href, { expires: now + ttl * 1000, result });
  // Hatalı yanıtı önbellekte tutma.
  result.catch(() => cache.delete(url.href));
  return result;
}

async function send<T>(url: URL, method: string, body?: unknown): Promise<Result<T>> {
  const key = process.env.SARJAG_API_KEY;
  if (!key) throw new SarjagError(500, "MISSING_API_KEY", "SARJAG_API_KEY tanımlı değil. .env.example dosyasını .env.local olarak kopyalayın.");

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        // Hata mesajlarının dili: "tr" (varsayılan) veya "en"
        "Accept-Language": "tr",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new SarjagError(502, "NETWORK_ERROR", `API'ye ulaşılamadı (${url.origin}): ${(e as Error).message}`);
  }

  const json = (await res.json().catch(() => null)) as (T & { error?: { code: string; message: string } }) | null;
  if (!res.ok || !json) {
    const retryAfter = res.headers.get("retry-after");
    throw new SarjagError(
      res.ok ? 502 : res.status,
      json?.error?.code ?? `HTTP_${res.status}`,
      json?.error?.message ?? (res.statusText || "Beklenmeyen yanıt"),
      retryAfter ? Number(retryAfter) : undefined,
    );
  }

  const num = (h: string) => (res.headers.has(h) ? Number(res.headers.get(h)) : null);
  return { data: json, usage: { cost: num("x-token-cost"), balance: num("x-token-balance"), cached: false } };
}

const enc = encodeURIComponent;

export const sarjag = {
  /** GET /countries — desteklenen ülkeler (ücretsiz). 1 saat önbellek. */
  countries: () => request<CountriesResponse>("/countries", { ttl: 3600 }),

  /** GET /providers?region= — şarj ağları (ücretsiz). 1 saat önbellek. */
  providers: (region: Region) => request<ProvidersResponse>("/providers", { ttl: 3600, query: { region } }),

  /** GET /status?region= — her markanın çalışıp çalışmadığı (ücretsiz). 1 dk önbellek. */
  apiStatus: (region: Region) => request<ApiStatusResponse>("/status", { ttl: 60, query: { region } }),

  /** GET /providers/:provider/stations — markanın tüm istasyonları (token). 10 dk önbellek. */
  stations: (provider: string, filter: { city?: string; powerType?: PowerType; country?: string }) =>
    request<StationsResponse>(`/providers/${enc(provider)}/stations`, { ttl: 600, query: filter }),

  /** GET /providers/:provider/stations/:stationId — tek istasyon; `nearby` ile çevredeki noktalar da gelir (token). 2 dk önbellek. */
  station: (provider: string, stationId: string, nearby: NearbyLayer[] = []) =>
    request<StationResponse>(`/providers/${enc(provider)}/stations/${enc(stationId)}`, {
      ttl: 120,
      query: nearby.length ? { nearby: nearby.join(","), nearbyRadius: 500 } : {},
    }),

  /** GET /providers/:provider/status?ids=… — anlık soket durumu (istasyon başına token). Önbelleksiz. */
  status: (provider: string, stationIds: string[]) => request<StatusResponse>(`/providers/${enc(provider)}/status`, { query: { ids: stationIds.join(",") } }),

  /** GET /vehicles/brands — araç markaları (ücretsiz). 1 saat önbellek. */
  vehicleBrands: () => request<VehicleBrandsResponse>("/vehicles/brands", { ttl: 3600 }),

  /** GET /vehicles — elektrikli araç kataloğu (sayfa başına token). 1 saat önbellek. */
  vehicles: (filter: { brand?: string; q?: string; page: number; pageSize: number }) => request<VehiclesResponse>("/vehicles", { ttl: 3600, query: filter }),

  /** GET /me/vehicles — hesabınızın araç listesi; buradaki id rota planında vehicleId'dir (sayfa başına token). 5 dk önbellek. */
  myVehicles: (filter: { q?: string; pageSize: number }) => request<MyVehiclesResponse>("/me/vehicles", { ttl: 300, query: filter }),

  /** POST /routes/plan — şarj duraklarıyla rota planı (token). Önbelleksiz. */
  planRoute: (body: RoutePlanRequest) => request<RoutePlanResponse>("/routes/plan", { method: "POST", body }),
};
