import Link from "next/link";
import { ApiErrorBox } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";

/**
 * Ana sayfa: iki ücretsiz uç nokta.
 * - GET /me        → proje, token bakiyesi, fiyatlar
 * - GET /providers → desteklenen şarj ağları
 * Server Component olduğu için API anahtarı tarayıcıya hiç gitmez.
 */
export default async function Home() {
  const [me, providers] = await Promise.all([attempt(() => sarjag.me()), attempt(() => sarjag.providers())]);

  return (
    <>
      <h1>Şarj ağları</h1>
      <p className="muted">Bir marka seçin; istasyonları, detayları ve anlık soket durumlarını API üzerinden çekelim.</p>

      <h2>
        Projeniz <code className="muted">GET /me</code>
      </h2>
      {me.error ? (
        <ApiErrorBox error={me.error} />
      ) : (
        <div className="grid">
          <div className="card stat">
            <span className="muted">Proje</span>
            <b>{me.data.project.name}</b>
            <code className="muted">{me.data.project.id}</code>
          </div>
          <div className="card stat">
            <span className="muted">Token bakiyesi</span>
            <b>{me.data.tokens.balance.toLocaleString("tr-TR")}</b>
          </div>
          <div className="card stat">
            <span className="muted">Rate limit</span>
            <b>{me.data.rateLimit.perMinute} / dk</b>
          </div>
          <div className="card stat">
            <span className="muted">Fiyatlar (token)</span>
            <div className="mono" style={{ marginTop: 6 }}>
              istasyon listesi: {me.data.pricing.stations}
              <br />
              istasyon detayı: {me.data.pricing.stationDetail}
              <br />
              durum / istasyon: {me.data.pricing.statusPerStation}
            </div>
          </div>
        </div>
      )}

      <h2>
        Markalar <code className="muted">GET /providers</code>
      </h2>
      {providers.error ? (
        <ApiErrorBox error={providers.error} />
      ) : (
        <div className="grid">
          {providers.data.data.map((p) => (
            <Link key={p.id} href={`/providers/${p.id}`} className="card" style={{ color: "inherit" }}>
              <strong>{p.name}</strong>
              <div className="mono muted">/providers/{p.id}</div>
              {p.description ? <div className="muted" style={{ marginTop: 6 }}>{p.description}</div> : null}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
