import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, Linking, ScrollView, StyleSheet, View } from "react-native";
import { ScrollScreen } from "@/components/screen";
import { Badge, Button, Card, ErrorBox, Loading, Section, Txt, UsageNote } from "@/components/ui";
import { useApi, withQuery } from "@/lib/api";
import type { StationPayload, StatusPayload } from "@/lib/api-types";
import { CONNECTOR_STATUS, num, time } from "@/lib/format";
import { useColors } from "@/lib/theme";
import type { Connector, MapRecord } from "@/lib/types";

/**
 * Tek istasyon: GET /providers/:provider/stations/:stationId
 * Anlık durum ve çevredeki noktalar ek token harcadığı için yalnızca düğmeye basılınca istenir.
 */
export default function StationScreen() {
  const { provider, stationId } = useLocalSearchParams<{ provider: string; stationId: string }>();
  const base = `/api/providers/${encodeURIComponent(provider)}`;
  const detail = `${base}/stations/${encodeURIComponent(stationId)}`;

  const station = useApi<StationPayload>(detail);
  const [liveOn, setLiveOn] = useState(false);
  const live = useApi<StatusPayload>(liveOn ? withQuery(`${base}/status`, { id: stationId }) : null);
  const [nearbyOn, setNearbyOn] = useState(false);
  const nearby = useApi<StationPayload>(nearbyOn ? withQuery(detail, { nearby: 1 }) : null);

  if (station.error) {
    return (
      <ScrollScreen>
        <ErrorBox error={station.error} onRetry={station.reload} />
      </ScrollScreen>
    );
  }
  if (!station.data) return <Loading />;

  const s = station.data.data;
  const { latitude, longitude } = s.location;
  const status = live.data?.data[0];
  const liveStatus = new Map(status?.connectors.map((c) => [c.uid, c.status]));

  return (
    <ScrollScreen>
      <View style={styles.head}>
        <Txt variant="title">{s.name ?? s.externalId}</Txt>
        <Txt tone="muted">
          {[station.data.provider.name, s.location.address ?? [s.location.district, s.location.city].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
        </Txt>
        {latitude != null && longitude != null ? (
          <Button
            secondary
            title="Yol tarifi al"
            onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`)}
          />
        ) : null}
      </View>

      <Section title="Soketler" endpoint="GET /providers/:provider/status">
        <Button
          title={live.loading ? "Yükleniyor…" : status ? "Anlık durumu yenile" : "Anlık durumu getir"}
          disabled={live.loading}
          onPress={() => (liveOn ? live.reload() : setLiveOn(true))}
        />
        {live.error ? <ErrorBox error={live.error} /> : null}
        {status ? (
          <View>
            <Txt>
              {status.available} / {status.total} soket müsait · {time(status.fetchedAt)}
            </Txt>
            {live.data ? <UsageNote usage={live.data.usage} /> : null}
          </View>
        ) : live.data?.errors.length ? (
          <Txt tone="bad">{live.data.errors.map((e) => e.message).join(" · ")}</Txt>
        ) : null}
        {s.connectors.map((c) => (
          <ConnectorCard key={c.uid} connector={{ ...c, status: liveStatus.get(c.uid) ?? c.status }} />
        ))}
      </Section>

      {s.images.length ? (
        <Section title="Fotoğraflar">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gallery}>
            {s.images.map((uri) => (
              <Photo key={uri} uri={uri} name={s.name} />
            ))}
          </ScrollView>
        </Section>
      ) : null}

      <Section title="Çevrede (500 m)" endpoint="?nearby=amenities,parking">
        {nearby.error ? (
          <ErrorBox error={nearby.error} onRetry={nearby.reload} />
        ) : nearby.data?.data.nearby ? (
          <>
            <NearbyList title="İhtiyaç noktaları" items={nearby.data.data.nearby.amenities ?? []} />
            <NearbyList title="Otoparklar" items={nearby.data.data.nearby.parking ?? []} />
          </>
        ) : nearby.data ? (
          <Txt tone="muted">Harita verisi alınamadı.</Txt>
        ) : (
          <Button
            secondary
            title={nearby.loading ? "Yükleniyor…" : "Kafe, market, WC ve otoparkları getir"}
            disabled={nearby.loading}
            onPress={() => setNearbyOn(true)}
          />
        )}
      </Section>

      <UsageNote usage={station.data.usage} />
    </ScrollScreen>
  );
}

function ConnectorCard({ connector: c }: { connector: Connector }) {
  const status = CONNECTOR_STATUS[c.status] ?? CONNECTOR_STATUS.UNKNOWN;
  return (
    <Card>
      <View style={styles.connector}>
        <Txt variant="strong">
          {c.standard}
          {c.maxPowerKw ? ` · ${num(c.maxPowerKw)} kW` : ""} {c.powerType ?? ""}
        </Txt>
        <Badge {...status} />
      </View>
      {c.price?.energyPerKwh != null ? (
        <Txt>
          {num(c.price.energyPerKwh)} {c.price.currency}/kWh
        </Txt>
      ) : null}
      <Txt variant="mono" tone="muted">
        {c.evseId ?? c.code ?? c.uid}
      </Txt>
    </Card>
  );
}

function Photo({ uri, name }: { uri: string; name: string | null }) {
  const c = useColors();
  return <Image source={{ uri }} accessibilityLabel={name ?? "İstasyon fotoğrafı"} style={[styles.photo, { backgroundColor: c.soft }]} />;
}

function NearbyList({ title, items }: { title: string; items: MapRecord[] }) {
  return (
    <Card>
      <Txt variant="strong">{title}</Txt>
      {items.length === 0 ? <Txt tone="muted">Kayıt yok.</Txt> : null}
      {items.slice(0, 8).map((r) => (
        <Txt key={r.id}>
          {r.name ?? r.category ?? r.parkingType ?? "İsimsiz"}
          <Txt tone="muted">
            {r.fee != null ? (r.fee ? " · ücretli" : " · ücretsiz") : ""}
            {r.distanceM != null ? ` · ${Math.round(r.distanceM)} m` : ""}
          </Txt>
        </Txt>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { gap: 8 },
  connector: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  gallery: { gap: 10 },
  photo: { width: 240, height: 180 },
});
