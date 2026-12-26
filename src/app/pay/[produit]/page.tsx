import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/server";
import HlsVideo from "@/components/HlsVideo";

export const dynamic = "force-dynamic";

const SAFE_FONTS = ["Inter", "Poppins", "Montserrat", "Playfair Display", "Roboto", "Lora"] as const;

type CardSetting = {
  videoUrl?: string;
  titleColor?: string;
  subtitleColor?: string;
  fontFamily?: string;
};
type CardSettings = { stripe?: CardSetting; papi?: CardSetting };
type PaymentLogo = { src: string; alt: string; className: string };

function safeColor(value: unknown) {
  return typeof value === "string" && /^#(?:ffdb00|ffffff)$/i.test(value) ? value : "#ffffff";
}
function safeFont(value: unknown) {
  return typeof value === "string" && (SAFE_FONTS as readonly string[]).includes(value) ? value : "Inter";
}
function videoSource(value: unknown): { kind: "youtube" | "vimeo" | "file" | "hls"; src: string } | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\\./, "");
    if (["youtu.be", "youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      const id =
        host === "youtu.be"
          ? url.pathname.split("/").filter(Boolean)[0]
          : url.pathname.startsWith("/embed/")
            ? url.pathname.split("/")[2]
            : url.pathname === "/watch"
              ? url.searchParams.get("v")
              : url.pathname.startsWith("/shorts/")
                ? url.pathname.split("/")[2]
                : url.pathname.startsWith("/live/")
                  ? url.pathname.split("/")[2]
                  : null;
      if (!id || !/^[\\w-]{11}$/.test(id)) return null;
      const embed = new URL("https://www.youtube-nocookie.com/embed/" + id);
      for (const [key, val] of Object.entries({
        autoplay: "1", mute: "1", loop: "1", playlist: id, controls: "0", playsinline: "1", rel: "0",
      })) embed.searchParams.set(key, val);
      return { kind: "youtube", src: embed.toString() };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const match = url.pathname.match(/(?:video\\/)?(\\d{5,})/);
      if (!match) return null;
      const embed = new URL("https://player.vimeo.com/video/" + match[1]);
      for (const [key, val] of Object.entries({
        autoplay: "1", muted: "1", loop: "1", background: "1", title: "0", byline: "0", portrait: "0",
      })) embed.searchParams.set(key, val);
      return { kind: "vimeo", src: embed.toString() };
    }
    if (/\\.m3u8$/i.test(url.pathname)) return { kind: "hls", src: url.toString() };
    if (/\\.(mp4|webm|ogg|mov)$/i.test(url.pathname)) return { kind: "file", src: url.toString() };
  } catch {
    return null;
  }
  return null;
}

const PAYMENT_LOGOS: Record<"stripe" | "papi", PaymentLogo[]> = {
  stripe: [
    { src: "/payment-logos/visa.svg", alt: "Visa", className: "pay-logo--visa" },
    { src: "/payment-logos/mastercard.svg", alt: "Mastercard", className: "pay-logo--mastercard" },
  ],
  papi: [
    { src: "/payment-logos/mvola.png", alt: "MVola", className: "pay-logo--operator" },
    { src: "/payment-logos/orange-money.png", alt: "Orange Money", className: "pay-logo--operator" },
    { src: "/payment-logos/airtel-money.png", alt: "Airtel Money", className: "pay-logo--operator" },
  ],
};

function PaymentCard({
  method,
  title,
  subtitle,
  href,
  setting,
}: {
  method: "stripe" | "papi";
  title: string;
  subtitle: string;
  href: string;
  setting?: CardSetting;
}) {
  const video = videoSource(setting?.videoUrl);
  const font = safeFont(setting?.fontFamily);
  const style = {
    "--card-title-color": safeColor(setting?.titleColor),
    "--card-subtitle-color": safeColor(setting?.subtitleColor),
    "--card-font": '"' + font + '", system-ui, sans-serif',
  } as React.CSSProperties;

  return (
    <a className="pay-card" data-method={method} href={href} style={style} aria-label={title + " — " + subtitle}>
      <link
        rel="stylesheet"
        href={"https://fonts.googleapis.com/css2?family=" + encodeURIComponent(font).replace(/%20/g, "+") + ":wght@400;500;600;700&display=swap"}
      />
      {video && (
        <div className="pay-card__media" aria-hidden="true">
          {video.kind === "file" || video.kind === "hls" ? (
            <HlsVideo src={video.src} title={"Vidéo décorative " + title} />
          ) : (
            <iframe
              src={video.src}
              title={"Vidéo décorative " + title}
              allow="autoplay; encrypted-media; picture-in-picture"
              tabIndex={-1}
            />
          )}
        </div>
      )}
      <div className="pay-card__surface" aria-hidden="true" />
      <div className="pay-card__blur" aria-hidden="true" />
      <div className="pay-card__tint" aria-hidden="true" />

      <div className="pay-card__logos" aria-label={method === "stripe" ? "Cartes bancaires acceptées" : "Opérateurs de paiement disponibles"}>
        {PAYMENT_LOGOS[method].map((logo) => (
          <span className={"pay-logo " + logo.className} key={logo.alt}>
            <img src={logo.src} alt={logo.alt} loading="lazy" />
          </span>
        ))}
      </div>

      <div className="pay-card__text">
        <h2 className="pay-card__title">{title}</h2>
        <p className="pay-card__subtitle">{subtitle}</p>
        <span className="pay-card__action" aria-hidden="true">
          Continuer <span>↗</span>
        </span>
      </div>
    </a>
  );
}

