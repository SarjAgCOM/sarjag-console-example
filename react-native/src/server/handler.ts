import { SarjagError } from "./sarjag";

type Params = Record<string, string>;

/**
 * API route'larını sarar: dönen değeri JSON'a, SarjagError'u `{ error: { code, message } }` gövdesine çevirir.
 *
 * ÖNEMLİ: Bu adresler internete açıktır ve her çağrı sizin token'ınızı harcar. Gerçek bir uygulamada
 * burada kendi kullanıcı oturumunuzu doğrulayın ve kullanıcı başına istek sınırı koyun.
 */
export function handler<T>(fn: (ctx: { request: Request; query: URLSearchParams; params: Params }) => Promise<T>) {
  return async (request: Request, rawParams: Params): Promise<Response> => {
    // Expo Router yol parametrelerini çözmeden verir: "S%2F1" → "S/1"
    const params = Object.fromEntries(Object.entries(rawParams ?? {}).map(([k, v]) => [k, decodeURIComponent(v)]));
    try {
      return Response.json(await fn({ request, query: new URL(request.url).searchParams, params }));
    } catch (e) {
      if (e instanceof SarjagError) {
        return Response.json({ error: { code: e.code, message: e.message, retryAfter: e.retryAfter } }, { status: e.status });
      }
      throw e;
    }
  };
}

/** Sorgu parametresi: boşsa undefined. */
export const text = (query: URLSearchParams, name: string) => query.get(name)?.trim() || undefined;

/** `?page=` — en az 1 */
export const pageOf = (query: URLSearchParams) => Math.max(1, Math.floor(Number(query.get("page"))) || 1);
