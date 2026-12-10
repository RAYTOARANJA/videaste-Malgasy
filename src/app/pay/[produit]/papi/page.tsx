import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";
import PapiProviderCheckout from "@/components/PapiProviderCheckout";
import MvolaCheckoutPanel from "@/components/MvolaCheckoutPanel";

export const dynamic="force-dynamic";
const providers=["MVOLA","ORANGE_MONEY","AIRTEL_MONEY"];

export default async function PapiPay({params,searchParams}:{params:Promise<{produit:string}>;searchParams:Promise<{provider?:string}>}){
 const {produit}=await params,{provider=""}=await searchParams;
 const {data:p}=await db().from("emp_products").select("id,name,price_ariary,image_url,preview_image_url").eq("id",produit).eq("published",true).maybeSingle();
 if(!p)notFound();
 const price=new Intl.NumberFormat("fr-FR").format(p.price_ariary);
 if(!provider)return <main className="wrap">
  <header className="top"><b className="logo">Papi.mg</b> · Paiement sécurisé</header>
  <section className="hero">
   <h1>{p.name}</h1><p>Choisis ton service Mobile Money · {price} Ar</p>
   {p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",maxWidth:680,aspectRatio:"16 / 9",objectFit:"cover",borderRadius:16,margin:"18px auto"}}/>:<div className="panel" style={{aspectRatio:"16 / 9",maxWidth:680,margin:"18px auto",display:"grid",placeItems:"center"}}>Miniature non disponible</div>}
   <div className="grid">{providers.map(key=><a className="paychoice panel" key={key} href={"/pay/"+p.id+"/papi?provider="+key}><span className="logo">{key==="MVOLA"?"MVola":key==="ORANGE_MONEY"?"Orange Money":"Airtel Money"}</span><b>Continuer avec {key==="MVOLA"?"MVola":key==="ORANGE_MONEY"?"Orange Money":"Airtel Money"}</b><strong>{price} Ar</strong></a>)}</div>
   <a href={"/pay/"+p.id}>Retour au choix du paiement</a>
  </section>
 </main>;
 if(!providers.includes(provider))redirect("/pay/"+produit+"/papi");
 const imageUrl=typeof p.image_url==="string"&&p.image_url.trim()?p.image_url:typeof p.preview_image_url==="string"?p.preview_image_url:"";
 if(provider==="AIRTEL_MONEY"||provider==="ORANGE_MONEY"){
  return <PapiProviderCheckout productId={p.id} productName={p.name} imageUrl={imageUrl} price={price+" Ar"} provider={provider}/>;
 }
 return <MvolaCheckoutPanel productId={p.id} productName={p.name} imageUrl={imageUrl} price={price+" Ar"}/>;
}
