import {db} from "@/lib/server";
import {headers} from "next/headers";
import {DEFAULT_CATEGORIES} from "@/lib/categories";
import ExplorerEditorial from "@/components/ExplorerEditorial";
import LegalLinks from "@/components/LegalLinks";

export const dynamic="force-dynamic";

export default async function Explore(){
 const requestHeaders=await headers();
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const client=db();
 const [{data:row},{data:products}]=await Promise.all([
  client.from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle(),
  client.from("emp_products").select("id,name,description,image_url,preview_image_url,preview_url,price_ariary,price_eur_cents,category_slug").eq("published",true).order("created_at",{ascending:false}).limit(120)
 ]);
 const settings=row?.settings||{};
 const categories=Array.isArray(settings.categories)&&settings.categories.length?settings.categories:DEFAULT_CATEGORIES;
 const featuredCards=Array.isArray(settings.featured_cards)?settings.featured_cards:[];
 const visibleProducts=(products||[]).filter(p=>Boolean(p.image_url||p.preview_image_url||p.preview_url));
 return <><main className="public-theme"><ExplorerEditorial categories={categories} featuredCards={featuredCards} products={visibleProducts} settings={settings} isMadagascar={country==="MG"}/></main><LegalLinks/></>;
}
