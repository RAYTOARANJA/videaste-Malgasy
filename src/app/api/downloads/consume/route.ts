import {NextRequest, NextResponse} from "next/server";
import {db, hash} from "@/lib/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin || (() => {
    try { return new URL(origin).origin !== req.nextUrl.origin; }
    catch { return true; }
  })()) return response({error: "Requête non autorisée."}, 403);

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    return response({error: "La vérification anti-robot n'est pas configurée sur le serveur."}, 503);
  }

  let body: any;
  try { body = await req.json(); }
  catch { return response({error: "Requête invalide."}, 400); }

  const token = String(body?.token || "");
  const linkId = String(body?.linkId || "");
  const turnstileToken = String(body?.turnstileToken || "");
  const mode = String(body?.mode || "paid");
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) ||
      !/^[0-9a-f-]{36}$/i.test(linkId) ||
      turnstileToken.length < 20 || turnstileToken.length > 2048 ||
      !["paid", "free"].includes(mode)) {
    return response({error: "Données de vérification invalides."}, 400);
  }

  const verification = new URLSearchParams();
  verification.set("secret", secret);
  verification.set("response", turnstileToken);
  const remoteIp = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (remoteIp) verification.set("remoteip", remoteIp);

  let challenge: any;
  try {
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {"Content-Type": "application/x-www-form-urlencoded"},
      body: verification.toString(),
      cache: "no-store"
    });
    if (!result.ok) return response({error: "Le service de vérification est momentanément indisponible."}, 503);
    challenge = await result.json();
  } catch {
    return response({error: "Impossible de contacter le service de vérification."}, 503);
  }

  if (challenge?.success !== true ||
      challenge?.action !== "download" ||
      challenge?.hostname !== req.nextUrl.hostname) {
    return response({error: "Vérification anti-robot refusée. Réessayez."}, 403);
  }

  const rpc = mode === "free" ? "emp_consume_free_download_link_once" : "emp_consume_download_link_once";
  const {data, error} = await db().rpc(rpc, {
    p_token_hash: hash(token),
    p_link_id: linkId
  });
  if (error) {
    console.error("[download-verified-consume]", error);
    return response({error: "Téléchargement momentanément indisponible. Réessayez ou contactez le support."}, 503);
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.download_url) {
    return response({error: "Ce lien a déjà été utilisé ou n'est plus disponible."}, 409);
  }

  try {
    const destination = new URL(result.download_url);
    if (!["https:", "http:"].includes(destination.protocol)) throw new Error();
    return response({url: destination.href, remaining: Number(result.remaining)});
  } catch {
    return response({error: "Lien de téléchargement invalide."}, 502);
  }
}
