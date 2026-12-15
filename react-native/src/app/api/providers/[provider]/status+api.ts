import type { StatusPayload } from "@/lib/api-types";
import { handler, text } from "@/server/handler";
import { SarjagError, sarjag } from "@/server/sarjag";

/** GET /api/providers/:provider/status?id= → istasyonun anlık soket durumu. Önbelleksiz: her çağrı token harcar. */
export const GET = handler(async ({ query, params }): Promise<StatusPayload> => {
  const id = text(query, "id");
  if (!id) throw new SarjagError(400, "VALIDATION_ERROR", "id zorunlu");
  const { data, usage } = await sarjag.status(params.provider, [id]);
  return { ...data, usage };
});
