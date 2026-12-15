import type { ProvidersPayload } from "@/lib/api-types";
import { handler } from "@/server/handler";
import { sarjag } from "@/server/sarjag";

/** GET /api/providers?region=TR|EU → GET /providers + GET /status (ikisi de ücretsiz) */
export const GET = handler(async ({ query }): Promise<ProvidersPayload> => {
  const region = query.get("region") === "EU" ? "EU" : "TR";
  // Durum bilgisi alınamazsa liste yine de gösterilir.
  const [providers, status] = await Promise.all([sarjag.providers(region), sarjag.apiStatus(region).catch(() => null)]);
  const health = new Map(status?.data.providers.map((p) => [p.id, p]));

  return {
    summary: status?.data.summary ?? null,
    data: providers.data.data.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      state: health.get(p.id)?.state ?? null,
      stations: health.get(p.id)?.stations ?? null,
    })),
  };
});
