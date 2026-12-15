import { Tabs } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Platform } from "react-native";

/** iOS'ta SF Symbols, Android ve web'de Material Symbols. */
const icon = (name: SymbolViewProps["name"]) =>
  function TabIcon({ color }: { color: SymbolViewProps["tintColor"] }) {
    return <SymbolView name={name} tintColor={color} size={24} />;
  };

export default function TabsLayout() {
  return (
    // Web'de varsayılan yükseklik etiketlerin altını kırpar; telefonda yükseklik güvenli alana göre ayarlanır.
    <Tabs screenOptions={{ tabBarStyle: Platform.OS === "web" ? { height: 58 } : undefined }}>
      <Tabs.Screen name="index" options={{ title: "Şarj ağları", tabBarIcon: icon({ ios: "bolt.fill", android: "bolt", web: "bolt" }) }} />
      <Tabs.Screen name="vehicles" options={{ title: "Araçlar", tabBarIcon: icon({ ios: "car.fill", android: "directions_car", web: "directions_car" }) }} />
      <Tabs.Screen name="route-plan" options={{ title: "Rota planı", tabBarIcon: icon({ ios: "map.fill", android: "route", web: "route" }) }} />
    </Tabs>
  );
}
