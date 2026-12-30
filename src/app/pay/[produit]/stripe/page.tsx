import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";
import {headers} from "next/headers";
import StripeCheckoutPanel from "@/components/StripeCheckoutPanel";

export const dynamic="force-dynamic";

export default async function StripePay({params}:{params:Promise<{produit:string}>}){
 const {produit}=await params;
 const client=db();
 const [{data:p},{data:design}]=await Promise.all([client.from("emp_products").select("id,name,price_eur_cents,image_url,preview_image_url,is_free").eq("id",produit).eq("published",true).maybeSingle(),client.from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle()]);
 if(!p)notFound();
 if(p.is_free===true)redirect("/product/"+p.id);
 const {data:brandAssets}=await client.from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle();
 const logoUrl=typeof brandAssets?.logo_url==="string"?brandAssets.logo_url:"";
 const imageUrl=typeof p.image_url==="string"&&p.image_url.trim()?p.image_url:typeof p.preview_image_url==="string"?p.preview_image_url:"";
 const price=(p.price_eur_cents/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 const videoUrl=typeof design?.settings?.paymentVideos?.stripe==="string"?design.settings.paymentVideos.stripe:"";
 const trustLogoUrl=typeof design?.settings?.cardSettings?.stripe?.logoUrl==="string"?design.settings.cardSettings.stripe.logoUrl:"";
 const h=await headers();const country=(h.get("x-vercel-ip-country")||h.get("cf-ipcountry")||"").toUpperCase();
 const siteBrand=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 return <StripeCheckoutPanel productId={p.id} productName={p.name} imageUrl={imageUrl} price={price} videoUrl={videoUrl} brandName={siteBrand} logoUrl={logoUrl} trustLogoUrl={trustLogoUrl}/>;
}
