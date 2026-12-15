import type { VehiclesPayload } from "@/lib/api-types";
import { handler, pageOf, text } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

/** GET /api/vehicles?brand=&q=&page= → elektrikli araç kataloğu */
export const GET = handler(async ({ query }): Promise<VehiclesPayload> => {
  const { data, usage } = await sarjag.vehicles({ brand: text(query, "brand"), q: text(query, "q"), page: pageOf(query), pageSize: 24 });
  return { ...data, usage };
});
