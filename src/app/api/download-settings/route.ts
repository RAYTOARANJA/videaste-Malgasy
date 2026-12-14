import {NextResponse} from "next/server";
import {db} from "@/lib/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const {data, error} = await db()
      .from("download_page_settings")
      .select("background_type,background_url")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      backgroundType: data?.background_type || "color",
      backgroundUrl: data?.background_url || ""
    }, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  } catch {
    return NextResponse.json({error: "Réglages indisponibles"}, {
      status: 503,
      headers: {"Cache-Control": "no-store, private"}
    });
  }
}
