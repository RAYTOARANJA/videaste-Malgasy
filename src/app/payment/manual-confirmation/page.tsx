import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";
import SiteBrand from "@/components/SiteBrand";
export const dynamic="force-dynamic";
export const revalidate=0;
export default async function ManualConfirmation({searchParams}:{searchParams:Promise<{order?:string}>}){
 const {order=""}=await searchParams;
 if(!/^[0-9a-f-]{36}$/i.test(order))notFound();
 const c=db();
 const {data:o}=await c.from("emp_orders").select("id,order_number,product_id,status,customer_name,customer_country").eq("id",order).maybeSingle();
 if(!o)notFound();
 if(o.status!=="paid")return <main className="wrap"><section className="hero"><div className="panel status-card"><h1>Confirmation en cours</h1><p>Nous attendons la confirmation officielle de ton paiement. Cette page se mettra à jour automatiquement.</p><meta httpEquiv="refresh" content="5"/></div></section></main>;
 const {data:p}=await c.from("emp_products").select("name,delivery_mode,manual_confirmation_message,manual_delivery_eta_minutes").eq("id",o.product_id).maybeSingle();
 if(!p||p.delivery_mode!=="manual")redirect("/telecharger");
 const brand=String(o.customer_country||"").toUpperCase()==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 const {data:brandAssets}=await c.from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle();
 const logoUrl=typeof brandAssets?.logo_url==="string"?brandAssets.logo_url:"";
 const message=String(p.manual_confirmation_message||"Votre paiement a été confirmé. Votre lien de téléchargement vous sera envoyé par email dans un délai maximum de 10 minutes.");
 const eta=Math.max(1,Number(p.manual_delivery_eta_minutes)||10);
 return <main className="wrap"><header className="top"><SiteBrand brandName={brand} logoUrl={logoUrl} size={38}/><span className="muted">Paiement sécurisé</span></header><section className="hero"><div className="panel status-card"><div className="status-mark">✓</div><p className="muted">PAIEMENT CONFIRMÉ · {brand}</p><h1>Merci pour ton achat !</h1><p>{message}</p><p>Ton lien de téléchargement te sera envoyé par email sous {eta} minutes maximum. Tu n’as rien d’autre à faire pour le moment.</p><p className="muted">Commande : {o.order_number}</p><a className="btn" href="/explore">D’accord, continuer</a></div></section></main>;
}
