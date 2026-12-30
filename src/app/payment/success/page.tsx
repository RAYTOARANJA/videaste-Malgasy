import {redirect} from "next/navigation";
import {headers} from "next/headers";
import SiteBrand from "@/components/SiteBrand";
import {headers} from "next/headers";
import {db,paid,receiptOnce,stripe} from "@/lib/server";
export const dynamic="force-dynamic";
export const revalidate=0;
export default async function Success({searchParams}:{searchParams:Promise<{session_id?:string}>}){
 const {session_id=""}=await searchParams;
 if(!/^cs_(test|live)_[A-Za-z0-9]+$/.test(session_id))return <Pending/>;
 let downloadPath="",manualOrderId="";
 try{
  const s=await stripe().checkout.sessions.retrieve(session_id);
  if(s.status!=="complete"||s.payment_status!=="paid"||s.mode!=="payment"||!s.metadata?.order_id)return <Pending/>;
  const orderId=String(s.metadata.order_id),paymentId=typeof s.payment_intent==="string"?s.payment_intent:s.payment_intent?.id||"";
  if(!paymentId)return <Pending/>;
  const {data:o}=await db().from("emp_orders").select("id,order_number,product_id,customer_name,customer_email,customer_country,currency,amount,payment_provider,status,provider_payment_id").eq("id",orderId).maybeSingle();
  const paidEmail=String(s.customer_details?.email||s.customer_email||"").toLowerCase();
  if(!o||o.payment_provider!=="stripe"||o.currency!=="EUR"||Number(s.amount_total)!==Number(o.amount)||String(s.currency||"").toUpperCase()!=="EUR"||paidEmail!==String(o.customer_email).toLowerCase()||String(s.metadata?.customer_name||"")!==String(o.customer_name||"")||!["pending","paid"].includes(o.status)||(o.status==="pending"&&String(o.provider_payment_id||"")!==session_id)||(o.status==="paid"&&String(o.provider_payment_id||"")!==paymentId))return <Pending/>;
  const done=await paid(o.id,paymentId,"stripe","checkout-return:"+session_id);
  if(!done)return <Pending/>;
  const {data:p}=await db().from("emp_products").select("name,delivery_mode").eq("id",done.o.product_id).maybeSingle();
  try{await receiptOnce(done.o,p?.name||"Produit",done.t,"Stripe")}catch{/* Le webhook Stripe pourra retenter l'envoi du reçu. */}
  if(p?.delivery_mode==="manual")manualOrderId=done.o.id;else downloadPath="/telecharger?token="+encodeURIComponent(done.t);
 }catch{return <Pending/>;}
 if(manualOrderId)redirect("/payment/manual-confirmation?order="+encodeURIComponent(manualOrderId));if(downloadPath)redirect(downloadPath);
 return <Pending/>;
}
async function Pending(){const h=await headers();const country=(h.get("x-vercel-ip-country")||h.get("cf-ipcountry")||"").toUpperCase();const brand=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";const {data:assets}=await db().from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle();const logoUrl=typeof assets?.logo_url==="string"?assets.logo_url:"";return <main className="wrap"><header className="top"><SiteBrand brandName={brand} logoUrl={logoUrl} size={38}/><span className="muted">Paiement sécurisé</span></header><section className="hero"><div className="panel status-card"><div className="status-mark">✓</div><p className="muted">PAIEMENT REÇU · VALIDATION SERVEUR</p><h1>Confirmation en cours</h1><p>Nous vérifions la confirmation officielle de Stripe. Cette page s'actualisera automatiquement. Votre espace de téléchargement sera ouvert uniquement après validation du paiement.</p><meta httpEquiv="refresh" content="5"/></div></section></main>}
