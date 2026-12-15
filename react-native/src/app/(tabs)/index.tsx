import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ListScreen } from "@/components/screen";
import { Badge, Card, ErrorBox, Loading, Segmented, Txt } from "@/components/ui";
import { useApi, withQuery } from "@/lib/api";
import type { ProviderItem, ProvidersPayload } from "@/lib/api-types";
import { num } from "@/lib/format";
import type { Region } from "@/lib/types";

const STATE = {
  up: { label: "Çalışıyor", tone: "ok" },
  degraded: { label: "Kısmen (canlı durum yok)", tone: "busy" },
  down: { label: "Ulaşılamıyor", tone: "bad" },
} as const;

/** Şarj ağları ve çalışma durumları: GET /providers + GET /status (ücretsiz). */
export default function ProvidersScreen() {
  const [region, setRegion] = useState<Region>("TR");
  const { data, error, loading, reload } = useApi<ProvidersPayload>(withQuery("/api/providers", { region }));

  return (
    <ListScreen
      data={data?.data ?? []}
      keyExtractor={(p) => p.id}
      onReload={reload}
      reloading={loading && !!data}
      ListHeaderComponent={
        <View style={styles.header}>
          <Segmented
            value={region}
            onChange={setRegion}
            options={[
              { value: "TR", label: "Türkiye" },
              { value: "EU", label: "Avrupa" },
            ]}
          />
          {data?.summary ? (
            <Txt tone="muted">
              {data.summary.availableProviders} / {data.summary.providers} marka çalışıyor · {num(data.summary.stations)} istasyon
            </Txt>
          ) : null}
        </View>
      }
      renderItem={({ item }) => <ProviderCard provider={item} region={region} />}
      ListEmptyComponent={error ? <ErrorBox error={error} onRetry={reload} /> : loading ? <Loading /> : <Txt tone="muted">Marka bulunamadı.</Txt>}
    />
  );
}

function ProviderCard({ provider: p, region }: { provider: ProviderItem; region: Region }) {
  return (
    <Link href={{ pathname: "/providers/[provider]", params: { provider: p.id, name: p.name, region } }} asChild>
      <Pressable accessibilityRole="link">
        <Card>
          <Txt variant="strong">{p.name}</Txt>
          {p.state ? (
            <View style={styles.row}>
              <Badge {...STATE[p.state]} />
              {p.stations != null ? (
                <Txt variant="label" tone="muted">
                  {num(p.stations)} istasyon
                </Txt>
              ) : null}
            </View>
          ) : null}
          {p.description ? (
            <Txt tone="muted" numberOfLines={2}>
              {p.description}
            </Txt>
          ) : null}
        </Card>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  header: { gap: 10 },
  row: { flexDirection: "row", gap: 12 },
});
