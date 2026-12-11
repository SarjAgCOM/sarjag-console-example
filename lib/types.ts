/**
 * Şarjağ API v1 yanıt tipleri (ev-charging/v1 şeması).
 * Tam şema: https://console.sarjag.com/docs (yapay zeka araçları için: https://console.sarjag.com/llms-full.txt)
 */

export type ConnectorStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_ORDER" | "UNAVAILABLE" | "OFFLINE" | "UNKNOWN";
export type PowerType = "AC" | "DC";
/** Pazar: TR (Türkiye) ya da EU (Avrupa) */
export type Region = "TR" | "EU";

// ── Ülke ve marka ──

export interface Country {
  /** ISO-3166 alpha-2 */
  code: string;
  name: string;
  /** İstasyon sayısı (Türkiye için null) */
  stations: number | null;
}

export interface Provider {
  id: string;
  name: string;
  region: Region;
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

// ── İstasyon ──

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

/** Street View konum görseli. `imageUrl` anahtarsızdır; açmak için sonuna `&key=<Google Maps anahtarınız>` ekleyin. */
export interface StreetView {
  imageUrl: string;
  panoId: string | null;
  /** Kamera yönü (derece) */
  heading: number | null;
}

/** Yalnızca tek istasyon detayında gelen ek alanlar. */
export interface StationDetail extends Station {
  /** İstasyon fotoğrafları (https, en fazla 8). Linkten doğrudan yüklenir; fotoğraf yoksa boş dizi. */
  images: string[];
  streetView: StreetView | null;
  /** Yalnızca `?nearby=` verildiğinde. Harita verisi alınamazsa null. */
  nearby?: ({ radiusM: number } & Partial<Record<NearbyLayer, MapRecord[]>>) | null;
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

// ── Harita verisi ──

export type MapLayer = "parking" | "amenities" | "speed-limits" | "traffic-signs" | "radars" | "station-images";
/** İstasyon detayında `?nearby=` ile istenebilen katmanlar */
export type NearbyLayer = Exclude<MapLayer, "station-images">;

export type AmenityCategory = "CAFE" | "RESTAURANT" | "FAST_FOOD" | "MALL" | "MARKET" | "TOILET" | "PHARMACY" | "ATM";

/** Katmanlardaki ortak alanlar; katmana özgü alanlar (parkingType, category, speedLimit …) ek olarak gelir. */
export interface MapRecord {
  id: string;
  osmId?: string;
  name?: string | null;
  address?: string | null;
  lat?: number;
  lng?: number;
  provinceCode?: string | null;
  province?: string | null;
  district?: string | null;
  updatedAt?: string;
  /** Yalnızca station ya da lat+lng ile aramada: merkeze uzaklık (metre) */
  distanceM?: number;
  // parking
  parkingType?: string | null;
  access?: string | null;
  fee?: boolean | null;
  capacity?: number | null;
  // amenities
  category?: AmenityCategory;
  brand?: string | null;
  cuisine?: string | null;
  openingHours?: string | null;
  // speed-limits / traffic-signs / radars
  kind?: string;
  speedLimit?: number | null;
  [key: string]: unknown;
}

export interface MapResponse {
  layer: MapLayer;
  area: { kind: "all" | "radius" | "bbox" | "province"; [key: string]: unknown };
  station?: string;
  count: number;
  nextCursor: string | null;
  data: MapRecord[];
}

// ── Araçlar ──

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  variant: string | null;
  type: string;
  releaseYear: number | null;
  battery: { usableKwh: number | null };
  consumption: { kwhPer100km: number | null };
  /** estimated: true ise batarya ve tüketimden hesaplanmıştır */
  range: { km: number | null; estimated: boolean };
  charging: {
    voltage: number | null;
    ac: { ports: string[]; maxPowerKw: number | null; phases: number | null };
    dc: { ports: string[]; maxPowerKw: number | null; chargingCurve: unknown } | null;
  };
  images: string[];
  description: string | null;
  updatedAt: string;
}

/** Kullanıcının araç listesindeki araç (`/me/vehicles`). `id` rota planlamada `vehicleId` olarak kullanılır. */
export interface UserVehicle extends Vehicle {
  catalogId: string | null;
  custom: boolean;
  nickname: string | null;
}

export interface DataSource {
  name: string;
  url: string;
  license: string;
}

// ── Rota planı ──

export interface LatLng {
  lat: number;
  lng: number;
}

export interface StationRef {
  /** `provider:externalId` — preferredStationIds / excludedStationIds bu kimliği alır */
  id: string;
  provider: string;
  externalId: string;
  name: string | null;
  lat: number;
  lng: number;
  distanceFromStartKm: number;
  offsetKm: number;
  availability: string;
  availableConnectors: number | null;
  totalConnectors: number | null;
  maxPowerKw: number | null;
  dc: boolean;
  priceDcPerKwh: number | null;
  priceAcPerKwh: number | null;
  currency: string | null;
}

export interface RouteStop {
  index: number;
  station: StationRef;
  preferred: boolean;
  mode: PowerType;
  powerKw: number | null;
  legKm: number;
  arrivalSoc: number;
  departureSoc: number;
  energyKwh: number;
  gridKwh: number;
  chargeMinutes: number;
  pricePerKwh: number | null;
  cost: number | null;
  currency: string | null;
  score: number;
  risks: string[];
  alternatives: Array<StationRef & { score: number }>;
}

export interface RouteGap {
  fromKm: number;
  toKm: number;
  reason: "NO_STATION_IN_RANGE" | "PREFERRED_UNREACHABLE";
}

export interface RoutePlanRequest {
  origin: LatLng;
  destination: LatLng;
  /** Ara noktalar (şehir, adres; en fazla 5) */
  waypoints?: LatLng[];
  /** GET /me/vehicles yanıtındaki id */
  vehicleId: string;
  /** Aracın şu anki şarjı (%) */
  startSoc: number;
  chargeLimit?: number;
  arrivalSoc?: number;
  reserveSoc?: number;
  consumptionFactor?: number;
  consumptionKwhPer100km?: number;
  strategy?: "balanced" | "fastest" | "cheapest";
  autoConsumption?: boolean;
  corridorKm?: number;
  providers?: string[];
  preferredStationIds?: string[];
  excludedStationIds?: string[];
  favoredStationIds?: string[];
  ai?: boolean;
}

export interface RoutePlanResponse {
  feasible: boolean;
  route: {
    distanceKm: number;
    driveMinutes: number;
    /** [lng, lat] — sadeleştirilmiş geometri */
    geometry: Array<[number, number]>;
    source: string;
    origin: LatLng;
    destination: LatLng;
    waypoints: Array<LatLng & { distanceFromStartKm: number }>;
  };
  vehicle: {
    id: string;
    catalogId: string | null;
    nickname: string | null;
    brand: string;
    model: string;
    variant: string | null;
    batteryKwh: number;
    consumptionKwhPer100km: number;
    rangeKm: number;
    acMaxPowerKw: number | null;
    dcMaxPowerKw: number | null;
  };
  stops: RouteStop[];
  arrivalSoc: number;
  gaps: RouteGap[];
  coverageGaps: RouteGap[];
  totals: {
    distanceKm: number;
    driveMinutes: number;
    chargeMinutes: number;
    totalMinutes: number;
    energyKwh: number;
    gridKwh: number;
    cost: number | null;
    currency: string | null;
    costIncomplete: boolean;
  };
  warnings: string[];
  advice: {
    source: "gemini" | "rules";
    model: string | null;
    summary: string;
    stops: Array<{ stationId: string; reason: string }>;
    risks: string[];
    tips: string[];
    question: string;
    options: StationRef[];
  };
  stations: { considered: number; providers: string[]; unavailableProviders: string[] };
  generatedAt: string;
}

// ── Uç nokta yanıtları ──

export interface MeResponse {
  project: { id: string; name: string };
  tokens: { balance: number };
  rateLimit: { perMinute: number };
  /** Uç nokta başına token maliyetleri */
  pricing: {
    providers: number;
    stations: number;
    networkStationsPerProvider: number;
    stationDetail: number;
    statusPerStation: number;
    vehicles: number;
    vehicleDetail: number;
    routePlan: number;
    mapData: number;
    [key: string]: number;
  };
  usage30d: { requests: number; tokens: number };
}

export interface CountriesResponse {
  defaultCountry: string;
  regions: Array<{ id: Region; name: string; countries: Country[] }>;
  /** Yalnızca lat/lng ile */
  resolved?: { country: string | null; region: Region | null; supported: boolean };
}

export interface ProvidersResponse {
  count: number;
  data: Provider[];
}

export interface ApiStatusResponse {
  ok: boolean;
  checkedAt: string;
  api: boolean;
  dataSource: boolean;
  summary: { region: Region; country: string | null; providers: number; availableProviders: number; stations: number };
  providers: Array<{
    id: string;
    name: string;
    available: boolean;
    /** up: çalışıyor · degraded: liste geliyor ama canlı durum okunamıyor · down: ulaşılamıyor */
    state: "up" | "degraded" | "down";
    stations: number | null;
    connector: { status: ConnectorStatus; available: boolean; powerType: PowerType | null; maxPowerKw: number | null } | null;
    latencyMs: number | null;
  }>;
}

export interface NetworkStationsResponse {
  fetchedAt: string;
  region: Region;
  country: string | null;
  count: number;
  providers: Array<{ id: string; name: string; region: Region; ok: boolean; count: number; fetchedAt: string | null; error: { code: string; message: string } | null }>;
  data: Station[];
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
  data: StationDetail;
}

export interface StatusResponse {
  provider: string;
  fetchedAt: string;
  count: number;
  data: StationStatus[];
  errors: ResponseError[];
}

export interface VehicleBrandsResponse {
  count: number;
  data: Array<{ name: string; vehicles: number }>;
  source: DataSource;
}

export interface Paged<T> {
  count: number;
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  data: T[];
  source: DataSource;
}

export type VehiclesResponse = Paged<Vehicle>;
export type MyVehiclesResponse = Paged<UserVehicle>;

export interface VehicleResponse {
  data: Vehicle;
  source: DataSource;
}

export interface MyVehicleResponse {
  data: UserVehicle;
  source?: DataSource;
}
