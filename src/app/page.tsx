import {db} from "@/lib/server";
import {headers} from "next/headers";
import CinemaHome from "@/components/homepage/CinemaHome";
export const dynamic="force-dynamic";
export default async function Home(){
 const requestHeaders=await headers();
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const brandName=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 const client=db();
 const [{data:settingsRow},{data:products}] = await Promise.all([
  client.from("emp_homepage_settings").select("settings").eq("id",1).maybeSingle(),
  client.from("emp_products").select("id,name,image_url,preview_image_url,preview_url,description,category_slug").eq("published",true).order("created_at",{ascending:false}).limit(24)
 ]);
 const cinema=settingsRow?.settings?.cinema_home||{};
 const visible=(products||[]).filter(p=>Boolean(p.image_url||p.preview_image_url||p.preview_url));
 return <CinemaHome settings={cinema} products={visible} brandName={brandName}/>;
}
