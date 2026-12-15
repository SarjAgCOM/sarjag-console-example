import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColors } from "@/lib/theme";
import { Button, Field, Txt } from "./ui";

export interface Option {
  value: string;
  label: string;
}

/** Tam ekran, aranabilir seçim listesi. React Native'de yerleşik <select> yoktur. */
export function Select({
  label,
  placeholder = "Seçin",
  options,
  value,
  onChange,
}: {
  label: string;
  placeholder?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = options.find((o) => o.value === value);
  const needle = search.trim().toLocaleLowerCase("tr-TR");
  const visible = needle ? options.filter((o) => o.label.toLocaleLowerCase("tr-TR").includes(needle)) : options;

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  return (
    <View>
      <Txt variant="label" tone="muted" style={styles.label}>
        {label}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        onPress={() => setOpen(true)}
        style={[styles.trigger, { borderColor: c.line, backgroundColor: c.bg }]}
      >
        <Txt numberOfLines={1} tone={selected ? "fg" : "muted"} style={styles.fill}>
          {selected?.label ?? placeholder}
        </Txt>
        <Txt tone="muted">▾</Txt>
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={[styles.fill, { backgroundColor: c.bg }]}>
          <View style={styles.header}>
            <Txt variant="strong">{label}</Txt>
            <Button secondary title="Kapat" onPress={close} />
          </View>
          {options.length > 8 ? (
            <View style={styles.search}>
              <Field placeholder="Ara" value={search} onChangeText={setSearch} />
            </View>
          ) : null}
          <FlatList
            data={visible}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === value }}
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                style={({ pressed }) => [styles.option, { borderColor: c.line, backgroundColor: pressed ? c.soft : c.bg }]}
              >
                <Txt tone={item.value === value ? "brand" : "fg"}>{item.label}</Txt>
              </Pressable>
            )}
            ListEmptyComponent={
              <Txt tone="muted" style={styles.empty}>
                Sonuç yok.
              </Txt>
            }
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  label: { marginBottom: 4 },
  trigger: { minHeight: 44, borderWidth: 1, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  search: { paddingHorizontal: 16, paddingBottom: 12 },
  option: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  empty: { padding: 16 },
});
