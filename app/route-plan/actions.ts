"use server";

import { sarjag, SarjagError, type Usage } from "@/lib/sarjag";
import type { RoutePlanResponse } from "@/lib/types";
import { CITIES } from "./cities";

export type PlanState =
  | { status: "idle" }
  | { status: "ok"; plan: RoutePlanResponse; usage: Usage }
  | { status: "error"; code: string; message: string };

/**
 * Server Action: form tarayıcıdan gönderilir ama POST /routes/plan isteği sunucuda, API anahtarıyla atılır.
 * Rota planı önbelleğe alınmaz; her gönderim token harcar. Gerçek bir uygulamada burada kendi
 * oturum / yetki kontrolünüzü ve kullanıcı başına sınır koymayı unutmayın.
 */
export async function planRoute(_prev: PlanState, form: FormData): Promise<PlanState> {
  const from = CITIES.find((c) => c.id === form.get("from"));
  const to = CITIES.find((c) => c.id === form.get("to"));
  const vehicleId = String(form.get("vehicleId") ?? "");
  if (!from || !to || from.id === to.id) return { status: "error", code: "VALIDATION_ERROR", message: "Farklı bir başlangıç ve varış seçin." };
  if (!vehicleId) return { status: "error", code: "VALIDATION_ERROR", message: "Bir araç seçin." };

  const strategy = form.get("strategy");
  try {
    const { data, usage } = await sarjag.planRoute({
      origin: { lat: from.lat, lng: from.lng },
      destination: { lat: to.lat, lng: to.lng },
      vehicleId,
      startSoc: Number(form.get("startSoc")) || 80,
      chargeLimit: Number(form.get("chargeLimit")) || 80,
      arrivalSoc: Number(form.get("arrivalSoc")) || 15,
      strategy: strategy === "fastest" || strategy === "cheapest" ? strategy : "balanced",
      autoConsumption: form.get("autoConsumption") === "on",
    });
    return { status: "ok", plan: data, usage };
  } catch (e) {
    if (e instanceof SarjagError) return { status: "error", code: e.code, message: e.message };
    throw e;
  }
}
