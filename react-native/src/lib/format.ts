import type { ConnectorStatus } from "./types";

export const num = (n: number) => n.toLocaleString("tr-TR");

export const time = (iso: string) => new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

export const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} sa ${Math.round(min % 60)} dk` : `${Math.round(min)} dk`);

export const CONNECTOR_STATUS: Record<ConnectorStatus, { label: string; tone: "ok" | "busy" | "bad" | "muted" }> = {
  AVAILABLE: { label: "Müsait", tone: "ok" },
  OCCUPIED: { label: "Dolu", tone: "busy" },
  RESERVED: { label: "Rezerve", tone: "busy" },
  OUT_OF_ORDER: { label: "Arızalı", tone: "bad" },
  UNAVAILABLE: { label: "Kullanılamaz", tone: "bad" },
  OFFLINE: { label: "Çevrim dışı", tone: "muted" },
  UNKNOWN: { label: "Bilinmiyor", tone: "muted" },
};

/** Hazır noktalar. Gerçek uygulamada adres arama (geocoding) ya da cihaz konumu kullanın. */
export const CITIES = [
  { id: "istanbul", name: "İstanbul", lat: 41.0082, lng: 28.9784 },
  { id: "ankara", name: "Ankara", lat: 39.9334, lng: 32.8597 },
  { id: "izmir", name: "İzmir", lat: 38.4237, lng: 27.1428 },
  { id: "bursa", name: "Bursa", lat: 40.1885, lng: 29.061 },
  { id: "antalya", name: "Antalya", lat: 36.8969, lng: 30.7133 },
  { id: "konya", name: "Konya", lat: 37.8746, lng: 32.4932 },
  { id: "eskisehir", name: "Eskişehir", lat: 39.7767, lng: 30.5206 },
  { id: "samsun", name: "Samsun", lat: 41.2867, lng: 36.33 },
  { id: "trabzon", name: "Trabzon", lat: 41.0027, lng: 39.7168 },
  { id: "kayseri", name: "Kayseri", lat: 38.7205, lng: 35.4826 },
];
