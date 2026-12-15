import {db} from "@/lib/server";
import {headers} from "next/headers";
import CinemaHome from "@/components/homepage/CinemaHome";
import LegalLinks from "@/components/LegalLinks";
export const dynamic="force-dynamic";
export default async function Home(){
 const h=await headers(),country=(h.get("x-vercel-ip-country")||h.get("cf-ipcountry")||"").toUpperCase();
 const brandName=country==="MG"?"Vidéaste Malgache":"Edit Market Pro",client=db();
 const [{data:row},{data:products}]=await Promise.all([
  client.from("emp_homepage_settings").select("settings").eq("id",1).maybeSingle(),
  client.from("emp_products").select("id,name,image_url,preview_image_url,preview_url,description,category_slug").eq("published",true).order("created_at",{ascending:false}).limit(24)
 ]);
 const root=row?.settings||{},settings={...root,...(root.cinema_home||{})};
 return <><CinemaHome settings={settings} products={(products||[]).filter(p=>Boolean(p.image_url||p.preview_image_url||p.preview_url))} brandName={brandName}/><LegalLinks/></>;
}