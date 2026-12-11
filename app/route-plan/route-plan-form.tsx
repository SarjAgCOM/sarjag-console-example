"use client";

import { useActionState } from "react";
import { planRoute, type PlanState } from "./actions";
import { CITIES } from "./cities";

const WARNING_LABEL: Record<string, string> = {
  INFEASIBLE: "Bu ayarlarla rota tamamlanamıyor",
  ARRIVAL_BELOW_TARGET: "Varışta hedeflenen şarjın altında kalınıyor",
  START_BELOW_RESERVE: "Başlangıç şarjı rezervin altında",
  ROAD_LEGS_ESTIMATED: "Bazı yol mesafeleri tahmini",
  CORRIDOR_WIDENED: "İstasyon bulmak için koridor genişletildi",
};

const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`);

/** Tarayıcı bileşeni: formu Server Action'a (actions.ts) gönderir; API anahtarını bilmez. */
export function RoutePlanForm({ vehicles }: { vehicles: Array<{ id: string; label: string }> }) {
  const [state, action, pending] = useActionState<PlanState, FormData>(planRoute, { status: "idle" });

  return (
    <>
      <form action={action} className="stack card">
        <label>
          Başlangıç
          <select name="from" defaultValue="istanbul">
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Varış
          <select name="to" defaultValue="ankara">
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ gridColumn: "span 2" }}>
          Araç (vehicleId)
          <select name="vehicleId">
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Şu anki şarj (startSoc, %)
          <input name="startSoc" type="number" min={1} max={100} defaultValue={80} />
        </label>
        <label>
          Durakta şarj limiti (chargeLimit, %)
          <input name="chargeLimit" type="number" min={20} max={100} defaultValue={80} />
        </label>
        <label>
          Varışta en az (arrivalSoc, %)
          <input name="arrivalSoc" type="number" min={0} max={100} defaultValue={15} />
        </label>
        <label>
          Öncelik (strategy)
          <select name="strategy" defaultValue="balanced">
            <option value="balanced">Dengeli</option>
            <option value="fastest">En hızlı</option>
            <option value="cheapest">En ucuz</option>
          </select>
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input name="autoConsumption" type="checkbox" /> Rakım, sıcaklık ve hıza göre tüketim (autoConsumption)
        </label>
        <button type="submit" disabled={pending}>
          {pending ? "Hesaplanıyor…" : "Rota planla"}
        </button>
      </form>

      {state.status === "error" ? (
        <div className="error">
          <strong>
            <code>{state.code}</code>
          </strong>
          <div>{state.message}</div>
        </div>
      ) : null}

      {state.status === "ok" ? <PlanResult state={state} /> : null}
    </>
  );
}

function PlanResult({ state }: { state: Extract<PlanState, { status: "ok" }> }) {
  const { plan, usage } = state;
  const t = plan.totals;
  return (
    <>
      <h2>{plan.feasible ? "Rota hazır" : "Rota tamamlanamıyor"}</h2>
      <div className="grid">
        <div className="card stat">
          <span className="muted">Mesafe</span>
          <b>{t.distanceKm.toLocaleString("tr-TR")} km</b>
        </div>
        <div className="card stat">
          <span className="muted">Toplam süre</span>
          <b>{fmtMin(t.totalMinutes)}</b>
          <span className="muted">
            sürüş {fmtMin(t.driveMinutes)} · şarj {fmtMin(t.chargeMinutes)}
          </span>
        </div>
        <div className="card stat">
          <span className="muted">Enerji</span>
          <b>{t.energyKwh.toLocaleString("tr-TR")} kWh</b>
          <span className="muted">varışta %{Math.round(plan.arrivalSoc)}</span>
        </div>
        <div className="card stat">
          <span className="muted">Şarj maliyeti</span>
          <b>{t.cost != null ? `${t.cost.toLocaleString("tr-TR")} ${t.currency ?? ""}` : "—"}</b>
          {t.costIncomplete ? <span className="muted">bazı istasyonların fiyatı yok</span> : null}
        </div>
      </div>

      {plan.warnings.length ? (
        <p className="error">{plan.warnings.map((w) => WARNING_LABEL[w] ?? w).join(" · ")}</p>
      ) : null}

      <h2>Duraklar ({plan.stops.length})</h2>
      {plan.stops.length === 0 ? (
        <p className="muted">Şarj durağı gerekmiyor.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>İstasyon</th>
                <th>Rota km</th>
                <th>Şarj</th>
                <th>Süre</th>
                <th>Maliyet</th>
              </tr>
            </thead>
            <tbody>
              {plan.stops.map((s) => (
                <tr key={s.station.id}>
                  <td>{s.index + 1}</td>
                  <td>
                    {s.station.name ?? s.station.externalId}
                    <div className="mono muted">{s.station.id}</div>
                  </td>
                  <td>{Math.round(s.station.distanceFromStartKm)} km</td>
                  <td>
                    %{Math.round(s.arrivalSoc)} → %{Math.round(s.departureSoc)}{" "}
                    <span className="muted">
                      ({s.mode} {s.powerKw ?? "—"} kW)
                    </span>
                  </td>
                  <td>{fmtMin(s.chargeMinutes)}</td>
                  <td>{s.cost != null ? `${s.cost.toLocaleString("tr-TR")} ${s.currency ?? ""}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>
        Öneriler <code className="muted">advice · {plan.advice.source}</code>
      </h2>
      <div className="card">
        <p style={{ marginTop: 0 }}>{plan.advice.summary}</p>
        {plan.advice.tips.length ? (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {plan.advice.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <p className="usage muted">
        Bu isteğin: <code>X-Token-Cost: {usage.cost ?? "—"}</code> · <code>X-Token-Balance: {usage.balance ?? "—"}</code> ·{" "}
        {plan.stations.considered} istasyon değerlendirildi
      </p>
    </>
  );
}
