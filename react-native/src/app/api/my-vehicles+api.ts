import type { MyVehiclesPayload } from "@/lib/api-types";
import { handler, text } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

/** GET /api/my-vehicles?q= → ŞarjApi hesabınızın araç listesi; id'ler rota planında kullanılır */
export const GET = handler(async ({ query }): Promise<MyVehiclesPayload> => {
  const { data, usage } = await sarjag.myVehicles({ q: text(query, "q"), pageSize: 100 });
  return { ...data, usage };
});
