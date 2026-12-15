import { NextResponse, type NextRequest } from "next/server";
import { SarjagError, sarjag } from "@/lib/sarjag";

/**
 * GET /api/status?provider=zes&ids=A,B
 *
 * Tarayıcıdaki bileşenler için küçük bir proxy: API anahtarı sunucuda kalır,
 * istemci yalnızca bu uygulamanın kendi uç noktasını çağırır.
 * Gerçek bir uygulamada burada kendi oturum / yetki kontrolünüzü de yapın.
 */
export async function GET(req: NextRequest) {
  const provider = req.nextUrl.searchParams.get("provider");
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!provider || !ids.length) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "provider ve ids zorunlu" } }, { status: 400 });
  }
  if (ids.length > 50) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "En fazla 50 istasyon" } }, { status: 400 });
  }

  try {
    const { data, usage } = await sarjag.status(provider, ids);
    return NextResponse.json({ ...data, usage });
  } catch (e) {
    if (e instanceof SarjagError) {
      return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status || 502 });
    }
    throw e;
  }
}
