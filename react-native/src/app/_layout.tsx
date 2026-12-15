import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useNavigationTheme } from "@/lib/theme";

export default function RootLayout() {
  return (
    <ThemeProvider value={useNavigationTheme()}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="providers/[provider]/index" options={{ title: "İstasyonlar" }} />
        <Stack.Screen name="providers/[provider]/stations/[stationId]" options={{ title: "İstasyon" }} />
      </Stack>
    </ThemeProvider>
  );
}
