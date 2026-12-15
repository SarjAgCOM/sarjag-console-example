import type { StationsPayload } from "@/lib/api-types";
import { handler, pageOf, text } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

const PAGE_SIZE = 50;

/**
 * GET /api/providers/:provider/stations?city=&powerType=&country=&page=
 *
 * ŞarjApi markanın tüm istasyonlarını tek yanıtta döner. Liste sunucuda 10 dk önbellekte tutulur ve telefona
 * sayfa sayfa, yalnızca listede gösterilen alanlarla gönderilir; sayfa değiştirmek yeni token harcatmaz.
 */
export const GET = handler(async ({ query, params }): Promise<StationsPayload> => {
  const powerType = query.get("powerType");
  const { data, usage } = await sarjag.stations(params.provider, {
    city: text(query, "city"),
    powerType: powerType === "AC" || powerType === "DC" ? powerType : undefined,
    country: text(query, "country"),
  });
  const page = pageOf(query);

  return {
    providerName: data.provider.name,
    total: data.data.length,
    page,
    pageCount: Math.ceil(data.data.length / PAGE_SIZE),
    data: data.data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => ({
      id: s.externalId,
      name: s.name,
      city: s.location.city,
      district: s.location.district,
      available: s.summary.availableConnectors,
      total: s.summary.totalConnectors,
      maxPowerKw: s.summary.maxPowerKw,
      powerTypes: s.summary.powerTypes,
    })),
    usage,
  };
});
