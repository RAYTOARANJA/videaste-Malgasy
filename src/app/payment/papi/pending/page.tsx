import {notFound,redirect} from "next/navigation";
import {db,env,paid,receiptOnce,downloadToken} from "@/lib/server";
import {getPreview} from "@/lib/preview";
import SiteBrand from "@/components/SiteBrand";
export const dynamic="force-dynamic";
export const revalidate=0;
export default async function Pending({searchParams}:{searchParams:Promise<{order?:string;provider?:string}>}){
 const {order="",provider=""}=await searchParams;
 if(!/^[0-9a-f-]{36}$/i.test(order))notFound();
 const c=db();
 const {data:o}=await c.from("emp_orders").select("id,order_number,product_id,status,amount,currency,customer_email,customer_country,provider_payment_id").eq("id",order).maybeSingle();
 if(!o)notFound();
 if(o.status==="paid"){const {data:alreadyPaidProduct}=await c.from("emp_products").select("delivery_mode").eq("id",o.product_id).maybeSingle();if(alreadyPaidProduct?.delivery_mode==="manual")redirect("/payment/manual-confirmation?order="+encodeURIComponent(o.id));redirect("/telecharger?token="+encodeURIComponent(downloadToken(o.id)));}
 const {data:p}=await c.from("emp_products").select("name,preview_url,delivery_mode").eq("id",o.product_id).maybeSingle();
 if(!p)notFound();
 const brand=String(o.customer_country||"").toUpperCase()==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 const {data:brandAssets}=await c.from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle();
 const logoUrl=typeof brandAssets?.logo_url==="string"?brandAssets.logo_url:"";
 const label=provider==="MVOLA"?"MVola":provider==="ORANGE_MONEY"?"Orange Money":"Airtel Money";
 let status=o.status,downloadAccess="";
 if(status==="pending"&&env().papiKey){
  try{
   const response=await fetch("https://app.papi.mg/engine/api/v1/payments/"+encodeURIComponent(o.order_number),{headers:{Token:env().papiKey,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(7000)});
   if(response.ok){
    const payload=await response.json(),d=payload?.data;
    if(d&&d.reference===o.order_number&&d.notificationToken===o.provider_payment_id&&Number(d.amount)===Number(o.amount)&&d.currency==="MGA"&&d.paymentMethod===provider&&["SUCCESS","FAILED","PENDING"].includes(d.paymentStatus)){
     if(d.paymentStatus==="SUCCESS"){
      const done=await paid(o.id,d.notificationToken,"papi",d.papiPaymentReference);
      if(done){const {error:transactionError}=await c.from("emp_orders").update({provider_transaction_id:String(d.papiPaymentReference)}).eq("id",o.id).eq("status","paid");if(transactionError)throw transactionError;downloadAccess=done.t;status="paid";try{await receiptOnce(done.o,p.name,done.t,"Papi.mg — "+label)}catch{/* Receipt retry remains handled by the payment webhook. */}}
     }else if(d.paymentStatus==="FAILED"){
      await c.from("emp_orders").update({status:"failed"}).eq("id",o.id).eq("status","pending");status="failed";
     }
    }
   }
  }catch{/* The signed webhook remains the primary confirmation path. */}
 }
 if(status==="paid"){if(p.delivery_mode==="manual")redirect("/payment/manual-confirmation?order="+encodeURIComponent(o.id));redirect("/download/"+(downloadAccess||downloadToken(o.id)));}
 const v=getPreview(p.preview_url,true);
 return <main className="wrap">{status==="pending"&&<meta httpEquiv="refresh" content="5"/>}<header className="top"><SiteBrand brandName={brand} logoUrl={logoUrl} size={38}/><span className="muted">{label}</span></header><section className="hero grid"><div className="panel"><h1>{p.name}</h1>{v.isMp4?<video className="video" src={v.src} autoPlay muted playsInline controls />:<iframe className="video" src={v.src} title="Aperçu du produit" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>}</div><div className="panel stack">
 {status==="paid"?<><h1>Paiement confirmé !</h1><p>Ton paiement a été validé. Le reçu a été envoyé à ton adresse email.</p></>:status==="failed"?<><h1>Paiement non abouti</h1><p>Le paiement a échoué. Tu peux revenir à la page de paiement et réessayer.</p><a className="btn" href={"/pay/"+o.product_id}>Réessayer</a></>:<><h1>Demande de paiement envoyée</h1>{provider==="ORANGE_MONEY"?<p>Ton code Orange Money a été transmis. Nous vérifions le résultat auprès de Papi.</p>:<p>Confirme la demande sur ton téléphone avec ton code secret.</p>}<p>Cette page vérifie également le statut du paiement auprès de Papi. Actualise-la si nécessaire.</p><a className="btn secondary" href={"/payment/papi/pending?order="+encodeURIComponent(o.id)+"&provider="+encodeURIComponent(provider)}>Actualiser le statut</a></>}
 <small>Commande : {o.order_number}</small></div></section></main>;
}