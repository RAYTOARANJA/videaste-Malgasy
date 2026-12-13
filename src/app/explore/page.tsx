import {db} from "@/lib/server";
import ExplorerArtlistPage from "@/components/ExplorerArtlistPage";
export const dynamic="force-dynamic";
export default async function Explore(){const {data}=await db().from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle();const settings=data?.settings||{};const first=Array.isArray(settings.categories)?settings.categories.find((c:any)=>c.visible!==false):null;const pageDesign={...(settings.page_design||{}),heroFallback:settings.page_design?.heroFallback||first?.hero_image_url||first?.background_image_url||""};return <ExplorerArtlistPage settings={pageDesign}/>;}
