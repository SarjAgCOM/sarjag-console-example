import "server-only";
import { connection } from "next/server";
import type {
  ApiStatusResponse,
  CountriesResponse,
  MapLayer,
  MapResponse,
  MeResponse,
  MyVehicleResponse,
  MyVehiclesResponse,
  NearbyLayer,
  NetworkStationsResponse,
  PowerType,
  ProvidersResponse,
  Region,
  RoutePlanRequest,
  RoutePlanResponse,
  StationResponse,
  StationsResponse,
  StatusResponse,
  VehicleBrandsResponse,
  VehicleResponse,
  VehiclesResponse,
} from "./types";

/**
 * Şarjağ API istemcisi — YALNIZCA sunucuda çalışır.
 *
 * API anahtarı (`sk_live_…`) gizli bir sırdır: tarayıcıya gönderilmez. Tarayıcıdaki bileşenler
 * veriye bu uygulamanın kendi route handler'ları (ör. `app/api/status/route.ts`) ya da
 * Server Action'ları (ör. `app/route-plan/actions.ts`) üzerinden ulaşır.
 *
 * Uç noktaların tam listesi: https://console.sarjag.com/docs
 */

const BASE_URL = (process.env.SARJAG_API_URL ?? "https://console.sarjag.com/api/v1").replace(/\/+$/, "");

/** API'nin döndürdüğü hata: `{ "error": { "code": "...", "message": "...", ...ayrıntılar } }` */
export class SarjagError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "SarjagError";
  }
}

/** Her yanıtta gelen kullanım bilgileri (response header'ları). */
export interface Usage {
  /** Bu isteğin harcadığı token (`X-Token-Cost`) */
  cost: number | null;
  /** İstek sonrası kalan bakiye (`X-Token-Balance`) */
  balance: number | null;
  /** Dakikalık istek limiti (`X-RateLimit-Limit`) */
  limit: number | null;
  /** Geçerli pencerede kalan istek (`X-RateLimit-Remaining`) */
  remaining: number | null;
  /** Pencerenin sıfırlanmasına kalan saniye (`X-RateLimit-Reset`) */
  reset: number | null;
}

export interface Result<T> {
  data: T;
  usage: Usage;
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  /**
   * Yanıtı Next.js veri önbelleğinde kaç saniye tutalım? Yalnızca GET için.
   * Önbellekten dönen istekler API'ye gitmez → token harcamaz.
   * `0` = her seferinde canlı istek (ör. anlık soket durumu).
   */
  revalidate?: number;
  query?: Query;
  body?: unknown;
}

async function request<T>(path: string, { method = "GET", revalidate = 0, query, body }: RequestOptions = {}): Promise<Result<T>> {
  // Sayfayı build sırasında değil istek anında render et (anahtar ve bakiye çalışma zamanında okunur).
  await connection();
  const key = process.env.SARJAG_API_KEY;
  if (!key) throw new SarjagError(500, "MISSING_API_KEY", "SARJAG_API_KEY tanımlı değil. .env.example dosyasını .env.local olarak kopyalayın.");

  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));

  const cacheable = method === "GET" && revalidate > 0;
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
      ...(cacheable ? { cache: "force-cache" as const, next: { revalidate } } : { cache: "no-store" as const }),
    });
  } catch (e) {
    throw new SarjagError(0, "NETWORK_ERROR", `API'ye ulaşılamadı (${url.origin}): ${(e as Error).message}`);
  }

  const json = (await res.json().catch(() => null)) as (T & { error?: { code: string; message: string } }) | null;
  if (!res.ok || !json) {
    const { code = "HTTP_" + res.status, message = res.statusText, ...rest } = json?.error ?? {};
    const details: Record<string, unknown> = rest;
    if (res.status === 429 && res.headers.has("retry-after")) details.retryAfter = Number(res.headers.get("retry-after"));
    throw new SarjagError(res.status, code, message, details);
  }

  const num = (h: string) => (res.headers.has(h) ? Number(res.headers.get(h)) : null);
  return {
    data: json,
    usage: {
      cost: num("x-token-cost"),
      balance: num("x-token-balance"),
      limit: num("x-ratelimit-limit"),
      remaining: num("x-ratelimit-remaining"),
      reset: num("x-ratelimit-reset"),
    },
  };
}

const enc = encodeURIComponent;

/** Pazar seçimi: `region` (TR | EU) ya da tek ülke (`country`, ör. NO). İkisi de yoksa Türkiye. */
export interface MarketFilter {
  region?: Region;
  country?: string;
}

export interface StationFilter {
  city?: string;
  powerType?: PowerType;
}

