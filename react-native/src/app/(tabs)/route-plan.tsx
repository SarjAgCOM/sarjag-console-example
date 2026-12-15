import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { ScrollScreen } from "@/components/screen";
import { Select } from "@/components/select";
import { Button, Card, ErrorBox, Field, Loading, Row, SearchField, Section, Segmented, Txt, UsageNote } from "@/components/ui";
import { ApiError, api, useApi, withQuery } from "@/lib/api";
import type { MyVehiclesPayload, RoutePlanPayload } from "@/lib/api-types";
import { CITIES, duration, num } from "@/lib/format";
import type { RoutePlanRequest, RouteStop } from "@/lib/types";

const WARNING: Record<string, string> = {
  INFEASIBLE: "Bu ayarlarla rota tamamlanamıyor",
  ARRIVAL_BELOW_TARGET: "Varışta hedeflenen şarjın altında kalınıyor",
  START_BELOW_RESERVE: "Başlangıç şarjı rezervin altında",
  ROAD_LEGS_ESTIMATED: "Bazı yol mesafeleri tahmini",
  CORRIDOR_WIDENED: "İstasyon bulmak için koridor genişletildi",
};

const CITY_OPTIONS = CITIES.map((c) => ({ value: c.id, label: c.name }));

/**
 * Şarj rota planı.
 * - GET /me/vehicles → araç listesi; buradaki `id`, planda `vehicleId` olur
 * - POST /routes/plan → duraklar, şarj süreleri, maliyet ve öneriler (her istek token harcar)
 */
