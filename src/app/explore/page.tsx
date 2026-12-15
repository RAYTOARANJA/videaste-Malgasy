import {db} from "@/lib/server";
import {headers} from "next/headers";
import {DEFAULT_CATEGORIES} from "@/lib/categories";
import ExplorerArtlistPage from "@/components/ExplorerArtlistPage";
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
 const saved=row?.settings||{};
 const settings=saved.page_design||{};
 const categories=Array.isArray(saved.categories)&&saved.categories.length?saved.categories:DEFAULT_CATEGORIES;
 const visibleCategories=categories.filter((category:any)=>category.visible!==false);
 const visibleProducts=(products||[]).filter((product:any)=>Boolean(product.image_url||product.preview_image_url||product.preview_url));
 return <><main className="public-theme"><ExplorerArtlistPage settings={{...settings,categories:visibleCategories,products:visibleProducts,isMadagascar:country==="MG"}}/></main><LegalLinks/></>;
}
