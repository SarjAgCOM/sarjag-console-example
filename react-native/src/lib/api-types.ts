import type { ApiStatusResponse, Country, MyVehiclesResponse, PowerType, RoutePlanResponse, StationResponse, StatusResponse, VehiclesResponse } from "./types";

/**
 * Bu uygulamanın kendi `/api/...` adreslerinin yanıtları. Sunucu, ŞarjApi yanıtını telefona göndermeden
 * önce küçültür: ekranda gerekmeyen alanlar mobil veriyle taşınmaz.
 */

/** Token kullanımı (`X-Token-Cost`, `X-Token-Balance`). Önbellekten gelen yanıt token harcamaz. */
export interface Usage {
  cost: number | null;
  balance: number | null;
  cached: boolean;
}

type ProviderState = ApiStatusResponse["providers"][number]["state"];

export interface ProviderItem {
  id: string;
  name: string;
  description: string | null;
  /** GET /status alınamazsa null */
  state: ProviderState | null;
  stations: number | null;
}

/** GET /api/providers?region= */
export interface ProvidersPayload {
  data: ProviderItem[];
  summary: ApiStatusResponse["summary"] | null;
}

/** GET /api/countries */
export interface CountriesPayload {
  data: Country[];
}

export interface StationItem {
  id: string;
  name: string | null;
  city: string | null;
  district: string | null;
  available: number;
  total: number;
  maxPowerKw: number | null;
  powerTypes: PowerType[];
}

/** GET /api/providers/:provider/stations */
export interface StationsPayload {
  providerName: string;
  total: number;
  page: number;
  pageCount: number;
  data: StationItem[];
  usage: Usage;
}

/** GET /api/providers/:provider/stations/:stationId */
export type StationPayload = StationResponse & { usage: Usage };

/** GET /api/providers/:provider/status?id= */
export type StatusPayload = StatusResponse & { usage: Usage };

/** GET /api/vehicles */
export type VehiclesPayload = VehiclesResponse & { usage: Usage };

/** GET /api/my-vehicles */
export type MyVehiclesPayload = MyVehiclesResponse & { usage: Usage };

/** POST /api/route-plan */
export type RoutePlanPayload = RoutePlanResponse & { usage: Usage };