export default function RoutePlanScreen() {
  const [q, setQ] = useState("");
  const vehicles = useApi<MyVehiclesPayload>(withQuery("/api/my-vehicles", { q }));
  const [vehicleId, setVehicleId] = useState("");
  const [from, setFrom] = useState("istanbul");
  const [to, setTo] = useState("ankara");
  const [startSoc, setStartSoc] = useState("80");
  const [arrivalSoc, setArrivalSoc] = useState("15");
  const [strategy, setStrategy] = useState<NonNullable<RoutePlanRequest["strategy"]>>("balanced");

  const [plan, setPlan] = useState<RoutePlanPayload | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  const options =
    vehicles.data?.data.map((v) => ({
      value: v.id,
      label: [v.nickname, `${v.brand} ${v.model} ${v.variant ?? ""}`.trim(), v.battery.usableKwh ? `${num(v.battery.usableKwh)} kWh` : null].filter(Boolean).join(" · "),
    })) ?? [];
  // Arama sonucu değişince listede olmayan bir araç seçili kalmasın.
  const selectedVehicle = options.some((o) => o.value === vehicleId) ? vehicleId : "";

  async function submit() {
    const origin = CITIES.find((c) => c.id === from)!;
    const destination = CITIES.find((c) => c.id === to)!;
    const body: RoutePlanRequest = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      vehicleId: selectedVehicle,
      startSoc: Number(startSoc),
      arrivalSoc: Number(arrivalSoc),
      chargeLimit: 80,
      strategy,
    };
    setPending(true);
    setError(null);
    setPlan(null);
    try {
      setPlan(await api<RoutePlanPayload>("/api/route-plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setPending(false);
    }
  }

  return (
    <ScrollScreen>
      <Section title="Araç" endpoint="GET /me/vehicles">
        <SearchField label="Araç listenizde ara" placeholder="Ör. Model 3" onSearch={setQ} />
        {vehicles.error ? (
          <ErrorBox error={vehicles.error} onRetry={vehicles.reload} />
        ) : vehicles.loading ? (
          <Loading />
        ) : options.length ? (
          <Select label="Araç" placeholder="Araç seçin" value={selectedVehicle} onChange={setVehicleId} options={options} />
        ) : (
          <Txt tone="muted">Araç bulunamadı. Listenize POST /me/vehicles ile katalogdan araç ekleyebilirsiniz.</Txt>
        )}
      </Section>

      <Section title="Rota" endpoint="POST /routes/plan">
        <Row>
          <Select label="Başlangıç" value={from} onChange={setFrom} options={CITY_OPTIONS} />
          <Select label="Varış" value={to} onChange={setTo} options={CITY_OPTIONS} />
        </Row>
        <Row>
          <Field label="Şu anki şarj (%)" keyboardType="number-pad" maxLength={3} value={startSoc} onChangeText={setStartSoc} />
          <Field label="Varışta en az (%)" keyboardType="number-pad" maxLength={3} value={arrivalSoc} onChangeText={setArrivalSoc} />
        </Row>
        <Segmented
          value={strategy}
          onChange={setStrategy}
          options={[
            { value: "balanced", label: "Dengeli" },
            { value: "fastest", label: "En hızlı" },
            { value: "cheapest", label: "En ucuz" },
          ]}
        />
        <Button title={pending ? "Hesaplanıyor…" : "Rota planla"} disabled={pending || !selectedVehicle || from === to || !startSoc || !arrivalSoc} onPress={submit} />
        {!selectedVehicle && options.length ? <Txt tone="muted">Planlamak için bir araç seçin.</Txt> : null}
        {from === to ? <Txt tone="muted">Farklı bir başlangıç ve varış seçin.</Txt> : null}
        {error ? <ErrorBox error={error} /> : null}
      </Section>

      {plan ? <PlanResult plan={plan} /> : null}
    </ScrollScreen>
  );
}

function PlanResult({ plan }: { plan: RoutePlanPayload }) {
  const t = plan.totals;
  return (
    <>
      <Section title={plan.feasible ? "Rota hazır" : "Rota tamamlanamıyor"}>
        <Card>
          <Txt variant="title">
            {num(Math.round(t.distanceKm))} km · {duration(t.totalMinutes)}
          </Txt>
          <Txt tone="muted">
            Sürüş {duration(t.driveMinutes)} · şarj {duration(t.chargeMinutes)} · varışta %{Math.round(plan.arrivalSoc)}
          </Txt>
          <Txt>
            Şarj maliyeti: {t.cost != null ? `${num(t.cost)} ${t.currency ?? ""}` : "—"}
            {t.costIncomplete ? " (bazı istasyonların fiyatı yok)" : ""}
          </Txt>
          {plan.warnings.map((w) => (
            <Txt key={w} tone={plan.feasible ? "muted" : "bad"}>
              {WARNING[w] ?? w}
            </Txt>
          ))}
        </Card>
        <Button secondary title="Google Haritalar'da aç" onPress={() => Linking.openURL(mapsUrl(plan))} />
      </Section>

      <Section title={`Duraklar (${plan.stops.length})`}>
        {plan.stops.length === 0 ? <Txt tone="muted">Şarj durağı gerekmiyor.</Txt> : null}
        {plan.stops.map((s) => (
          <StopCard key={s.station.id} stop={s} />
        ))}
      </Section>

      <Section title="Öneriler">
        <Card>
          <Txt>{plan.advice.summary}</Txt>
          {plan.advice.tips.map((tip) => (
            <Txt key={tip} tone="muted" style={styles.tip}>
              • {tip}
            </Txt>
          ))}
        </Card>
        <UsageNote usage={plan.usage} />
      </Section>
    </>
  );
}

function StopCard({ stop: s }: { stop: RouteStop }) {
  return (
    <Card>
      <View>
        <Txt variant="strong">
          {s.index + 1}. {s.station.name ?? s.station.externalId}
        </Txt>
        <Txt tone="muted">Rotanın {num(Math.round(s.station.distanceFromStartKm))}. kilometresi</Txt>
      </View>
      <Txt>
        %{Math.round(s.arrivalSoc)} → %{Math.round(s.departureSoc)} · {duration(s.chargeMinutes)} · {s.mode}
        {s.powerKw ? ` ${num(s.powerKw)} kW` : ""}
      </Txt>
      {s.cost != null ? (
        <Txt>
          {num(s.cost)} {s.currency ?? ""}
        </Txt>
      ) : null}
    </Card>
  );
}

/** Rotayı şarj duraklarıyla birlikte harita uygulamasında açar. */
function mapsUrl({ route, stops }: RoutePlanPayload) {
  const point = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`;
  const waypoints = stops.map((s) => point(s.station)).join("|");
  return withQuery("https://www.google.com/maps/dir/", { api: 1, origin: point(route.origin), destination: point(route.destination), waypoints });
}

const styles = StyleSheet.create({ tip: { paddingLeft: 4 } });
