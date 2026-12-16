import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";
import StripeCheckoutPanel from "@/components/StripeCheckoutPanel";

export const dynamic="force-dynamic";

export default async function StripePay({params}:{params:Promise<{produit:string}>}){
 const {produit}=await params;
 const client=db();
 const [{data:p},{data:design}]=await Promise.all([client.from("emp_products").select("id,name,price_eur_cents,image_url,preview_image_url,is_free").eq("id",produit).eq("published",true).maybeSingle(),client.from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle()]);
 if(!p)notFound();
 if(p.is_free===true)redirect("/product/"+p.id);
 const imageUrl=typeof p.image_url==="string"&&p.image_url.trim()?p.image_url:typeof p.preview_image_url==="string"?p.preview_image_url:"";
 const price=(p.price_eur_cents/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 const videoUrl=typeof design?.settings?.paymentVideos?.stripe==="string"?design.settings.paymentVideos.stripe:"";
 return <StripeCheckoutPanel productId={p.id} productName={p.name} imageUrl={imageUrl} price={price} videoUrl={videoUrl}/>;
}
