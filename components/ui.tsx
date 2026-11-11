import type { SarjagError, Usage } from "@/lib/sarjag";
import type { ConnectorStatus } from "@/lib/types";

const STATUS_LABEL: Record<ConnectorStatus, string> = {
  AVAILABLE: "Müsait",
  OCCUPIED: "Dolu",
  RESERVED: "Rezerve",
  OUT_OF_ORDER: "Arızalı",
  UNAVAILABLE: "Kullanılamaz",
  OFFLINE: "Çevrim dışı",
  UNKNOWN: "Bilinmiyor",
};

export function StatusBadge({ status }: { status: ConnectorStatus }) {
  return <span className={`badge ${status}`}>{STATUS_LABEL[status] ?? status}</span>;
}

/** API hatasını okunur gösterir. Sık görülen kodlar için ne yapılacağını da yazar. */
export function ApiErrorBox({ error }: { error: SarjagError }) {
  const hint: Record<string, string> = {
    MISSING_API_KEY: ".env.local dosyasına SARJAG_API_KEY ekleyin ve sunucuyu yeniden başlatın.",
    UNAUTHORIZED: "Authorization: Bearer <anahtar> başlığı eksik.",
    INVALID_API_KEY: "Anahtar hatalı, iptal edilmiş ya da süresi dolmuş. Konsoldan yeni anahtar oluşturun.",
    INSUFFICIENT_TOKENS: "Token bakiyesi yetersiz. Konsoldan token yükleyin.",
    RATE_LIMITED: "Dakikalık istek limiti aşıldı; biraz bekleyip tekrar deneyin.",
    ORIGIN_NOT_ALLOWED: "Projede izinli origin kısıtı var; sunucu tarafı isteklerde Origin başlığı gönderilmez.",
    PROVIDER_NOT_FOUND: "Böyle bir marka yok ya da kapalı. /providers listesine bakın.",
    NETWORK_ERROR: "SARJAG_API_URL doğru mu? Sunucu API'ye erişebiliyor mu?",
  };
  return (
    <div className="error">
      <strong>
        {error.status ? `${error.status} · ` : ""}
        <code>{error.code}</code>
      </strong>
      <div>{error.message}</div>
      {hint[error.code] ? <div className="muted" style={{ marginTop: 6 }}>{hint[error.code]}</div> : null}
    </div>
  );
}

/** Yanıt header'larından okunan token kullanımı. */
export function UsageNote({ usage }: { usage: Usage }) {
  return (
    <p className="usage muted">
      Bu sayfanın isteği: <code>X-Token-Cost: {usage.cost ?? "—"}</code> · <code>X-Token-Balance: {usage.balance ?? "—"}</code> ·{" "}
      <code>X-RateLimit-Remaining: {usage.remaining ?? "—"}</code>
      <br />
      Önbellekten gelen yanıtlarda bu değerler ilk isteğe aittir; önbellekten dönen istekler token harcamaz.
    </p>
  );
}
