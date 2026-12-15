import type { ReactNode } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, type FlatListProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Alt kenarda sistem çubuğunun altında kalmayan, klavyeye göre kayan sayfa. */
export function ScrollScreen({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, styles.sections, { paddingBottom: bottom + 24 }]}
    >
      {children}
    </ScrollView>
  );
}

type ListScreenProps<T> = Omit<FlatListProps<T>, "refreshControl" | "contentContainerStyle"> & { onReload: () => void; reloading: boolean };

/** Aşağı çekince yenilenen liste. */
export function ListScreen<T>({ onReload, reloading, ...props }: ListScreenProps<T>) {
  const { bottom } = useSafeAreaInsets();
  return (
    <FlatList
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={reloading} onRefresh={onReload} />}
      {...props}
      contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, width: "100%", maxWidth: 720, alignSelf: "center" },
  sections: { gap: 24 },
});
