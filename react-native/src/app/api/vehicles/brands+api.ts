import { handler } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

/** GET /api/vehicles/brands → araç markaları (ücretsiz) */
export const GET = handler(async () => (await sarjag.vehicleBrands()).data);
