"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui";
import type { StatusResponse } from "@/lib/types";

type Payload = StatusResponse & { usage: { cost: number | null; balance: number | null } };

/**
 * Tarayıcı bileşeni: API anahtarını bilmez, bu uygulamanın kendi /api/status uç noktasını çağırır
 * (app/api/status/route.ts). Her tıklama istasyon başına token harcar.
 */
export function LiveStatus({ provider, stationId }: { provider: string; stationId: string }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/status?provider=${encodeURIComponent(provider)}&ids=${encodeURIComponent(stationId)}`);
      const body = await res.json();
      if (!res.ok) throw new Error(`${body.error?.code}: ${body.error?.message}`);
      setData(body);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const station = data?.data[0];

  return (
    <div className="card">
      <button onClick={refresh} disabled={loading}>
        {loading ? "Yükleniyor…" : data ? "Yenile" : "Anlık durumu getir"}
      </button>
      {error ? <p className="error">{error}</p> : null}
      {station ? (
        <>
          <p>
            <strong>
              {station.available} / {station.total}
            </strong>{" "}
            soket müsait <span className="muted">· {new Date(station.fetchedAt).toLocaleTimeString("tr-TR")}</span>
          </p>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {station.connectors.map((c) => (
              <li key={c.uid}>
                <span className="mono">{c.evseId ?? c.uid}</span> — {c.maxPowerKw ? `${c.maxPowerKw} kW ${c.powerType ?? ""}` : ""} <StatusBadge status={c.status} />
              </li>
            ))}
          </ul>
          <p className="muted mono" style={{ marginBottom: 0 }}>
            X-Token-Cost: {data?.usage.cost ?? "—"} · X-Token-Balance: {data?.usage.balance ?? "—"}
          </p>
        </>
      ) : data?.errors.length ? (
        <p className="error">{data.errors.map((e) => `${e.code}: ${e.message}`).join(" · ")}</p>
      ) : null}
    </div>
  );
}