export const sarjag = {
  // ── Hesap ve katalog (ücretsiz) ──

  /** GET /me — proje, bakiye, fiyatlandırma, son 30 gün kullanım (ücretsiz) */
  me: () => request<MeResponse>("/me"),

  /** GET /countries — desteklenen ülkeler; lat+lng verilirse koordinatın ülkesi (ücretsiz) */
  countries: (coords?: { lat: number; lng: number }) => request<CountriesResponse>("/countries", { revalidate: 3600, query: coords }),

  /** GET /providers?region= — şarj ağları; TR (varsayılan), EU ya da all (ücretsiz) */
  providers: (region: Region | "all" = "TR") => request<ProvidersResponse>("/providers", { revalidate: 3600, query: { region } }),

  /** GET /status — API ve her markanın çalışıp çalışmadığı; 5 dk'da bir güncellenir (ücretsiz) */
  apiStatus: (market: MarketFilter = {}) => request<ApiStatusResponse>("/status", { revalidate: 60, query: { ...market } }),

  // ── İstasyonlar (token) ──

  /** GET /stations — tüm ağın istasyonları tek yanıtta (marka başına token). 10 dk önbellek. */
  networkStations: (filter: StationFilter & MarketFilter & { providers?: string[] } = {}) =>
    request<NetworkStationsResponse>("/stations", {
      revalidate: 600,
      query: { ...filter, providers: filter.providers?.join(",") },
    }),

  /** GET /providers/:provider/stations — markanın tüm istasyonları (token). Avrupa markalarında `country`. 10 dk önbellek. */
  stations: (provider: string, filter: StationFilter & { country?: string } = {}) =>
    request<StationsResponse>(`/providers/${enc(provider)}/stations`, { revalidate: 600, query: { ...filter } }),

  /**
   * GET /providers/:provider/stations/:stationId — tek istasyon: soketler, fiyatlar, fotoğraflar, Street View (token).
   * `nearby` verilirse çevredeki otopark / ihtiyaç noktası … katmanları da gelir. 2 dk önbellek.
   */
  station: (provider: string, stationId: string, opts: { nearby?: NearbyLayer[]; nearbyRadius?: number } = {}) =>
    request<StationResponse>(`/providers/${enc(provider)}/stations/${enc(stationId)}`, {
      revalidate: 120,
      query: { nearby: opts.nearby?.join(","), nearbyRadius: opts.nearbyRadius },
    }),

  /** GET /providers/:provider/status?ids=… — anlık soket durumu (istasyon başına token, en fazla 50 id). Önbelleksiz. */
  status: (provider: string, stationIds: string[]) => request<StatusResponse>(`/providers/${enc(provider)}/status`, { query: { ids: stationIds.join(",") } }),

  // ── Harita verisi ──

  /** GET /map/:layer — otopark, ihtiyaç noktası, hız sınırı, levha, radar, istasyon görseli. Cursor ile sayfalı. 1 saat önbellek. */
  map: (
    layer: MapLayer,
    query: {
      station?: string;
      lat?: number;
      lng?: number;
      radius?: number;
      bbox?: string;
      province?: string;
      district?: string;
      category?: string;
      kind?: string;
      fee?: boolean;
      highway?: string;
      ref?: string;
      provider?: string;
      limit?: number;
      cursor?: string;
    } = {},
  ) => request<MapResponse>(`/map/${enc(layer)}`, { revalidate: 3600, query }),

  // ── Araçlar ──

  /** GET /vehicles/brands — araç markaları (ücretsiz) */
  vehicleBrands: () => request<VehicleBrandsResponse>("/vehicles/brands", { revalidate: 3600 }),

  /** GET /vehicles — elektrikli araç kataloğu (sayfa başına token). 1 saat önbellek. */
  vehicles: (filter: { brand?: string; q?: string; type?: "car" | "motorbike" | "microcar"; page?: number; pageSize?: number } = {}) =>
    request<VehiclesResponse>("/vehicles", { revalidate: 3600, query: filter }),

  /** GET /vehicles/:vehicleId — tek araç (token). 1 saat önbellek. */
  vehicle: (vehicleId: string) => request<VehicleResponse>(`/vehicles/${enc(vehicleId)}`, { revalidate: 3600 }),

  /** GET /me/vehicles — kullanıcının araç listesi; buradaki id rota planlamada vehicleId'dir (sayfa başına token). 5 dk önbellek. */
  myVehicles: (filter: { brand?: string; q?: string; page?: number; pageSize?: number } = {}) =>
    request<MyVehiclesResponse>("/me/vehicles", { revalidate: 300, query: filter }),

  /** POST /me/vehicles — listeye katalogdan ({ catalogId }) ya da özel araç ekler (ücretsiz) */
  addMyVehicle: (body: { catalogId: string; nickname?: string } | Record<string, unknown>) =>
    request<MyVehicleResponse>("/me/vehicles", { method: "POST", body }),

  /** DELETE /me/vehicles/:vehicleId — aracı listeden çıkarır (ücretsiz) */
  removeMyVehicle: (vehicleId: string) => request<{ deleted: boolean; id: string }>(`/me/vehicles/${enc(vehicleId)}`, { method: "DELETE" }),

  // ── Rota planı ──

  /** POST /routes/plan — şarj duraklarıyla rota planı (token). Önbelleksiz. */
  planRoute: (body: RoutePlanRequest) => request<RoutePlanResponse>("/routes/plan", { method: "POST", body }),
};

/** Sayfalarda hata yakalamayı kısaltır: `{ data }` ya da `{ error }` döner. */
export async function attempt<T>(fn: () => Promise<Result<T>>): Promise<{ data: T; usage: Usage; error?: never } | { error: SarjagError; data?: never; usage?: never }> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof SarjagError) return { error: e };
    throw e;
  }
}
