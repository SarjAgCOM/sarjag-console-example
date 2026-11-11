/**
 * Şarjağ API v1 yanıt tipleri (ev-charging/v1 şeması).
 * Tam şema: Şarjağ Console → Dokümantasyon.
 */

export type ConnectorStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_ORDER" | "UNAVAILABLE" | "OFFLINE" | "UNKNOWN";
export type PowerType = "AC" | "DC";

export interface Provider {
  id: string;
  name: string;
  website: string | null;
  logoUrl: string | null;
  description: string | null;
}

export interface ProviderInfo {
  id: string;
  name: string;
  country: string;
  source: string;
  via: string | null;
}

export interface GeoLocation {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  district: string | null;
  city: string | null;
  postalCode: string | null;
  country: string | null;
}

export interface Price {
  currency: string;
  powerType: PowerType | null;
  energyPerKwh: number | null;
  timePerMinute: number | null;
  parkingPerMinute: number | null;
  sessionFee: number | null;
  vatIncluded: boolean | null;
  audience: "MEMBER" | "GUEST" | "ALL";
  label: string | null;
  tariffId: string | null;
}

export interface Connector {
  uid: string;
  externalId: string | null;
  evseId: string | null;
  code: string | null;
  standard: string;
  standardRaw: string | null;
  powerType: PowerType | null;
  maxPowerKw: number | null;
  status: ConnectorStatus;
  ocppStatus: string | null;
  providerStatus: string | null;
  price: Price | null;
}

export interface Station {
  uid: string;
  provider: string;
  externalId: string;
  code: string | null;
  name: string | null;
  operator: string | null;
  access: string;
  isRoaming: boolean | null;
  location: GeoLocation;
  summary: {
    totalConnectors: number;
    availableConnectors: number;
    occupiedConnectors: number;
    outOfServiceConnectors: number;
    maxPowerKw: number | null;
    powerTypes: PowerType[];
    standards: string[];
  };
  connectors: Connector[];
  prices: Price[];
  updatedAt: string | null;
}

export interface StationStatus {
  uid: string;
  provider: string;
  externalId: string;
  fetchedAt: string;
  available: number;
  total: number;
  connectors: Array<Pick<Connector, "uid" | "evseId" | "powerType" | "maxPowerKw" | "status" | "ocppStatus" | "providerStatus">>;
}

export interface ResponseError {
  ref: string | null;
  code: string;
  message: string;
}

// ── Uç nokta yanıtları ──

export interface ProvidersResponse {
  count: number;
  data: Provider[];
}

export interface StationsResponse {
  provider: ProviderInfo;
  fetchedAt: string;
  count: number;
  data: Station[];
}

export interface StationResponse {
  provider: ProviderInfo;
  fetchedAt: string;
  data: Station;
}

export interface StatusResponse {
  provider: string;
  fetchedAt: string;
  count: number;
  data: StationStatus[];
  errors: ResponseError[];
}

export interface MeResponse {
  project: { id: string; name: string };
  tokens: { balance: number };
  rateLimit: { perMinute: number };
  pricing: { providers: number; stations: number; stationDetail: number; statusPerStation: number };
  usage30d: { requests: number; tokens: number };
}
