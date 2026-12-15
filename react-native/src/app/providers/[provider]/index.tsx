import { Link, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ListScreen } from "@/components/screen";
import { Select } from "@/components/select";
import { Card, ErrorBox, Loading, SearchField, Segmented, Txt, UsageNote } from "@/components/ui";
import { useApi, usePages, withQuery } from "@/lib/api";
import type { CountriesPayload, StationItem, StationsPayload } from "@/lib/api-types";
import { num } from "@/lib/format";
import type { PowerType } from "@/lib/types";

/**
 * Bir markanın istasyonları: GET /providers/:provider/stations?city=&powerType=&country=
 * Liste sunucuda 10 dk önbelleklenir; aynı filtreyle tekrar açmak ve aşağı kaydırmak yeni token harcatmaz.
 */
export default function StationsScreen() {
  const { provider, name, region } = useLocalSearchParams<{ provider: string; name?: string; region?: string }>();
  const [city, setCity] = useState("");
  const [powerType, setPowerType] = useState<PowerType | "">("");
  const [country, setCountry] = useState("");

  // Avrupa markaları birden çok ülkede istasyon işletir; ülke filtresi yalnızca onlarda gösterilir.
  const isEurope = region === "EU";
  const countries = useApi<CountriesPayload>(isEurope ? "/api/countries" : null);
  const list = usePages<StationsPayload>(withQuery(`/api/providers/${encodeURIComponent(provider)}/stations`, { city, powerType, country }));

  return (
    <>
      <Stack.Screen options={{ title: list.first?.providerName ?? name ?? provider }} />
      <ListScreen
        data={list.pages.flatMap((p) => p.data)}
        keyExtractor={(s) => s.id}
        onReload={list.reload}
        reloading={false}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <View style={styles.header}>
            {isEurope ? (
              <Select
                label="Ülke"
                value={country}
                onChange={setCountry}
                options={[{ value: "", label: "Tüm ülkeler" }, ...(countries.data?.data.map((c) => ({ value: c.code, label: c.name })) ?? [])]}
              />
            ) : null}
            <SearchField label="Şehir" placeholder={isEurope ? "Ör. Oslo" : "Ör. İstanbul"} onSearch={setCity} />
            <Segmented
              value={powerType}
              onChange={setPowerType}
              options={[
                { value: "", label: "AC + DC" },
                { value: "AC", label: "AC" },
                { value: "DC", label: "DC" },
              ]}
            />
            {list.first ? (
              <View>
                <Txt tone="muted">{num(list.first.total)} istasyon</Txt>
                <UsageNote usage={list.first.usage} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => <StationCard provider={provider} station={item} />}
        ListEmptyComponent={list.loading || list.error ? undefined : <Txt tone="muted">Bu filtreyle istasyon bulunamadı.</Txt>}
        ListFooterComponent={list.error ? <ErrorBox error={list.error} onRetry={list.retry} /> : list.loading ? <Loading /> : undefined}
      />
    </>
  );
}

function StationCard({ provider, station: s }: { provider: string; station: StationItem }) {
  return (
    <Link href={{ pathname: "/providers/[provider]/stations/[stationId]", params: { provider, stationId: s.id } }} asChild>
      <Pressable accessibilityRole="link">
        <Card>
          <Txt variant="strong">{s.name ?? s.id}</Txt>
          <Txt tone="muted">{[s.district, s.city].filter(Boolean).join(", ") || "Konum bilgisi yok"}</Txt>
          <Txt variant="label">
            {s.available} / {s.total} müsait{s.maxPowerKw ? ` · ${num(s.maxPowerKw)} kW` : ""}
            {s.powerTypes.length ? ` · ${s.powerTypes.join(" + ")}` : ""}
          </Txt>
        </Card>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({ header: { gap: 12, paddingBottom: 4 } });
