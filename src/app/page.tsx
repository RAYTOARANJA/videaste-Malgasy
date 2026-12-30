import { db } from "@/lib/server";
import { headers } from "next/headers";
import CinemaHome from "@/components/homepage/CinemaHome";
import LegalLinks from "@/components/LegalLinks";
import HomepageProductMedia from "@/components/homepage/HomepageProductMedia";
import GlassFeatureCard from "@/components/GlassFeatureCard";
import { DEFAULT_CATEGORIES } from "@/lib/categories";

export const dynamic = "force-dynamic";

type Obj = Record<string, any>;

export default async function Home() {
  const h = await headers();
  const country = (h.get("x-vercel-ip-country") || h.get("cf-ipcountry") || "").toUpperCase();
  const countryLocales: Record<string,string> = { MG:"fr", FR:"fr", BE:"fr", CH:"fr", CA:"fr", ES:"es", MX:"es", AR:"es", DE:"de", AT:"de", PT:"pt", BR:"pt", AO:"pt", MZ:"pt", GB:"en", US:"en", AU:"en", NZ:"en", PH:"en", IN:"en", SG:"en", ZA:"en" };
  const initialLocale = countryLocales[country] || "en";
  const defaultBrand = country === "MG" ? "Vidéaste Malgache" : "Edit Market Pro";
  const client = db();
  const [{ data: row }, { data: products }, { data: explorerRow }, { data: designAssets }] = await Promise.all([
    client.from("emp_homepage_settings").select("settings").eq("id", 1).maybeSingle(),
    client.from("emp_products").select("id,name,image_url,preview_image_url,preview_url,description,category_slug").eq("published", true).order("created_at", { ascending: false }).limit(24),
    client.from("emp_explorer_settings").select("settings").eq("id", 1).maybeSingle(),
    client.from("emp_design_assets").select("logo_url").eq("id", 1).maybeSingle(),
  ]);

  const root: Obj = row?.settings || {};
  const categorySource:Obj[] = Array.isArray(explorerRow?.settings?.categories)&&explorerRow.settings.categories.length ? explorerRow.settings.categories : DEFAULT_CATEGORIES;
  const visibleCategories=categorySource.filter((c:any)=>c&&c.visible!==false&&c.slug).slice(0,3);
  const legacy: Obj = root.cinema_home || {};
  const cards: Obj[] = Array.isArray(legacy.cards) ? legacy.cards : [];
  const nav: Obj[] = Array.isArray(legacy.nav_items) ? legacy.nav_items : [];
  const features: Obj[] = Array.isArray(legacy.trust_items) ? legacy.trust_items : [];
  const stats: Obj[] = Array.isArray(legacy.stats) ? legacy.stats : [];
  const home: Obj = {
    home_brand_name: defaultBrand,
    home_logo_url: String(designAssets?.logo_url || legacy.logo_url || "").trim(),
    home_bg_url: legacy.background_url || legacy.hero_background_video_url || root.hero_background_video_url || "",
    home_language_label: legacy.language_label || initialLocale.toUpperCase(),
    home_locale: initialLocale,
    home_search_label: legacy.search_label || "Rechercher",
    home_eyebrow: legacy.eyebrow,
    home_title: legacy.hero_title,
    home_title_size: legacy.hero_title_size ?? 0,
    home_title_width: legacy.hero_title_width ?? 0,
    home_explore_label: legacy.hero_cta || "Explorer",
    home_explore_href: legacy.hero_cta_href || "/explore",
    home_watch_title: legacy.watch_label,
    home_watch_subtitle: legacy.watch_subtitle,
    home_watch_href: legacy.watch_href || "",
    home_popular_title: legacy.destinations_title || "Collections populaires",
    home_view_all_label: legacy.destinations_link || "Tout explorer",
    home_view_all_href: legacy.destinations_href || "/explore",
  };

  for (let i = 1; i <= 5; i++) {
    const item = nav[i - 1];
    home[`home_nav_${i}_label`] = i === 1 ? root.nav_label_explore || "Découvrir" : i === 2 ? root.nav_label_products || "Studio" : i === 3 ? root.nav_label_categories || "Collections" : i === 4 ? root.nav_label_new || "Nouveau" : item?.label || "À propos";
    home[`home_nav_${i}_href`] = i === 5 ? "/about" : item?.href || "/explore";
  }
  const cardDefaults = [
    ["LUTs & Color Grading", "Des couleurs maîtrisées pour vos vidéos", "4.9"],
    ["Templates vidéo", "Gagnez du temps au montage", "4.9"],
    ["Motion Design", "Donnez du mouvement à vos idées", "4.8"],
    ["Effets & transitions", "Des finitions professionnelles", "4.9"],
    ["Presets créatifs", "Un style unique pour vos projets", "4.9"],
    ["Ressources vidéo", "Tout pour vos créations", "4.9"],
  ];
  for (let i = 1; i <= 6; i++) {
    const card = cards[i - 1] || {};
    const fallback = cardDefaults[i - 1];
    home[`home_card_${i}_enabled`] = card.enabled !== false;
    home[`home_card_${i}_title`] = card.title || fallback[0];
    home[`home_card_${i}_subtitle`] = card.description || fallback[1];
    home[`home_card_${i}_rating`] = card.rating || fallback[2];
    home[`home_card_${i}_media_url`] = card.media_url || "";
  }
  const featureDefaults = ["Paiement sécurisé", "Assistance", "Accès rapide", "Ressources fiables"];
  for (let i = 1; i <= 4; i++) home[`home_feature_${i}_label`] = features[i - 1]?.title || featureDefaults[i - 1];
  for (let i = 1; i <= 4; i++) {
    const stat = stats[i - 1] || (i === 4 ? { value: legacy.rating_value || "4.9", label: legacy.rating_label || "Note moyenne" } : {});
    home[`home_stat_${i}_value`] = stat.value || ["500+", "10K+", "50+", "4.9"][i - 1];
    home[`home_stat_${i}_label`] = stat.label || ["Ressources", "Créateurs", "Outils créatifs", "Note moyenne"][i - 1];
  }
  home.home_stars_count = legacy.stars_count ?? 5;

  const selectedProductIds: string[] = Array.isArray(legacy.featured_product_ids) ? legacy.featured_product_ids : [];
  const availableProducts = (products || []).filter((p: Obj) => Boolean(p.image_url || p.preview_image_url || p.preview_url));
  const visibleProducts = Array.isArray(legacy.featured_product_ids)
    ? selectedProductIds.map((id) => availableProducts.find((p: Obj) => p.id === id)).filter((p) => p !== undefined)
    : availableProducts.slice(0, 6);
  return (
    <>
      <CinemaHome settings={home} brandName={defaultBrand} />
      {visibleProducts.length > 0 && (
        <section className="emh-products" aria-label="Produits disponibles">
          <div className="emh-products__head">
            <div><span>{legacy.products_eyebrow || "EDIT MARKET PRO"}</span><h2>{legacy.products_title || "Les ressources pour créer sans limites."}</h2><p>{legacy.products_description || "Des outils créatifs prêts à donner vie à vos projets."}</p><a className="emh-product-card__link" href={legacy.destinations_href || "/explore"}>{legacy.products_link_label || "Explorer les produits"}</a></div>
          </div>
          <div className="emh-products__grid">
            {visibleProducts.map((p) => (
              <article className="emh-product-card" key={p.id}>
                <HomepageProductMedia
                  name={p.name}
                  imageUrl={p.preview_image_url || p.image_url || ""}
                  videoUrl={p.preview_url || ""}
                />
                <b className="emh-product-card__name">{p.name}</b>
                <a className="emh-product-card__link" href={`/product/${p.id}`}>Découvrir le produit</a>
              </article>
            ))}
          </div>
        </section>
      )}
      {visibleCategories.length>0&&<section className="emp-feature-strip" aria-label="Catégories à découvrir">{visibleCategories.map((c:any)=>{const words=String(c.title||c.name||c.slug).split(/\s+/);const icons=[String(words[0]||"CR").slice(0,2).toUpperCase(),String(words[1]||"FX").slice(0,2).toUpperCase()];const categoryLogos:Record<string,string>={"after-effects":"https://ik.imagekit.io/evlo5ptjdr/Categorie/Sous%20Categorie/Gemini_Generated_Image_e4b60d8453f93185.png","premiere-pro":"https://ik.imagekit.io/evlo5ptjdr/Categorie/Sous%20Categorie/Gemini_Generated_Image_7ec2b189a8bf205f.png","fcpx-apple-motion":"https://ik.imagekit.io/evlo5ptjdr/Categorie/Sous%20Categorie/Gemini_Generated_Image_b71417cebbeea869.png"};return <GlassFeatureCard key={c.slug} href={`/category/${c.slug}`} icons={icons} logoUrl={categoryLogos[c.slug]||""}>{String(c.title||c.name||c.slug)}</GlassFeatureCard>})}</section>}
      <LegalLinks />
    </>
  );
}
