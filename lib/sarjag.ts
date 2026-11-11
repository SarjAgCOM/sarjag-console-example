import "server-only";
import { connection } from "next/server";
import type { MeResponse, ProvidersResponse, StationResponse, StationsResponse, StatusResponse } from "./types";

/**
 * Şarjağ API istemcisi — YALNIZCA sunucuda çalışır.
 *
 * API anahtarı (`sk_live_…`) gizli bir sırdır: tarayıcıya gönderilmez. Tarayıcıdaki bileşenler
 * veriye bu uygulamanın kendi route handler'ları (ör. `app/api/status/route.ts`) üzerinden ulaşır.
 */

const BASE_URL = (process.env.SARJAG_API_URL ?? "https://console.sarjag.com/api/v1").replace(/\/+$/, "");

/** API'nin döndürdüğü hata: `{ "error": { "code": "...", "message": "..." } }` */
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
  /** Bu isteğin harcadığı token */
  cost: number | null;
  /** İstek sonrası kalan bakiye */
  balance: number | null;
  /** Dakikalık rate limit'te kalan istek */
  remaining: number | null;
}

export interface Result<T> {
  data: T;
  usage: Usage;
}

interface RequestOptions {
  /**
   * Yanıtı Next.js veri önbelleğinde kaç saniye tutalım?
   * Önbellekten dönen istekler API'ye gitmez → token harcamaz.
   * `0` = her seferinde canlı istek (ör. anlık soket durumu).
   */
  revalidate?: number;
  query?: Record<string, string | undefined>;
}

async function request<T>(path: string, { revalidate = 0, query }: RequestOptions = {}): Promise<Result<T>> {
  // Sayfayı build sırasında değil istek anında render et (anahtar ve bakiye çalışma zamanında okunur).
  await connection();
  const key = process.env.SARJAG_API_KEY;
  if (!key) throw new SarjagError(500, "MISSING_API_KEY", "SARJAG_API_KEY tanımlı değil. .env.example dosyasını .env.local olarak kopyalayın.");

  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(query ?? {})) if (v) url.searchParams.set(k, v);

  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        // Hata mesajlarının dili: "tr" (varsayılan) veya "en"
        "Accept-Language": "tr",
      },
      ...(revalidate > 0 ? { cache: "force-cache" as const, next: { revalidate } } : { cache: "no-store" as const }),
    });
  } catch (e) {
    throw new SarjagError(0, "NETWORK_ERROR", `API'ye ulaşılamadı (${url.origin}): ${(e as Error).message}`);
  }

  const body = (await res.json().catch(() => null)) as (T & { error?: { code: string; message: string } }) | null;
  if (!res.ok || !body) {
    const { code = "HTTP_" + res.status, message = res.statusText, ...details } = body?.error ?? {};
    throw new SarjagError(res.status, code, message, details);
  }

  const num = (h: string) => (res.headers.has(h) ? Number(res.headers.get(h)) : null);
  return {
    data: body,
    usage: { cost: num("x-token-cost"), balance: num("x-token-balance"), remaining: num("x-ratelimit-remaining") },
  };
}

export const sarjag = {
  /** GET /me — proje, bakiye, fiyatlandırma (ücretsiz) */
  me: () => request<MeResponse>("/me"),

  /** GET /providers — desteklenen şarj ağları (ücretsiz) */
  providers: () => request<ProvidersResponse>("/providers", { revalidate: 3600 }),

  /** GET /providers/:provider/stations — markanın tüm istasyonları (token). 10 dk önbellek. */
  stations: (provider: string, filter: { city?: string; powerType?: "AC" | "DC" } = {}) =>
    request<StationsResponse>(`/providers/${encodeURIComponent(provider)}/stations`, { revalidate: 600, query: filter }),

  /** GET /providers/:provider/stations/:stationId — tek istasyon detayı (token). 2 dk önbellek. */
  station: (provider: string, stationId: string) =>
    request<StationResponse>(`/providers/${encodeURIComponent(provider)}/stations/${encodeURIComponent(stationId)}`, { revalidate: 120 }),

  /** GET /providers/:provider/status?ids=… — anlık soket durumu (istasyon başına token, en fazla 50 id). Önbelleksiz. */
  status: (provider: string, stationIds: string[]) =>
    request<StatusResponse>(`/providers/${encodeURIComponent(provider)}/status`, { query: { ids: stationIds.join(",") } }),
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
