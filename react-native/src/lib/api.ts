import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Ekranların veri katmanı. Doğrudan ŞarjApi'yi değil, bu uygulamanın kendi `/api/...` adreslerini çağırır.
 *
 * Göreli adresler (`/api/...`) geliştirmede Expo geliştirme sunucusuna gider. Mağaza derlemesinde ise
 * app.json → plugins → ["expo-router", { "origin": "https://sunucunuz" }] adresine gider (bkz. README).
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Uygulama sunucusuna ulaşılamadı.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    const error = body?.error;
    throw new ApiError(res.status, error?.code ?? `HTTP_${res.status}`, error?.message ?? "Beklenmeyen yanıt.", error?.retryAfter);
  }
  return body as T;
}

/** Yol + sorgu parametreleri; boş değerler atlanır. */
export function withQuery(path: string, query: Record<string, string | number | undefined>): string {
  const q = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");
  return q ? `${path}?${q}` : path;
}

interface State<T> {
  path: string | null;
  data: T | null;
  error: ApiError | null;
  loading: boolean;
}

/** GET isteği. `path` null ise istek atılmaz; değişirse eski istek iptal edilir. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<State<T>>({ path: null, data: null, error: null, loading: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    // Aynı adres yenileniyorsa eldeki veriyi ekranda tut; adres değiştiyse temizle.
    setState((s) => ({ path, data: s.path === path ? s.data : null, error: null, loading: true }));
    api<T>(path, { signal: ctrl.signal }).then(
      (data) => {
        if (!ctrl.signal.aborted) setState({ path, data, error: null, loading: false });
      },
      (error: ApiError) => {
        if (!ctrl.signal.aborted) setState({ path, data: null, error, loading: false });
      },
    );
    return () => ctrl.abort();
  }, [path, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  // İlk render'da ve adres değiştiği anda efekt henüz çalışmamıştır: yükleniyor say.
  if (state.path !== path) return { data: null, error: null, loading: path !== null, reload };
  return { data: state.data, error: state.error, loading: state.loading, reload };
}

interface Page {
  page: number;
  pageCount: number;
}

/** Sayfalı liste: kaydırdıkça sonraki sayfayı ekler. `path` null ise istek atılmaz. */
export function usePages<T extends Page>(path: string | null) {
  const [state, setState] = useState<{ path: string | null; pages: T[]; error: ApiError | null; loading: boolean }>({
    path: null,
    pages: [],
    error: null,
    loading: false,
  });
  const ctrl = useRef<AbortController | null>(null);

  const load = useCallback(
    async (page: number) => {
      if (!path) return;
      ctrl.current?.abort();
      const { signal } = (ctrl.current = new AbortController());
      setState((s) => ({ path, pages: page === 1 ? [] : s.pages, error: null, loading: true }));
      try {
        const next = await api<T>(path + (path.includes("?") ? "&" : "?") + `page=${page}`, { signal });
        if (!signal.aborted) setState((s) => ({ path, pages: page === 1 ? [next] : [...s.pages, next], error: null, loading: false }));
      } catch (error) {
        if (!signal.aborted) setState((s) => ({ ...s, error: error as ApiError, loading: false }));
      }
    },
    [path],
  );

  useEffect(() => {
    load(1);
    return () => ctrl.current?.abort();
  }, [load]);

  const current = state.path === path ? state : { pages: [] as T[], error: null, loading: path !== null };
  const last = current.pages.at(-1);
  const loadMore = () => {
    if (last && !current.loading && !current.error && last.page < last.pageCount) load(last.page + 1);
  };
  return {
    ...current,
    first: current.pages[0] ?? null,
    loadMore,
    /** Baştan yükler. */
    reload: () => load(1),
    /** Hata veren sayfayı yeniden ister; yüklenmiş sayfalar kalır. */
    retry: () => load((last?.page ?? 0) + 1),
  };
}
