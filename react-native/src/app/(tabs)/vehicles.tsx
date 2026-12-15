import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { ListScreen } from "@/components/screen";
import { Select } from "@/components/select";
import { Card, ErrorBox, Loading, SearchField, Txt, UsageNote } from "@/components/ui";
import { useApi, usePages, withQuery } from "@/lib/api";
import type { VehiclesPayload } from "@/lib/api-types";
import { num } from "@/lib/format";
import type { Vehicle, VehicleBrandsResponse } from "@/lib/types";

/**
 * Elektrikli araç kataloğu: GET /vehicles/brands (ücretsiz) + GET /vehicles?brand=&q=&page= (sayfa başına token).
 * Teknik veriler Open EV Data kaynaklıdır; yanıttaki `source` alanıyla uygulamanızda atıf verin.
 */
export default function VehiclesScreen() {
  const brands = useApi<VehicleBrandsResponse>("/api/vehicles/brands");
  const [brand, setBrand] = useState("");
  const [q, setQ] = useState("");
  // Katalog isteği token harcar: yalnızca marka ya da arama seçilince istenir.
  const list = usePages<VehiclesPayload>(brand || q ? withQuery("/api/vehicles", { brand, q }) : null);
  const source = list.first?.source;

  return (
    <ListScreen
      data={list.pages.flatMap((p) => p.data)}
      keyExtractor={(v) => v.id}
      onReload={list.reload}
      reloading={false}
      onEndReached={list.loadMore}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={
        <View style={styles.header}>
          <Select
            label="Marka"
            value={brand}
            onChange={setBrand}
            options={[{ value: "", label: "Tüm markalar" }, ...(brands.data?.data.map((b) => ({ value: b.name, label: `${b.name} (${b.vehicles})` })) ?? [])]}
          />
          <SearchField label="Model ara" placeholder="Ör. Model 3" onSearch={setQ} />
          {brands.error ? <ErrorBox error={brands.error} onRetry={brands.reload} /> : null}
          {list.first ? (
            <View>
              <Txt tone="muted">{num(list.first.total)} araç</Txt>
              <UsageNote usage={list.first.usage} />
            </View>
          ) : null}
        </View>
      }
      renderItem={({ item }) => <VehicleCard vehicle={item} />}
      ListEmptyComponent={
        list.loading || list.error ? undefined : <Txt tone="muted">{brand || q ? "Araç bulunamadı." : "Bir marka seçin ya da model arayın."}</Txt>
      }
      ListFooterComponent={
        list.error ? (
          <ErrorBox error={list.error} onRetry={list.retry} />
        ) : list.loading ? (
          <Loading />
        ) : source ? (
          <Txt variant="label" tone="brand" accessibilityRole="link" onPress={() => Linking.openURL(source.url)}>
            Veri kaynağı: {source.name} ({source.license})
          </Txt>
        ) : undefined
      }
    />
  );
}

function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  const specs = [
    v.battery.usableKwh != null ? `${num(v.battery.usableKwh)} kWh` : null,
    v.range.km != null ? `${num(v.range.km)} km${v.range.estimated ? " (tahmini)" : ""}` : null,
    v.consumption.kwhPer100km != null ? `${num(v.consumption.kwhPer100km)} kWh/100 km` : null,
  ].filter(Boolean);
  const charging = [
    v.charging.ac.maxPowerKw != null ? `AC ${num(v.charging.ac.maxPowerKw)} kW` : null,
    v.charging.dc?.maxPowerKw != null ? `DC ${num(v.charging.dc.maxPowerKw)} kW` : null,
  ].filter(Boolean);

  return (
    <Card>
      <Txt variant="strong">
        {v.brand} {v.model} {v.variant ?? ""}
      </Txt>
      {v.releaseYear ? <Txt tone="muted">{v.releaseYear}</Txt> : null}
      {specs.length ? <Txt>{specs.join(" · ")}</Txt> : null}
      {charging.length ? <Txt>{charging.join(" · ")}</Txt> : null}
    </Card>
  );
}

const styles = StyleSheet.create({ header: { gap: 12, paddingBottom: 4 } });
