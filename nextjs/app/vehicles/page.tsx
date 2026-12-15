import Link from "next/link";
import { ApiErrorBox, UsageNote } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";

/**
 * Elektrikli araç kataloğu.
 * - GET /vehicles/brands            → markalar ve araç sayıları (ücretsiz)
 * - GET /vehicles?brand=&q=&page=   → sayfalı araç listesi (sayfa başına token, 1 saat önbellek)
 * Teknik veriler Open EV Data (MIT) kaynaklıdır; yanıttaki `source` alanıyla uygulamanızda atıf verin.
 */
export default async function VehiclesPage({ searchParams }: { searchParams: Promise<{ brand?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const brand = sp.brand?.trim() || undefined;
  const q = sp.q?.trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const brands = await attempt(() => sarjag.vehicleBrands());
  // Katalog isteği token harcar: yalnızca bir marka ya da arama seçildiğinde çekiyoruz.
  const list = brand || q ? await attempt(() => sarjag.vehicles({ brand, q, page, pageSize: 24 })) : null;

  const href = (p: number) => `/vehicles?${new URLSearchParams(Object.entries({ brand, q, page: String(p) }).filter((e): e is [string, string] => !!e[1]))}`;

  return (
    <>
      <h1>Elektrikli araçlar</h1>
      <p className="muted">
        Batarya, tüketim, menzil, AC/DC şarj gücü ve şarj eğrisi. Rota planında bu araçlar <Link href="/route-plan">araç listeniz</Link> üzerinden kullanılır.
      </p>

      <form className="filters">
        <select name="brand" defaultValue={brand ?? ""}>
          <option value="">Marka seçin</option>
          {brands.data?.data.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name} ({b.vehicles})
            </option>
          ))}
        </select>
        <input name="q" placeholder='Ara (ör. "model 3")' defaultValue={q} />
        <button type="submit">Listele</button>
      </form>
      {brands.error ? <ApiErrorBox error={brands.error} /> : null}

      {!list ? (
        <p className="muted">
          <code>GET /vehicles/brands</code> ücretsizdir. Bir marka seçin ya da arama yapın; <code>GET /vehicles</code> sayfa başına token harcar.
        </p>
      ) : list.error ? (
        <ApiErrorBox error={list.error} />
      ) : (
        <>
          <p className="muted">
            <code>GET /vehicles</code> · {list.data.total.toLocaleString("tr-TR")} araç
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Araç</th>
                  <th>Batarya</th>
                  <th>Tüketim</th>
                  <th>Menzil</th>
                  <th>AC</th>
                  <th>DC</th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>
                        {v.brand} {v.model}
                      </strong>{" "}
                      {v.variant ?? ""} {v.releaseYear ? <span className="muted">({v.releaseYear})</span> : null}
                      <div className="mono muted">{v.id}</div>
                    </td>
                    <td>{v.battery.usableKwh != null ? `${v.battery.usableKwh} kWh` : "—"}</td>
                    <td>{v.consumption.kwhPer100km != null ? `${v.consumption.kwhPer100km} kWh/100 km` : "—"}</td>
                    <td>
                      {v.range.km != null ? `${v.range.km} km` : "—"}
                      {v.range.estimated ? <span className="muted"> (tahmini)</span> : null}
                    </td>
                    <td>
                      {v.charging.ac.maxPowerKw != null ? `${v.charging.ac.maxPowerKw} kW` : "—"} <span className="muted">{v.charging.ac.ports.join(", ")}</span>
                    </td>
                    <td>
                      {v.charging.dc?.maxPowerKw != null ? `${v.charging.dc.maxPowerKw} kW` : "—"} <span className="muted">{v.charging.dc?.ports.join(", ")}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.data.pageCount > 1 ? (
            <p style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {page > 1 ? <Link href={href(page - 1)}>← Önceki</Link> : null}
              <span className="muted">
                Sayfa {list.data.page} / {list.data.pageCount}
              </span>
              {page < list.data.pageCount ? <Link href={href(page + 1)}>Sonraki →</Link> : null}
            </p>
          ) : null}
          <p className="muted">
            Veri kaynağı:{" "}
            <a href={list.data.source.url} target="_blank" rel="noreferrer">
              {list.data.source.name}
            </a>{" "}
            · {list.data.source.license}
          </p>
          <UsageNote usage={list.usage} />
        </>
      )}
    </>
  );
}
