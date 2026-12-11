/* eslint-disable @next/next/no-img-element -- istasyon fotoğrafları farklı alan adlarından doğrudan yüklenir */
import Link from "next/link";
import { ApiErrorBox, StatusBadge, UsageNote } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";
import type { MapRecord, NearbyLayer, StreetView } from "@/lib/types";
import { LiveStatus } from "./live-status";

const NEARBY: NearbyLayer[] = ["amenities", "parking"];
const NEARBY_LABEL: Partial<Record<NearbyLayer, string>> = { amenities: "İhtiyaç noktaları", parking: "Otoparklar" };

/**
 * Tek istasyon: GET /providers/:provider/stations/:stationId
 * - Yanıtta soketler, fiyatlar, istasyon fotoğrafları (`images`) ve Street View konum görseli (`streetView`) gelir.
 * - `?nearby=amenities,parking` verilirse istasyon çevresindeki kafe, market, WC, otopark … da döner
 *   (harita verisi ücreti eklenir; bu yüzden örnekte isteğe bağlı).
 * Soketlerin anlık durumu ise tarayıcıdan, bu uygulamanın /api/status proxy'si ile yenilenir (live-status.tsx).
 */
export default async function StationPage({
  params,
  searchParams,
}: {
  params: Promise<{ provider: string; stationId: string }>;
  searchParams: Promise<{ nearby?: string }>;
}) {
  const { provider, stationId } = await params;
  const withNearby = (await searchParams).nearby === "1";
  const id = decodeURIComponent(stationId);
  const res = await attempt(() => sarjag.station(provider, id, withNearby ? { nearby: NEARBY, nearbyRadius: 500 } : {}));
  const self = `/providers/${provider}/stations/${stationId}`;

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

          <h2>
            Görseller <code className="muted">data.images · data.streetView</code>
          </h2>
          {res.data.data.images.length || res.data.data.streetView ? (
            <div className="gallery">
              {res.data.data.images.map((src) => (
                <a key={src} href={src} target="_blank" rel="noreferrer">
                  <img src={src} alt={res.data.data.name ?? "İstasyon fotoğrafı"} loading="lazy" referrerPolicy="no-referrer" />
                </a>
              ))}
              {res.data.data.streetView ? <StreetViewImage sv={res.data.data.streetView} /> : null}
            </div>
          ) : (
            <p className="muted">Bu istasyonun fotoğrafı ya da Street View görseli yok.</p>
          )}

          <h2>
            Çevrede <code className="muted">?nearby={NEARBY.join(",")}</code>
          </h2>
          {!withNearby ? (
            <p>
              <Link href={`${self}?nearby=1`}>500 m içindeki kafe, market, WC ve otoparkları getir →</Link>{" "}
              <span className="muted">(istasyon detayına harita verisi ücreti eklenir)</span>
            </p>
          ) : res.data.data.nearby ? (
            <div className="grid">
              {NEARBY.map((layer) => (
                <div key={layer} className="card">
                  <strong>{NEARBY_LABEL[layer]}</strong>
                  <NearbyList items={res.data.data.nearby?.[layer] ?? []} />
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Harita verisi alınamadı (harita ücreti alınmadı).</p>
          )}

          <h2>Ham yanıt</h2>
          <pre>{JSON.stringify(res.data.data, null, 2)}</pre>

          <UsageNote usage={res.usage} />
        </>
      )}
    </>
  );
}

/**
 * Street View görseli anahtarsız gelir; göstermek için sonuna kendi Google Maps anahtarınızı eklersiniz.
 * Bu anahtar tarayıcıda görünür (img src) — Google Cloud'da HTTP referrer ve "Street View Static API" ile kısıtlayın.
 */
function StreetViewImage({ sv }: { sv: StreetView }) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) {
    return (
      <div className="card muted">
        Street View panoraması var (yön {sv.heading != null ? `${Math.round(sv.heading)}°` : "—"}). Göstermek için <code>.env.local</code> dosyasına{" "}
        <code>GOOGLE_MAPS_API_KEY</code> ekleyin.
      </div>
    );
  }
  return (
    <a href={`https://www.google.com/maps/@?api=1&map_action=pano${sv.panoId ? `&pano=${encodeURIComponent(sv.panoId)}` : ""}`} target="_blank" rel="noreferrer">
      <img src={`${sv.imageUrl}&key=${encodeURIComponent(key)}`} alt="Street View" loading="lazy" />
    </a>
  );
}

function NearbyList({ items }: { items: MapRecord[] }) {
  if (!items.length) return <p className="muted">Kayıt yok.</p>;
  return (
    <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
      {items.slice(0, 8).map((r) => (
        <li key={r.id}>
          {r.name ?? r.category ?? r.parkingType ?? "İsimsiz"}
          {r.category ? <span className="muted"> · {r.category}</span> : null}
          {r.fee != null ? <span className="muted"> · {r.fee ? "ücretli" : "ücretsiz"}</span> : null}
          {r.distanceM != null ? <span className="muted"> · {r.distanceM} m</span> : null}
        </li>
      ))}
    </ul>
  );
}
