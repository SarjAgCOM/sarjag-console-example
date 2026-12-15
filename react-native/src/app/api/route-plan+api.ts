import type { RoutePlanPayload } from "@/lib/api-types";
import type { RoutePlanRequest } from "@/lib/types";
import { handler } from "@/server/handler";
import { SarjagError, sarjag } from "@/server/sarjag";

/** POST /api/route-plan → şarj duraklarıyla rota planı. Önbelleksiz: her çağrı token harcar. */
export const POST = handler(async ({ request }): Promise<RoutePlanPayload> => {
  const body = (await request.json().catch(() => null)) as Partial<RoutePlanRequest> | null;
  if (!body?.origin || !body.destination || !body.vehicleId || body.startSoc === undefined) {
    throw new SarjagError(400, "VALIDATION_ERROR", "origin, destination, vehicleId ve startSoc zorunlu");
  }
  // Gövdeyi olduğu gibi iletmek yerine yalnızca bu uygulamanın kullandığı alanları geçiriyoruz; değerleri API doğrular.
  const { origin, destination, vehicleId, startSoc, chargeLimit, arrivalSoc, strategy, autoConsumption } = body;
  const { data, usage } = await sarjag.planRoute({ origin, destination, vehicleId, startSoc, chargeLimit, arrivalSoc, strategy, autoConsumption });
  return { ...data, usage };
});
