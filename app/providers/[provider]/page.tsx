import Link from "next/link";
import { ApiErrorBox, UsageNote } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";

const PAGE_SIZE = 50;

/**
 * Bir markanın istasyonları: GET /providers/:provider/stations?city=&powerType=&country=
 * Avrupa markaları birden çok ülkede istasyon işletir; onlarda `country` (ör. NO) ile tek ülke istenir.
 * Liste 10 dakika önbelleğe alınır (lib/sarjag.ts → revalidate: 600); filtre/sayfa değiştirmek
 * aynı sorgu için yeni token harcatmaz.
 */
export default async function ProviderPage({
  params,
  searchParams,
}: {
  params: Promise<{ provider: string }>;
  searchParams: Promise<{ city?: string; powerType?: string; country?: string; page?: string }>;
}) {
  const { provider } = await params;
  const sp = await searchParams;
  const city = sp.city?.trim() || undefined;
  const powerType = sp.powerType === "AC" || sp.powerType === "DC" ? sp.powerType : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  // Markanın bölgesi (TR / EU) ücretsiz /providers listesinden; 1 saat önbellekte.
  const all = await attempt(() => sarjag.providers("all"));
  const isEurope = all.data?.data.find((p) => p.id === provider)?.region === "EU";
  const euCountries = isEurope ? ((await attempt(() => sarjag.countries())).data?.regions.find((r) => r.id === "EU")?.countries ?? []) : [];
  const country = isEurope ? sp.country?.trim().toUpperCase() || undefined : undefined;

  const res = await attempt(() => sarjag.stations(provider, { city, powerType, country }));

  return (
    <>
      <p>
        <Link href="/">← Markalar</Link>
      </p>
      <h1>{res.data?.provider.name ?? provider}</h1>
      <p className="muted">
        <code>GET /providers/{provider}/stations</code>
        {isEurope ? " · Avrupa markası" : null}
        {res.data ? ` · ${res.data.count.toLocaleString("tr-TR")} istasyon · güncellendi ${new Date(res.data.fetchedAt).toLocaleString("tr-TR")}` : null}
      </p>

      {/* Basit GET formu: filtreler URL'e yazılır, sayfa sunucuda yeniden render edilir. */}
      <form className="filters">
        {isEurope ? (
          <select name="country" defaultValue={country ?? ""}>
            <option value="">Tüm ülkeler</option>
            {euCountries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        ) : null}
        <input name="city" placeholder={isEurope ? "Şehir (ör. Oslo)" : "Şehir (ör. İstanbul)"} defaultValue={city} />
        <select name="powerType" defaultValue={powerType ?? ""}>
          <option value="">AC + DC</option>
          <option value="AC">Yalnızca AC</option>
          <option value="DC">Yalnızca DC</option>
        </select>
        <button type="submit">Filtrele</button>
      </form>

      {res.error ? (
        <ApiErrorBox error={res.error} />
      ) : res.data.data.length === 0 ? (
        <p className="muted">Bu filtreyle istasyon bulunamadı.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>İstasyon</th>
                  <th>Konum</th>
                  <th>Soket (müsait / toplam)</th>
                  <th>Maks. güç</th>
                  <th>Tip</th>
                </tr>
              </thead>
              <tbody>
                {res.data.data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
                  <tr key={s.uid}>
                    <td>
                      <Link href={`/providers/${provider}/stations/${encodeURIComponent(s.externalId)}`}>{s.name ?? s.externalId}</Link>
                      <div className="mono muted">{s.externalId}</div>
                    </td>
                    <td>{[s.location.district, s.location.city].filter(Boolean).join(", ") || "—"}</td>
                    <td>
                      {s.summary.availableConnectors} / {s.summary.totalConnectors}
                    </td>
                    <td>{s.summary.maxPowerKw ? `${s.summary.maxPowerKw} kW` : "—"}</td>
                    <td>{s.summary.powerTypes.join(" + ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} total={res.data.data.length} query={{ city, powerType, country }} provider={provider} />
          <UsageNote usage={res.usage} />
        </>
      )}
    </>
  );
}

function Pager({ page, total, query, provider }: { page: number; total: number; query: Record<string, string | undefined>; provider: string }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...query, page: String(p) }).filter((e): e is [string, string] => !!e[1]));
    return `/providers/${provider}?${q}`;
  };
  return (
    <p style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {page > 1 ? <Link href={href(page - 1)}>← Önceki</Link> : null}
      <span className="muted">
        Sayfa {page} / {pages}
      </span>
      {page < pages ? <Link href={href(page + 1)}>Sonraki →</Link> : null}
    </p>
  );
}
