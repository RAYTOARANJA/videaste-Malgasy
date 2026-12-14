import {NextRequest, NextResponse} from "next/server";
import {admin, db} from "@/lib/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const types = new Set(["color", "image", "video", "youtube", "vimeo"]);

function validHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && value.length <= 2048;
  } catch {
    return false;
  }
}

export async function GET() {
  if (!(await admin())) return NextResponse.json({error: "Non autorisé"}, {status: 401});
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
    }, {headers: {"Cache-Control": "no-store, private"}});
  } catch {
    return NextResponse.json({error: "Impossible de charger les réglages."}, {status: 503});
  }
}

export async function PUT(req: NextRequest) {
  if (!(await admin())) return NextResponse.json({error: "Non autorisé"}, {status: 401});

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({error: "Données invalides."}, {status: 400});
  }

  const backgroundType = String(body?.backgroundType || "");
  const backgroundUrl = String(body?.backgroundUrl || "").trim();

  if (!types.has(backgroundType)) {
    return NextResponse.json({error: "Type de fond invalide."}, {status: 400});
  }
  if (backgroundType !== "color" && !validHttpUrl(backgroundUrl)) {
    return NextResponse.json({error: "Saisis une URL HTTP ou HTTPS valide."}, {status: 400});
  }

  const {error} = await db().from("download_page_settings").upsert({
    id: 1,
    background_type: backgroundType,
    background_url: backgroundType === "color" ? "" : backgroundUrl,
    updated_at: new Date().toISOString()
  }, {onConflict: "id"});

  if (error) {
    console.error("[download-page-settings]", error);
    return NextResponse.json({error: "Enregistrement impossible."}, {status: 503});
  }

  return NextResponse.json({ok: true});
}
