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

const STATE_LABEL = { up: "Çalışıyor", degraded: "Kısmen (canlı durum yok)", down: "Ulaşılamıyor" } as const;

/** GET /status yanıtındaki marka durumu. */
export function StateBadge({ state }: { state: keyof typeof STATE_LABEL }) {
  return <span className={`badge ${state}`}>{STATE_LABEL[state] ?? state}</span>;
}

/** API hatasını okunur gösterir. Sık görülen kodlar için ne yapılacağını da yazar. */
export function ApiErrorBox({ error }: { error: SarjagError }) {
  const hint: Record<string, string> = {
    MISSING_API_KEY: ".env.local dosyasına SARJAG_API_KEY ekleyin ve sunucuyu yeniden başlatın.",
    UNAUTHORIZED: "Authorization: Bearer <anahtar> başlığı eksik.",
    INVALID_API_KEY: "Anahtar hatalı, iptal edilmiş ya da süresi dolmuş. Konsoldan yeni anahtar oluşturun.",
    INSUFFICIENT_TOKENS: "Token bakiyesi yetersiz. Konsoldan token yükleyin.",
    TRIAL_EXPIRED: "Deneme süresi doldu. Projeye paket alın.",
    PROJECT_SUSPENDED: "Proje askıya alınmış. Bizimle iletişime geçin.",
    PROJECT_DISABLED: "Proje devre dışı. Konsoldan proje ayarlarını kontrol edin.",
    VALIDATION_ERROR: "Eksik veya hatalı parametre.",
    RATE_LIMITED: "Dakikalık istek limiti aşıldı; biraz bekleyip tekrar deneyin.",
    ORIGIN_NOT_ALLOWED: "Projede izinli origin kısıtı var; sunucu tarafı isteklerde Origin başlığı gönderilmez.",
    PROVIDER_NOT_FOUND: "Böyle bir marka yok ya da kapalı. /providers listesine bakın.",
    UNKNOWN_PROVIDER: "Böyle bir marka yok. /providers listesine bakın.",
    NOT_FOUND: "Kayıt bulunamadı. Kimliği liste yanıtından alın.",
    MINER_TIMEOUT: "Veri kaynağı yanıt vermedi; harcanan token iade edildi. Birazdan tekrar deneyin.",
    MINER_UNREACHABLE: "Veri kaynağına ulaşılamadı; harcanan token iade edildi.",
    MINER_ERROR: "Veri kaynağı hata döndü; harcanan token iade edildi.",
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
      {typeof error.details?.retryAfter === "number" ? <div className="muted">Retry-After: {error.details.retryAfter} sn</div> : null}
    </div>
  );
}

/** Yanıt header'larından okunan token kullanımı. */
export function UsageNote({ usage }: { usage: Usage }) {
  return (
    <p className="usage muted">
      Bu sayfanın isteği: <code>X-Token-Cost: {usage.cost ?? "—"}</code> · <code>X-Token-Balance: {usage.balance ?? "—"}</code> ·{" "}
      <code>
        X-RateLimit-Remaining: {usage.remaining ?? "—"} / {usage.limit ?? "—"}
      </code>
      <br />
      Önbellekten gelen yanıtlarda bu değerler ilk isteğe aittir; önbellekten dönen istekler token harcamaz.
    </p>
  );
}
