import Link from "next/link";
import { ApiErrorBox, StateBadge } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";
import type { Region } from "@/lib/types";

/**
 * Ana sayfa: dört ücretsiz uç nokta.
 * - GET /me                → proje, token bakiyesi, fiyatlar
 * - GET /countries         → desteklenen ülkeler (Türkiye + Avrupa)
 * - GET /status?region=    → her markanın şu an çalışıp çalışmadığı
 * - GET /providers?region= → desteklenen şarj ağları
 * Server Component olduğu için API anahtarı tarayıcıya hiç gitmez.
 */
export default async function Home({ searchParams }: { searchParams: Promise<{ region?: string }> }) {
  const region: Region = (await searchParams).region === "EU" ? "EU" : "TR";
  const [me, countries, status, providers] = await Promise.all([
    attempt(() => sarjag.me()),
    attempt(() => sarjag.countries()),
    attempt(() => sarjag.apiStatus({ region })),
    attempt(() => sarjag.providers(region)),
  ]);
  const health = new Map(status.data?.providers.map((p) => [p.id, p]) ?? []);
  const euCountries = countries.data?.regions.find((r) => r.id === "EU")?.countries ?? [];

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
            <span className="muted">
              son 30 gün: {me.data.usage30d.requests.toLocaleString("tr-TR")} istek · {me.data.usage30d.tokens.toLocaleString("tr-TR")} token
            </span>
          </div>
          <div className="card stat">
            <span className="muted">Rate limit</span>
            <b>{me.data.rateLimit.perMinute} / dk</b>
          </div>
          <div className="card stat">
            <span className="muted">Fiyatlar (token)</span>
            <div className="mono" style={{ marginTop: 6 }}>
              marka istasyonları: {me.data.pricing.stations}
              <br />
              tüm ağ: {me.data.pricing.networkStationsPerProvider} / marka
              <br />
              istasyon detayı: {me.data.pricing.stationDetail}
              <br />
              durum / istasyon: {me.data.pricing.statusPerStation}
              <br />
              araç listesi: {me.data.pricing.vehicles} · araç: {me.data.pricing.vehicleDetail}
              <br />
              rota planı: {me.data.pricing.routePlan}
              <br />
              harita verisi: {me.data.pricing.mapData}
            </div>
          </div>
        </div>
      )}

      <h2>
        Markalar <code className="muted">GET /providers?region={region}</code> + <code className="muted">GET /status?region={region}</code>
      </h2>
      <nav className="tabs">
        <Link href="/" aria-current={region === "TR" ? "page" : undefined}>
          Türkiye
        </Link>
        <Link href="/?region=EU" aria-current={region === "EU" ? "page" : undefined}>
          Avrupa
        </Link>
      </nav>
      {status.data ? (
        <p className="muted">
          {status.data.summary.availableProviders} / {status.data.summary.providers} marka çalışıyor ·{" "}
          {status.data.summary.stations.toLocaleString("tr-TR")} istasyon · veri kaynağı {status.data.dataSource ? "erişilebilir" : "erişilemiyor"} · son kontrol{" "}
          {new Date(status.data.checkedAt).toLocaleTimeString("tr-TR")}
        </p>
      ) : status.error ? (
        <ApiErrorBox error={status.error} />
      ) : null}
      {providers.error ? (
        <ApiErrorBox error={providers.error} />
      ) : (
        <div className="grid">
          {providers.data.data.map((p) => {
            const h = health.get(p.id);
            return (
              <Link key={p.id} href={`/providers/${p.id}`} className="card" style={{ color: "inherit" }}>
                <strong>{p.name}</strong>
                <div className="mono muted">/providers/{p.id}</div>
                {h ? (
                  <div style={{ marginTop: 6 }}>
                    <StateBadge state={h.state} />
                    {h.stations != null ? <span className="muted"> · {h.stations.toLocaleString("tr-TR")} istasyon</span> : null}
                  </div>
                ) : null}
                {p.description ? <div className="muted" style={{ marginTop: 6 }}>{p.description}</div> : null}
              </Link>
            );
          })}
        </div>
      )}

      {region === "EU" && euCountries.length ? (
        <>
          <h2>
            Avrupa ülkeleri <code className="muted">GET /countries</code>
          </h2>
          <p className="muted">
            Avrupa markaları birden çok ülkede istasyon işletir; istasyonlar her zaman tek ülke için istenir (<code>?country=NO</code>).
          </p>
          <p className="mono">
            {euCountries.map((c) => `${c.code} ${c.name}${c.stations != null ? ` (${c.stations.toLocaleString("tr-TR")})` : ""}`).join(" · ")}
          </p>
        </>
      ) : null}
    </>
  );
}
