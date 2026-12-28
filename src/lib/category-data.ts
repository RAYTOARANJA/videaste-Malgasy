import { db } from "@/lib/server";
import { DEFAULT_CATEGORIES, type Category } from "@/lib/categories";

export type CategorySubcategory = { id: string; name: string; thumbUrl: string | null; mediaUrl: string | null };
export type CategoryProduct = {
  id: string;
  name: string;
  type: string;
  subId: string;
  author: string;
  price: string;
  isFree: boolean;
  freeLabel: string;
  freeColor: string;
  freeFont: string;
  freeSize: number;
  duration: string;
  thumbUrl: string | null;
  videoUrl: string | null;
  description: string;
  href: string;
};
export type CategoryData = {
  slug: string;
  brandName: string;
  name: string;
  description: string;
  heroUrl: string | null;
  subs: CategorySubcategory[];
  products: CategoryProduct[];
  types: string[];
  texts: Record<string, string>;
  logoUrl: string | null;
  categoryLogoUrl: string | null;
};

function plain(value: unknown): string {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

function matchesCategory(name: string, category: Category) {
  const n = plain(name).toLowerCase();
  const words = (plain(category.title) + " " + category.slug).toLowerCase().replace(/[-_]/g, " ").split(/\s+/).filter((x) => x.length > 2);
  return words.some((w) => n.includes(w)) ||
    (category.slug === "video-templates" && /template|transition|intro|outro|lower third|slideshow|title|opener/i.test(n)) ||
    (category.slug === "motion-graphics" && /motion|graphic|animation/i.test(n)) ||
    (category.slug === "sound-effects" && /sound|effect|sfx/i.test(n));
}

function formatDuration(value: unknown): string {
  if (typeof value === "string" && /^\d{1,2}:\d{2}$/.test(value)) return value;
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

function formatPrice(product: any, isMadagascar: boolean): string {
  if(product.is_free===true)return String(product.free_label||"GRATUIT");
  const ariary = Number(product.price_ariary ?? 0);
  const euroCents = Number(product.price_eur_cents ?? 0);
  if (ariary <= 0 && euroCents <= 0) return "Gratuit";
  if (isMadagascar && ariary > 0) return new Intl.NumberFormat("fr-FR").format(ariary) + " Ar";
  if (euroCents > 0) return (euroCents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  if (ariary > 0) return new Intl.NumberFormat("fr-FR").format(ariary) + " Ar";
  return "Gratuit";
}

export async function getCategoryData(slug: string, isMadagascar: boolean): Promise<CategoryData | null> {
  const client = db();
  const { data: settingsRow, error: settingsError } = await client
    .from("emp_explorer_settings").select("settings").eq("id", 1).maybeSingle();
  if (settingsError) throw settingsError;

  const saved = Array.isArray(settingsRow?.settings?.categories) ? settingsRow.settings.categories : [];
  const { data: designAssets } = await client.from("emp_design_assets").select("logo_url").eq("id", 1).maybeSingle();
  const categories = (saved.length ? saved : DEFAULT_CATEGORIES) as Category[];
  const category = categories.find((item) => item.slug === slug && item.visible !== false);
  if (!category) return null;

  const { data: rows, error: productsError } = await client
    .from("emp_products").select("*").eq("published", true)
    .or("category_slug.eq." + slug + ",category_slug.is.null")
    .order("created_at", { ascending: false }).limit(240);
  if (productsError) throw productsError;

  const subcategories = Array.isArray(category.subcategories) ? category.subcategories : [];
  const subImages = Array.isArray(category.subcategory_image_urls) ? category.subcategory_image_urls : [];
  const subMedia: string[] = Array.isArray(category.subcategory_media_urls) ? category.subcategory_media_urls : [];
  const subs = subcategories.map((value: any, index) => {
    const name = plain(typeof value === "string" ? value : (value?.name || value?.title || ""));
    return { id: name, name, thumbUrl: subImages[index] || null, mediaUrl: subMedia[index] || null };
  }).filter((item) => Boolean(item.name));

  const products = (rows || [])
    .filter((p: any) => (p.category_slug === slug || (!p.category_slug && matchesCategory(p.name, category)))
      && Boolean(p.preview_url || p.preview_image_url || p.image_url))
    .map((p: any) => {
      const price = formatPrice(p, isMadagascar);
      const isFree=p.is_free===true;
      const rawType = p.type ?? p.product_type ?? p.asset_type ?? "";
      const type = plain(rawType) || (isFree ? "Gratuit" : "");
      return {
        id: String(p.id),
        name: plain(p.name) || "Produit",
        type,
        subId: plain(p.subcategory),
        author: plain(p.author) || "Edit Market Pro",
        price,
        isFree,
        freeLabel:String(p.free_label||"GRATUIT"),
        freeColor:String(p.free_label_color||"#ffdb00"),
        freeFont:String(p.free_label_font_family||"Arial, sans-serif"),
        freeSize:Number(p.free_label_font_size)||13,
        duration: formatDuration(p.duration_seconds ?? p.duration),
        thumbUrl: p.preview_image_url || p.image_url || null,
        videoUrl: p.preview_url || null,
        description: plain(p.description).slice(0, 220),
        href: "/product/" + encodeURIComponent(String(p.id)),
      };
    });

  const types = Array.from(new Set(products.map((p) => p.type).filter(Boolean)));
  const heroUrl = category.background_video_url || category.hero_image_url || category.background_image_url || category.image_url || null;
  return {
    slug,
    brandName: isMadagascar ? "Vidéaste Malgache" : "Edit Market Pro",
    name: plain(category.title) || slug,
    description: plain(category.description || ""),
    heroUrl,
    subs,
    products,
    types,
    texts: category.page_texts && typeof category.page_texts === "object" ? category.page_texts : {},
    categoryLogoUrl: category.logo_url || category.page_texts?.ref_category_logo || category.image_url || null,
    logoUrl: typeof designAssets?.logo_url === "string" && designAssets.logo_url.trim() ? designAssets.logo_url : null,
  };
}
