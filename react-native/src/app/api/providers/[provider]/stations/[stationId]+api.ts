import type { StationPayload } from "@/lib/api-types";
import { handler } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

/** GET /api/providers/:provider/stations/:stationId?nearby=1 → soketler, fiyatlar, fotoğraflar; nearby=1 ile 500 m çevresi */
export const GET = handler(async ({ query, params }): Promise<StationPayload> => {
  const { data, usage } = await sarjag.station(params.provider, params.stationId, query.get("nearby") === "1" ? ["amenities", "parking"] : []);
  return { ...data, usage };
});
