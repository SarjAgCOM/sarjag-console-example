import Link from "next/link";
import { ApiErrorBox, StatusBadge, UsageNote } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";
import { LiveStatus } from "./live-status";

/**
 * Tek istasyon: GET /providers/:provider/stations/:stationId
 * Soketlerin anlık durumu ise tarayıcıdan, bu uygulamanın /api/status proxy'si ile yenilenir (live-status.tsx).
 */
export default async function StationPage({ params }: { params: Promise<{ provider: string; stationId: string }> }) {
  const { provider, stationId } = await params;
  const id = decodeURIComponent(stationId);
  const res = await attempt(() => sarjag.station(provider, id));

  return (
    <>
      <p>
        <Link href={`/providers/${provider}`}>← İstasyonlar</Link>
      </p>

      {res.error ? (
        <ApiErrorBox error={res.error} />
      ) : (
        <>
          <h1>{res.data.data.name ?? id}</h1>
          <p className="muted">
            {res.data.provider.name} · <code>{res.data.data.externalId}</code>
            {res.data.data.location.address ? ` · ${res.data.data.location.address}` : null}
          </p>
          {res.data.data.location.latitude && res.data.data.location.longitude ? (
            <p>
              <a href={`https://www.google.com/maps?q=${res.data.data.location.latitude},${res.data.data.location.longitude}`} target="_blank" rel="noreferrer">
                Haritada aç ↗
              </a>
            </p>
          ) : null}

          <h2>
            Soketler <code className="muted">GET /providers/{provider}/stations/{id}</code>
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Soket</th>
                  <th>Standart</th>
                  <th>Güç</th>
                  <th>Durum</th>
                  <th>Fiyat</th>
                </tr>
              </thead>
              <tbody>
                {res.data.data.connectors.map((c) => (
                  <tr key={c.uid}>
                    <td className="mono">{c.evseId ?? c.code ?? c.uid}</td>
                    <td>{c.standard}</td>
                    <td>
                      {c.maxPowerKw ? `${c.maxPowerKw} kW` : "—"} {c.powerType ?? ""}
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>{c.price?.energyPerKwh != null ? `${c.price.energyPerKwh} ${c.price.currency}/kWh` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>
            Anlık durum <code className="muted">GET /providers/{provider}/status?ids=…</code>
          </h2>
          <LiveStatus provider={provider} stationId={res.data.data.externalId} />

          <h2>Ham yanıt</h2>
          <pre>{JSON.stringify(res.data.data, null, 2)}</pre>

          <UsageNote usage={res.usage} />
        </>
      )}
    </>
  );
}
