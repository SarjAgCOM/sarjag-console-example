import Link from "next/link";
import { ApiErrorBox } from "@/components/ui";
import { attempt, sarjag } from "@/lib/sarjag";
import { RoutePlanForm } from "./route-plan-form";

/**
 * Şarj rota planı.
 * - GET /me/vehicles → kullanıcının araç listesi; buradaki `id` rota planında `vehicleId` olur (sayfa başına token, 5 dk önbellek)
 * - POST /routes/plan → durakları, şarj sürelerini, maliyeti ve önerileri döner (token; Server Action ile, actions.ts)
 */
export default async function RoutePlanPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() || undefined;
  const vehicles = await attempt(() => sarjag.myVehicles({ q, pageSize: 100 }));

  return (
    <>
      <h1>Şarj rota planı</h1>
      <p className="muted">
        Başlangıç, varış ve aracınızı seçin; API rota üzerindeki şarj duraklarını, her durakta ne kadar şarj edileceğini ve toplam maliyeti hesaplar.
      </p>

      <h2>
        Araç listeniz <code className="muted">GET /me/vehicles</code>
      </h2>
      <form className="filters">
        <input name="q" placeholder='Aracı ara (ör. "model 3")' defaultValue={q} />
        <button type="submit">Ara</button>
      </form>
      {vehicles.error ? (
        <ApiErrorBox error={vehicles.error} />
      ) : vehicles.data.data.length === 0 ? (
        <p className="muted">
          Araç bulunamadı. Katalogdan araç eklemek için <code>POST /me/vehicles</code> ile <code>{"{ \"catalogId\": \"…\" }"}</code> gönderin (
          <Link href="/vehicles">kataloğa bakın</Link>).
        </p>
      ) : (
        <>
          <p className="muted">
            {vehicles.data.total.toLocaleString("tr-TR")} araç{vehicles.data.total > vehicles.data.data.length ? ` (ilk ${vehicles.data.data.length} gösteriliyor; aramayla daraltın)` : ""}
          </p>
          <h2>
            Rota <code className="muted">POST /routes/plan</code>
          </h2>
          <RoutePlanForm
            vehicles={vehicles.data.data.map((v) => ({
              id: v.id,
              label: `${v.nickname ? `${v.nickname} — ` : ""}${v.brand} ${v.model}${v.variant ? ` ${v.variant}` : ""}${v.battery.usableKwh ? ` · ${v.battery.usableKwh} kWh` : ""}`,
            }))}
          />
        </>
      )}
    </>
  );
}