const cardStyles = String.raw\`
.paychoice-page{min-height:100vh;background:#000;color:#fff}
.paychoice-page .wrap{width:min(1120px,calc(100% - 40px));margin:0 auto;position:relative}
.paychoice-page .top{padding:22px 0;margin-bottom:8px;border-bottom:1px solid rgba(255,255,255,.12);font-weight:800;letter-spacing:1.25px;display:flex;align-items:center;justify-content:space-between;gap:14px;font-size:13px}
.paychoice-page .top strong{color:#ffdb00;font-weight:800}
.paychoice-page .hero{padding:clamp(28px,4.5vw,54px) 0 42px;text-align:center}
.paychoice-page .product-preview{display:block;width:min(100%,680px);aspect-ratio:16/9;object-fit:cover;border-radius:18px;margin:0 auto 30px;border:1px solid rgba(255,255,255,.12);box-shadow:0 20px 70px rgba(0,0,0,.5)}
.paychoice-page .product-name{max-width:850px;margin:0 auto 12px;font-size:clamp(27px,4.2vw,44px);line-height:1.08;letter-spacing:-1.3px;font-weight:750;overflow-wrap:anywhere}
.paychoice-page .muted{color:rgba(255,255,255,.62);font-size:15px;line-height:1.6}
.paychoice-page .paychoice-heading{margin:34px auto 20px;font-size:clamp(17px,2.3vw,21px);font-weight:600;letter-spacing:-.25px}
.paychoice-page .paychoice-stage{position:relative;width:100%;padding:2px 0 12px}
.pay-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,485px));gap:24px;justify-content:center;align-items:stretch}
.pay-card{position:relative;display:block;width:100%;max-width:485px;aspect-ratio:485/262;border-radius:28px;overflow:hidden;background:#0d0d0d;color:#fff;text-decoration:none;isolation:isolate;border:1px solid #ffdb00;box-shadow:0 18px 48px rgba(0,0,0,.34);cursor:pointer;transform:translateY(0);transition:transform .28s ease,border-color .28s ease,box-shadow .28s ease}
.pay-card:hover{transform:translateY(-5px);border-color:#fff0a6;box-shadow:0 24px 60px rgba(0,0,0,.48),0 0 24px rgba(255,219,0,.08)}
.pay-card:focus-visible{outline:2px solid #ffdb00;outline-offset:5px}
.pay-card__media{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at 50% 15%,#292929 0%,#101010 62%,#080808 100%)}
.pay-card__media video,.pay-card__media iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;pointer-events:none}
.pay-card__surface{position:absolute;z-index:1;inset:0;pointer-events:none;background:linear-gradient(135deg,rgba(255,255,255,.10),rgba(255,255,255,.015) 48%,rgba(0,0,0,.16));backdrop-filter:blur(1px);-webkit-backdrop-filter:blur(1px)}
.pay-card__blur{position:absolute;z-index:2;left:0;right:0;bottom:0;height:58%;pointer-events:none;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.18) 18%,#000 65%);-webkit-mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.18) 18%,#000 65%)}
.pay-card__tint{position:absolute;z-index:3;left:0;right:0;bottom:0;height:62%;pointer-events:none;background:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.16) 24%,rgba(0,0,0,.68) 100%)}
.pay-card__logos{position:absolute;z-index:4;top:18px;left:20px;right:20px;display:flex;align-items:center;justify-content:flex-start;gap:9px;pointer-events:none}
.pay-logo{height:42px;min-width:58px;padding:7px 10px;display:inline-flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.22);border-radius:11px;background:rgba(10,10,10,.48);box-shadow:0 5px 18px rgba(0,0,0,.16);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.pay-logo img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
.pay-logo--visa{min-width:58px}
.pay-logo--mastercard{min-width:58px}
.pay-logo--operator{width:54px;height:46px;min-width:54px;padding:6px}
.pay-card__text{position:absolute;z-index:5;left:24px;right:24px;bottom:21px;text-align:left;pointer-events:none;font-family:var(--card-font)}
.pay-card__title{margin:0 0 6px;color:var(--card-title-color);font-family:var(--card-font)!important;font-size:28px;line-height:1.12;font-weight:650;letter-spacing:-.025em}
.pay-card__subtitle{max-width:95%;margin:0;color:var(--card-subtitle-color);font-family:var(--card-font)!important;font-size:16px;line-height:1.38;font-weight:500}
.pay-card__action{display:inline-flex;align-items:center;gap:8px;margin-top:11px;color:#ffdb00;font-family:var(--card-font);font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.pay-card__action span{font-size:16px;line-height:1;transition:transform .2s ease}
.pay-card:hover .pay-card__action span{transform:translate(3px,-2px)}
.paychoice-page .security-note{max-width:720px;margin:26px auto 0;font-size:12px;color:rgba(255,255,255,.48);line-height:1.65}
@media(max-width:700px){
 .paychoice-page .wrap{width:min(100% - 28px,520px)}
 .paychoice-page .top{padding:18px 0;font-size:11px}
 .paychoice-page .hero{padding:27px 0 32px}
 .paychoice-page .product-preview{margin-bottom:24px;border-radius:14px}
 .paychoice-page .product-name{font-size:clamp(25px,7vw,34px);letter-spacing:-.7px}
 .paychoice-page .muted{font-size:13px}
 .paychoice-page .paychoice-heading{margin:28px auto 16px}
 .pay-card-grid{grid-template-columns:minmax(0,485px);gap:16px}
 .pay-card{max-width:none;aspect-ratio:485/262;border-radius:23px}
 .pay-card__logos{top:14px;left:15px;right:15px;gap:7px}
 .pay-logo{height:38px;min-width:52px;padding:6px 8px;border-radius:9px}
 .pay-logo--operator{width:48px;height:42px;min-width:48px}
 .pay-card__text{left:18px;right:18px;bottom:17px}
 .pay-card__title{font-size:24px}
 .pay-card__subtitle{font-size:14px}
 .pay-card__action{margin-top:8px;font-size:11px}
}
@media(prefers-reduced-motion:reduce){.pay-card,.pay-card__action span{transition:none!important}.pay-card:hover{transform:none}}
\`;

export default async function Pay({ params }: { params: Promise<{ produit: string }> }) {
  const { produit } = await params;
  const database = db();
  const [{ data: product }, { data: design }] = await Promise.all([
    database
      .from("emp_products")
      .select("id,name,price_ariary,price_eur_cents,image_url,is_free")
      .eq("id", produit)
      .eq("published", true)
      .maybeSingle(),
    database.from("emp_checkout_design_settings").select("settings").eq("id", 1).maybeSingle(),
  ]);

  if (!product) notFound();
  if (product.is_free === true) redirect("/product/" + product.id);

  const cardSettings = (design?.settings as { cardSettings?: CardSettings } | null)?.cardSettings || {};
  const euroPrice = (Number(product.price_eur_cents || 0) / 100).toFixed(2);
  const ariaryPrice = new Intl.NumberFormat("fr-FR").format(Number(product.price_ariary || 0));
  const stripeSubtitle = "Clients internationaux · " + euroPrice + " € · Payer par carte bancaire";
  const papiSubtitle = "Clients de Madagascar · " + ariaryPrice + " Ar · MVola, Orange Money et Airtel Money";

  return (
    <main className="paychoice-page">
      <style>{cardStyles}</style>
      <div className="wrap">
        <header className="top">
          <span>EDIT MARKET PRO</span>
          <strong>MALGASY</strong>
        </header>

        <section className="hero">
          {product.image_url ? (
            <img
              className="product-preview"
              src={product.image_url}
              alt={"Miniature — " + product.name}
            />
          ) : null}

          <h1 className="product-name">{product.name}</h1>
          <p className="muted">Choisis ton moyen de paiement · Paiement 100 % sécurisé</p>

          <h2 className="paychoice-heading">Sélectionne ton mode de paiement</h2>
          <div className="paychoice-stage">
            <div className="pay-card-grid">
              <PaymentCard
                method="stripe"
                title="Stripe"
                subtitle={stripeSubtitle}
                href={"/pay/" + product.id + "/stripe"}
                setting={cardSettings.stripe}
              />
              <PaymentCard
                method="papi"
                title="PAPI"
                subtitle={papiSubtitle}
                href={"/pay/" + product.id + "/papi"}
                setting={cardSettings.papi}
              />
            </div>
          </div>

          <p className="security-note">
            Tes informations de paiement sont protégées. Le paiement est confirmé par le fournisseur
            avant l’accès au téléchargement.
          </p>
        </section>
      </div>
    </main>
  );
}
