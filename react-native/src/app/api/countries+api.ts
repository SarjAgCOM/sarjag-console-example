import type { CountriesPayload } from "@/lib/api-types";
import { handler } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

/** GET /api/countries → istasyonu olan Avrupa ülkeleri (ücretsiz) */
export const GET = handler(async (): Promise<CountriesPayload> => {
  const { data } = await sarjag.countries();
  return { data: data.regions.find((r) => r.id === "EU")?.countries ?? [] };
});
