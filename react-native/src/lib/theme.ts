import { DarkTheme, DefaultTheme } from "expo-router";
import { useSyncExternalStore } from "react";
import { Appearance, Platform } from "react-native";

const light = {
  bg: "#ffffff",
  fg: "#0f172a",
  muted: "#64748b",
  line: "#e2e8f0",
  soft: "#f8fafc",
  brand: "#2563eb",
  onBrand: "#ffffff",
  ok: "#16a34a",
  busy: "#d97706",
  bad: "#dc2626",
};

const dark: typeof light = {
  bg: "#0b1220",
  fg: "#e2e8f0",
  muted: "#94a3b8",
  line: "#1e293b",
  soft: "#111a2e",
  brand: "#60a5fa",
  onBrand: "#0b1220",
  ok: "#22c55e",
  busy: "#f59e0b",
  bad: "#f87171",
};

export type Colors = typeof light;

function subscribe(onChange: () => void) {
  const subscription = Appearance.addChangeListener(onChange);
  return () => subscription.remove();
}

/**
 * React Native'in `useColorScheme`'i yerine: web'de sayfa sunucuda açık temayla üretilir, ilk render'ın
 * aynı olması gerekir; tarayıcının tercihi hemen ardından uygulanır. Telefonda davranış aynıdır.
 */
const useIsDark = () => useSyncExternalStore(subscribe, Appearance.getColorScheme, () => "light") === "dark";

/** Cihazın açık / koyu tercihine göre renkler. */
export const useColors = (): Colors => (useIsDark() ? dark : light);

/** Aynı renkleri başlık ve sekme çubuğuna uygular. */
export function useNavigationTheme() {
  const isDark = useIsDark();
  const c = isDark ? dark : light;
  const base = isDark ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, primary: c.brand, background: c.bg, card: c.bg, text: c.fg, border: c.line } };
}

export const MONO = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, Menlo, monospace" });
